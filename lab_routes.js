const fs = require('fs');
const path = require('path');
const { execFile, spawn } = require('child_process');
const { scanDataFiles, scanS3Files, buildPreamble, parseMultiJson } = require('./flow_routes');

// =========================================================================
// PERSISTENT PYTHON KERNEL POOL (per notebookId)
// =========================================================================
const pythonKernels = new Map(); // notebookId -> { proc, buffer, pending: Map(id -> { resolve, reject, timer }), reqSeq }
const activeSqlProcs = new Map(); // queryId -> childProcess
const cancelledSqlIds = new Set();
const S3_LOCAL_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getS3CachePath(DATA_DIR, s3Url) {
  const cacheDir = path.join(DATA_DIR, '_s3_cache');
  if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
  const safeKey = String(s3Url).replace(/^s3:\/\//i, '').replace(/[^a-zA-Z0-9._-]/g, '__');
  return path.join(cacheDir, safeKey);
}

function resolveCachedS3Files(ROOT_DIR, DATA_DIR, ENV, files, userSql) {
  return new Promise((resolve) => {
    const sqlLower = String(userSql || '').toLowerCase();
    const isCatalog = /\b(show\s+tables|show\s+all\s+tables|duckdb_tables|duckdb_views|information_schema)\b/.test(sqlLower);
    if (!sqlLower || isCatalog) return resolve(files);

    const neededS3 = files.filter(f => {
      if (!f.isS3) return false;
      const n = String(f.name || '').toLowerCase();
      const fn = String(f.fullName || '').toLowerCase();
      return (n && sqlLower.includes(n)) || (fn && sqlLower.includes(fn));
    });
    if (neededS3.length === 0) return resolve(files);

    const now = Date.now();
    const toDownload = [];
    const cacheMap = new Map();

    for (const f of neededS3) {
      const localPath = getS3CachePath(DATA_DIR, f.file);
      let isFresh = false;
      try {
        if (fs.existsSync(localPath)) {
          const st = fs.statSync(localPath);
          if (st.size > 0 && (now - st.mtimeMs) < S3_LOCAL_CACHE_TTL_MS) {
            isFresh = true;
          }
        }
      } catch {}
      if (isFresh) {
        cacheMap.set(f.file, localPath);
      } else {
        toDownload.push({ s3Url: f.file, localPath });
      }
    }

    const applyMap = () => {
      const mapped = files.map(f => {
        const cached = cacheMap.get(f.file);
        if (!cached) return f;
        return {
          ...f,
          file: cached.replace(/\\/g, '/'),
          fullPath: cached,
          isS3: false
        };
      });
      resolve(mapped);
    };

    if (toDownload.length === 0) return applyMap();

    // Fast parallel boto3 download (only for files <= 100MB)
    const pyScript = `
import sys, json, os, boto3
items = json.loads(sys.stdin.read())
s3 = boto3.client(
    's3',
    aws_access_key_id=os.environ.get('AWS_ACCESS_KEY_ID'),
    aws_secret_access_key=os.environ.get('AWS_SECRET_ACCESS_KEY'),
    region_name=os.environ.get('AWS_REGION', 'us-east-1')
)
done = []
for it in items:
    url = it['s3Url']
    dst = it['localPath']
    no_scheme = url[5:]
    bucket, key = no_scheme.split('/', 1)
    try:
        head = s3.head_object(Bucket=bucket, Key=key)
        if head.get('ContentLength', 0) <= 100 * 1024 * 1024:
            tmp = dst + '.tmp'
            s3.download_file(bucket, key, tmp)
            os.replace(tmp, dst)
            done.append({'s3Url': url, 'localPath': dst})
    except Exception:
        pass
print(json.dumps(done))
`;
    const child = execFile('python', ['-c', pyScript], {
      cwd: ROOT_DIR,
      env: { ...process.env, ...ENV },
      timeout: 25000
    }, (err, stdout) => {
      if (!err && stdout) {
        try {
          const downloaded = JSON.parse(stdout.trim() || '[]');
          downloaded.forEach(d => cacheMap.set(d.s3Url, d.localPath));
        } catch {}
      }
      applyMap();
    });
    child.stdin.write(JSON.stringify(toDownload));
    child.stdin.end();
  });
}

function killProcessTree(proc) {
  if (!proc) return;
  try { proc.kill('SIGKILL'); } catch {}
  if (process.platform === 'win32' && proc.pid) {
    try { execFile('taskkill', ['/PID', String(proc.pid), '/T', '/F'], () => {}); } catch {}
  }
}

function getOrStartPythonKernel(ROOT_DIR, notebookId = 'default') {
  const key = String(notebookId || 'default');
  const existing = pythonKernels.get(key);
  if (existing && existing.proc && !existing.proc.killed && existing.proc.exitCode === null) {
    return existing;
  }

  const proc = spawn('python', ['-u', path.join(ROOT_DIR, 'lab_python_kernel.py')], {
    cwd: ROOT_DIR,
    stdio: ['pipe', 'pipe', 'pipe']
  });

  const entry = { proc, buffer: '', pending: new Map(), reqSeq: 0, lastStderr: '' };
  pythonKernels.set(key, entry);

  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', chunk => {
    entry.buffer += chunk;
    let nlIdx;
    while ((nlIdx = entry.buffer.indexOf('\n')) !== -1) {
      const line = entry.buffer.slice(0, nlIdx).trim();
      entry.buffer = entry.buffer.slice(nlIdx + 1);
      if (!line) continue;
      try {
        const msg = JSON.parse(line);
        const p = entry.pending.get(msg.id);
        if (p) {
          clearTimeout(p.timer);
          entry.pending.delete(msg.id);
          p.resolve(msg);
        }
      } catch (e) {
        console.error('[PY KERNEL PARSE ERR]:', e.message);
      }
    }
  });

  proc.stderr.setEncoding('utf8');
  proc.stderr.on('data', d => {
    entry.lastStderr = (entry.lastStderr + d).slice(-4000);
  });

  proc.on('exit', (code) => {
    entry.pending.forEach(p => {
      clearTimeout(p.timer);
      p.reject(new Error(`Kernel Python encerrado (code ${code}). ${entry.lastStderr || ''}`));
    });
    entry.pending.clear();
    if (pythonKernels.get(key) === entry) pythonKernels.delete(key);
  });

  return entry;
}

function sendKernelCommand(ROOT_DIR, notebookId, payload, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const entry = getOrStartPythonKernel(ROOT_DIR, notebookId);
    const id = `py_${Date.now()}_${++entry.reqSeq}`;
    const timer = setTimeout(() => {
      entry.pending.delete(id);
      try { entry.proc.kill(); } catch {}
      reject(new Error('Tempo limite excedido (60s) na execução Python. Kernel reiniciado.'));
    }, timeoutMs);

    entry.pending.set(id, { resolve, reject, timer });
    try {
      entry.proc.stdin.write(JSON.stringify({ ...payload, id }) + '\n', 'utf8');
    } catch (e) {
      clearTimeout(timer);
      entry.pending.delete(id);
      reject(e);
    }
  });
}

function getNotebooksFile(DATA_DIR) {
  return path.join(DATA_DIR, 'lab_notebooks.json');
}

function createStarterNotebook(ENV) {
  const bucket = ENV.AWS_S3_BUCKET || 'dsr-flowlake-lakehouse';
  return [
    {
      id: 'nb_lake_starter',
      title: 'Exploração Lakehouse (S3 + DuckDB)',
      description: 'Notebook inicial com consultas prontas no S3 Lakehouse e fontes locais.',
      updatedAt: new Date().toISOString(),
      cells: [
        {
          id: 'cell_intro',
          type: 'markdown',
          title: 'Guia Rápido DV Lab',
          content: '### Bem-vindo ao DV Lab SQL Notebook\nUse `Ctrl + Enter` (ou **▶ Executar**) em qualquer célula SQL. Todas as tabelas locais e arquivos S3 já estão configurados com `httpfs` e registrados como views no DuckDB.'
        },
        {
          id: 'cell_s3_list',
          type: 'sql',
          title: 'Listar arquivos Parquet no S3',
          content: `-- Inspeciona rapidamente os arquivos Parquet disponíveis no bucket oficial\nSELECT file\nFROM glob('s3://${bucket}/**/*.parquet')\nLIMIT 30;`
        },
        {
          id: 'cell_sample_agg',
          type: 'sql',
          title: 'Prévia Analítica de Vendas & Estoque',
          content: `-- Ajuste o caminho ou clique em qualquer tabela do Explorer à esquerda para inserir aqui\nSELECT *\nFROM read_parquet('s3://${bucket}/vendas/analise_vendas_estoque_consolidada.parquet')\nLIMIT 50;`
        }
      ]
    }
  ];
}

function loadNotebooks(DATA_DIR, ENV) {
  const file = getNotebooksFile(DATA_DIR);
  if (!fs.existsSync(file)) {
    const starter = createStarterNotebook(ENV);
    fs.writeFileSync(file, JSON.stringify(starter, null, 2), 'utf8');
    return starter;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8') || '[]');
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {}
  return createStarterNotebook(ENV);
}

function saveNotebooks(DATA_DIR, notebooks) {
  fs.writeFileSync(getNotebooksFile(DATA_DIR), JSON.stringify(notebooks, null, 2), 'utf8');
}

function handleLabApi(req, res, pathname, parsedUrl, ctx) {
  const { ROOT_DIR, DATA_DIR, DUCKDB_BIN, ENV, sendJSON, readJsonBody, loadGovernanceStore } = ctx;

  // Platform Summary for DV Platform Home
  if (req.method === 'GET' && pathname === '/api/platform/summary') {
    const store = typeof loadGovernanceStore === 'function' ? loadGovernanceStore() : {};
    const dashboardsCount = Object.keys(store.dashboards || {}).length;
    const usersCount = (store.users || []).length;
    const groupsCount = (store.groups || []).length;

    let schedulesCount = 0;
    const schedFile = path.join(ROOT_DIR, 'lake', 'jobs', 'schedules.json');
    if (fs.existsSync(schedFile)) {
      try { schedulesCount = JSON.parse(fs.readFileSync(schedFile, 'utf8') || '[]').length; } catch {}
    }

    const notebooks = loadNotebooks(DATA_DIR, ENV);
    const localFiles = scanDataFiles(ROOT_DIR);

    sendJSON(res, 200, {
      success: true,
      bucket: ENV.AWS_S3_BUCKET || 'dsr-flowlake-lakehouse',
      region: ENV.AWS_REGION || 'us-east-1',
      duckdbBin: path.basename(DUCKDB_BIN || 'duckdb'),
      dashboardsCount,
      usersCount,
      groupsCount,
      schedulesCount,
      notebooksCount: notebooks.length,
      localTablesCount: localFiles.length
    });
    return true;
  }

  // List Notebooks
  if (req.method === 'GET' && pathname === '/api/lab/notebooks') {
    const notebooks = loadNotebooks(DATA_DIR, ENV);
    sendJSON(res, 200, { success: true, notebooks });
    return true;
  }

  // Save / Upsert Notebook
  if (req.method === 'POST' && pathname === '/api/lab/notebooks') {
    readJsonBody(req).then(payload => {
      const notebooks = loadNotebooks(DATA_DIR, ENV);
      const id = String(payload.id || `nb_${Date.now()}`).trim();
      const entry = {
        id,
        title: String(payload.title || 'Notebook Sem Título').trim(),
        description: String(payload.description || '').trim(),
        updatedAt: new Date().toISOString(),
        cells: Array.isArray(payload.cells) ? payload.cells : []
      };
      const idx = notebooks.findIndex(n => n.id === id);
      if (idx >= 0) notebooks[idx] = entry;
      else notebooks.unshift(entry);
      saveNotebooks(DATA_DIR, notebooks);
      sendJSON(res, 200, { success: true, notebook: entry, notebooks });
    }).catch(e => sendJSON(res, 400, { success: false, error: e.message }));
    return true;
  }

  // Delete Notebook
  if (req.method === 'DELETE' && pathname.startsWith('/api/lab/notebooks/')) {
    const nbId = pathname.replace('/api/lab/notebooks/', '').trim();
    let notebooks = loadNotebooks(DATA_DIR, ENV);
    notebooks = notebooks.filter(n => n.id !== nbId);
    saveNotebooks(DATA_DIR, notebooks);
    sendJSON(res, 200, { success: true, id: nbId, notebooks });
    return true;
  }

  // Execute SQL Query in DV Lab Notebook Cell (with S3 httpfs + schema.table views + cancellation)
  if (req.method === 'POST' && pathname === '/api/lab/query') {
    readJsonBody(req).then(payload => {
      const rawSql = String(payload.sql || '').trim();
      const queryId = String(payload.queryId || `sql_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const maxRows = Math.min(Math.max(Number(payload.limit) || 1000, 1), 5000);
      if (!rawSql) return sendJSON(res, 400, { success: false, error: 'A célula SQL está vazia.' });

      const localFiles = scanDataFiles(ROOT_DIR);
      scanS3Files(ROOT_DIR, DUCKDB_BIN, ENV, false, async (s3Err, s3Files) => {
        if (cancelledSqlIds.has(queryId)) {
          cancelledSqlIds.delete(queryId);
          return sendJSON(res, 200, { success: false, cancelled: true, error: 'Consulta cancelada pelo usuário.', executionTimeMs: 0 });
        }

        const startTime = Date.now();
        const cleanSql = rawSql.replace(/;+\s*$/, '');
        const rawFiles = [...localFiles, ...(s3Files || [])];
        const files = await resolveCachedS3Files(ROOT_DIR, DATA_DIR, ENV, rawFiles, cleanSql);
        // Only bind views referenced in cleanSql — uses fast local SSD cache for S3 Parquet
        const preamble = buildPreamble(files, ENV, cleanSql);
        const execSql = `${preamble}\n${cleanSql};`;

        const child = execFile(DUCKDB_BIN, ['-json', '-c', execSql], {
          cwd: ROOT_DIR,
          maxBuffer: 256 * 1024 * 1024,
          timeout: 120000
        }, (err, stdout, stderr) => {
          activeSqlProcs.delete(queryId);
          const durationMs = Date.now() - startTime;
          if (cancelledSqlIds.has(queryId)) {
            cancelledSqlIds.delete(queryId);
            return sendJSON(res, 200, { success: false, cancelled: true, error: 'Consulta cancelada pelo usuário.', executionTimeMs: durationMs });
          }

          if (err) {
            return sendJSON(res, 200, { success: false, error: stderr || err.message, executionTimeMs: durationMs });
          }

          const arrays = parseMultiJson(stdout);
          const rows = arrays.length > 0 ? (arrays[arrays.length - 1] || []) : [];
          const totalRows = Array.isArray(rows) ? rows.length : 0;
          const truncated = totalRows > maxRows;
          const sliced = truncated ? rows.slice(0, maxRows) : (Array.isArray(rows) ? rows : []);
          const columns = sliced.length > 0 ? Object.keys(sliced[0]) : [];

          // Compute instant in-memory column statistics (<1ms, zero duplicate S3 reads!)
          const summary = columns.map(col => {
            let nulls = 0;
            let numCount = 0;
            let sum = 0;
            let minVal = null;
            let maxVal = null;
            const distinct = new Set();
            for (const r of sliced) {
              const v = r[col];
              if (v === null || v === undefined || v === '') { nulls++; continue; }
              distinct.add(v);
              if (typeof v === 'number' && Number.isFinite(v)) {
                numCount++;
                sum += v;
                if (minVal === null || v < minVal) minVal = v;
                if (maxVal === null || v > maxVal) maxVal = v;
              } else {
                const s = String(v);
                if (minVal === null || s < minVal) minVal = s;
                if (maxVal === null || s > maxVal) maxVal = s;
              }
            }
            return {
              column_name: col,
              count: sliced.length,
              distinct: distinct.size,
              nulls,
              min: minVal ?? '',
              max: maxVal ?? '',
              avg: numCount > 0 ? Number((sum / numCount).toFixed(2)) : ''
            };
          });

          sendJSON(res, 200, {
            success: true,
            columns,
            rows: sliced,
            summary,
            rowCount: sliced.length,
            totalRows,
            truncated,
            executionTimeMs: durationMs
          });
        });
        activeSqlProcs.set(queryId, child);
      });
    }).catch(e => sendJSON(res, 500, { success: false, error: e.message }));
    return true;
  }

  // Cancel / Abort running SQL query or Python cell
  if (req.method === 'POST' && pathname === '/api/lab/cancel') {
    readJsonBody(req).then(payload => {
      const type = String(payload.type || 'sql').toLowerCase();
      const queryId = String(payload.queryId || '').trim();
      const notebookId = String(payload.notebookId || 'default').trim();

      if (type === 'python') {
        const entry = pythonKernels.get(notebookId);
        if (entry && entry.proc) {
          killProcessTree(entry.proc);
          pythonKernels.delete(notebookId);
        }
        return sendJSON(res, 200, { success: true, cancelled: true, message: 'Execução Python abortada.' });
      }

      if (queryId) {
        cancelledSqlIds.add(queryId);
        const child = activeSqlProcs.get(queryId);
        if (child) {
          killProcessTree(child);
          activeSqlProcs.delete(queryId);
        }
      }
      sendJSON(res, 200, { success: true, cancelled: true, message: 'Consulta SQL cancelada.' });
    }).catch(e => sendJSON(res, 500, { success: false, error: e.message }));
    return true;
  }

  // Execute Python Cell in Persistent Kernel (DuckDB + Pandas + S3)
  if (req.method === 'POST' && pathname === '/api/lab/python/exec') {
    readJsonBody(req).then(async payload => {
      const code = String(payload.code || '');
      const notebookId = String(payload.notebookId || 'default');
      const limit = Math.min(Math.max(Number(payload.limit) || 1000, 1), 5000);
      if (!code.trim()) return sendJSON(res, 400, { success: false, error: 'A célula Python está vazia.' });
      try {
        const out = await sendKernelCommand(ROOT_DIR, notebookId, { cmd: 'exec', code, limit }, 60000);
        sendJSON(res, 200, out);
      } catch (e) {
        sendJSON(res, 200, { success: false, error: e.message, executionTimeMs: 0 });
      }
    }).catch(e => sendJSON(res, 500, { success: false, error: e.message }));
    return true;
  }

  // Reset Python Kernel for Notebook
  if (req.method === 'POST' && pathname === '/api/lab/python/reset') {
    readJsonBody(req).then(async payload => {
      const notebookId = String(payload.notebookId || 'default');
      try {
        const out = await sendKernelCommand(ROOT_DIR, notebookId, { cmd: 'reset' }, 15000);
        sendJSON(res, 200, out);
      } catch (e) {
        sendJSON(res, 200, { success: false, error: e.message });
      }
    }).catch(e => sendJSON(res, 500, { success: false, error: e.message }));
    return true;
  }

  return false;
}

module.exports = { handleLabApi };
