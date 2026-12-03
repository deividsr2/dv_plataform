const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

let s3Cache = { timestamp: 0, files: [] };
const S3_CACHE_TTL_MS = 600000; // 10 min cache (invalidated on write/upload)

function getS3Config(ENV = process.env) {
  const accessKeyId = ENV.AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = ENV.AWS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  const bucket = ENV.AWS_S3_BUCKET || process.env.AWS_S3_BUCKET;
  const region = ENV.AWS_REGION || process.env.AWS_REGION || 'us-east-1';
  if (accessKeyId && secretAccessKey && bucket) {
    return {
      accessKeyId,
      secretAccessKey,
      region,
      bucket,
      prefix: ENV.AWS_S3_PREFIX || process.env.AWS_S3_PREFIX || 'dvd_flow'
    };
  }
  return null;
}

function detectCsvParams(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(8192);
    const bytesRead = fs.readSync(fd, buffer, 0, 8192, 0);
    fs.closeSync(fd);

    const chunk = buffer.subarray(0, bytesRead);
    let isUtf8 = true;
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(chunk);
    } catch {
      isUtf8 = false;
    }

    const text = chunk.toString(isUtf8 ? 'utf8' : 'latin1');
    const firstLine = text.split(/\r?\n/)[0] || '';
    const semicolons = (firstLine.match(/;/g) || []).length;
    const commas = (firstLine.match(/,/g) || []).length;
    const tabs = (firstLine.match(/\t/g) || []).length;

    let delim = ',';
    if (semicolons > commas && semicolons > tabs) delim = ';';
    else if (tabs > commas && tabs > semicolons) delim = '\\t';

    const encoding = isUtf8 ? 'utf-8' : 'latin-1';
    return { delim, encoding };
  } catch {
    return { delim: ';', encoding: 'latin-1' };
  }
}

function scanDataFiles(ROOT_DIR, dir = ROOT_DIR, baseDir = ROOT_DIR) {
  let results = [];
  const skipDirs = new Set(['node_modules', 'public', 'generated', '.git', 'brain', 'css', 'js', 'backups', '_s3_cache']);
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.') || skipDirs.has(entry.name)) {
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        results = results.concat(scanDataFiles(ROOT_DIR, fullPath, baseDir));
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (ext === '.csv' || ext === '.parquet') {
          const folderRel = path.dirname(relPath).replace(/\\/g, '/');
          const folderName = folderRel === '.' ? '' : folderRel;
          const baseName = path.basename(entry.name, ext).replace(/[^a-zA-Z0-9_]/g, '_');
          const fullName = folderName ? `${folderName.replace(/[^a-zA-Z0-9_]/g, '_')}_${baseName}` : baseName;
          results.push({
            name: baseName,
            fullName,
            file: relPath,
            fullPath,
            folder: folderName || '(Raiz)',
            type: ext === '.csv' ? 'csv' : 'parquet'
          });
        }
      }
    }
  } catch {}
  return results;
}

function callLakeService(ROOT_DIR, action, params, callback) {
  const child = execFile('python', [path.join(ROOT_DIR, 'lake_service.py'), action, '-'], {
    cwd: ROOT_DIR,
    maxBuffer: 64 * 1024 * 1024,
    timeout: 60000
  }, (err, stdout, stderr) => {
    if (err) {
      console.error(`[LAKE SERVICE ERROR - ${action}]:`, stderr || err.message);
      return callback(err);
    }
    try {
      const data = JSON.parse((stdout || '').trim() || '{}');
      callback(null, data);
    } catch (pe) {
      console.error(`[LAKE SERVICE PARSE ERROR - ${action}]:`, pe.message);
      callback(pe);
    }
  });

  child.stdin.write(JSON.stringify(params || {}));
  child.stdin.end();
}

function scanS3Files(ROOT_DIR, DUCKDB_BIN, ENV, forceRefresh, callback) {
  const s3Config = getS3Config(ENV);
  if (!s3Config) {
    return setImmediate(() => callback(null, []));
  }

  const now = Date.now();
  if (!forceRefresh && s3Cache.timestamp > 0 && (now - s3Cache.timestamp < S3_CACHE_TTL_MS)) {
    return setImmediate(() => callback(null, s3Cache.files));
  }

  const globPatterns = `'s3://${s3Config.bucket}/*/*', 's3://${s3Config.bucket}/*'`;
  const sql = `
LOAD httpfs;
SET s3_region='${s3Config.region}';
SET s3_access_key_id='${s3Config.accessKeyId}';
SET s3_secret_access_key='${s3Config.secretAccessKey}';
SELECT file FROM glob([${globPatterns}]);
`;

  execFile(DUCKDB_BIN, ['-json', '-c', sql], {
    cwd: ROOT_DIR,
    maxBuffer: 32 * 1024 * 1024,
    timeout: 30000
  }, (err, stdout, stderr) => {
    if (err) {
      console.error('[ERRO SCAN S3]:', stderr || err.message);
      return callback(null, s3Cache.files);
    }

    try {
      const rows = JSON.parse((stdout || '').trim() || '[]');
      const results = [];
      rows.forEach(r => {
        const fileUrl = r.file;
        const ext = path.extname(fileUrl).toLowerCase();
        if (ext === '.csv' || ext === '.parquet') {
          const match = fileUrl.match(new RegExp(`^s3://${s3Config.bucket}/([^/]+)/(.+)$`));
          const folderPart = match ? match[1] : 's3_root';
          const fileName = match ? match[2] : path.basename(fileUrl);
          const baseName = path.basename(fileName, ext).replace(/[^a-zA-Z0-9_]/g, '_');
          const cleanFolder = folderPart.replace(/[^a-zA-Z0-9_]/g, '_');
          const fullName = `${cleanFolder}_${baseName}`;

          results.push({
            name: baseName,
            fullName,
            file: fileUrl,
            fullPath: fileUrl,
            folder: folderPart,
            isS3: true,
            type: ext === '.csv' ? 'csv' : 'parquet'
          });
        }
      });

      s3Cache = { timestamp: Date.now(), files: results };
      callback(null, results);
    } catch (pe) {
      console.error('[ERRO PARSE S3 GLOB]:', pe);
      callback(null, s3Cache.files);
    }
  });
}

function buildPreamble(files, ENV, userSql = '') {
  let preamble = '';
  const s3Config = getS3Config(ENV);

  // Lazy view binding: when userSql is provided (and not inspecting catalog),
  // ONLY create views for tables actually referenced in the query!
  // This avoids DuckDB issuing HTTP HEAD/GET requests to S3 for every unused Parquet file.
  let targetFiles = files;
  const sqlLower = String(userSql || '').toLowerCase();
  const isCatalogQuery = /\b(show\s+tables|show\s+all\s+tables|duckdb_tables|duckdb_views|information_schema)\b/.test(sqlLower);
  if (sqlLower && !isCatalogQuery) {
    targetFiles = files.filter(f => {
      const nameL = String(f.name || '').toLowerCase();
      const fullL = String(f.fullName || '').toLowerCase();
      return (nameL && sqlLower.includes(nameL)) || (fullL && sqlLower.includes(fullL));
    });
  }

  const needsS3 = targetFiles.some(f => f.isS3) || sqlLower.includes('s3://') || (!sqlLower && files.some(f => f.isS3));

  if (needsS3 && s3Config) {
    preamble += `LOAD httpfs;\n`;
    preamble += `SET s3_region='${s3Config.region}';\n`;
    preamble += `SET s3_access_key_id='${s3Config.accessKeyId}';\n`;
    preamble += `SET s3_secret_access_key='${s3Config.secretAccessKey}';\n`;
  }

  const registeredSchemas = new Set();
  const registeredNames = new Set();
  targetFiles.forEach(f => {
    const safeFile = f.file.replace(/'/g, "''");
    let createSql = '';
    if (f.isS3) {
      createSql = f.type === 'csv' ? `read_csv_auto('${safeFile}')` : `read_parquet('${safeFile}')`;
    } else if (f.type === 'csv') {
      const { delim, encoding } = detectCsvParams(f.fullPath);
      createSql = `read_csv('${safeFile}', auto_detect=true, delim='${delim}', encoding='${encoding}', header=true)`;
    } else {
      createSql = `read_parquet('${safeFile}')`;
    }

    // Register real DuckDB schema.table (e.g., vendas.analise_vendas_estoque_consolidada, lake.venda, data.analise_estoque)
    const rawFolder = (f.folder && f.folder !== '(Raiz)') ? f.folder : (f.isS3 ? 's3_root' : 'local');
    const schemaName = rawFolder.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+|_+$/g, '') || 'lake';
    if (!registeredSchemas.has(schemaName)) {
      preamble += `CREATE SCHEMA IF NOT EXISTS "${schemaName}";\n`;
      registeredSchemas.add(schemaName);
    }
    preamble += `CREATE OR REPLACE VIEW "${schemaName}"."${f.name}" AS SELECT * FROM ${createSql};\n`;

    // Keep backward-compatible flat views in main schema
    preamble += `CREATE OR REPLACE VIEW "${f.fullName}" AS SELECT * FROM "${schemaName}"."${f.name}";\n`;
    if (f.name !== f.fullName && !registeredNames.has(f.name)) {
      preamble += `CREATE OR REPLACE VIEW "${f.name}" AS SELECT * FROM "${schemaName}"."${f.name}";\n`;
      registeredNames.add(f.name);
    }
  });

  return preamble;
}

function parseMultiJson(text) {
  const cleanOutput = (text || '').trim();
  const arrays = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escape = false;

  for (let i = 0; i < cleanOutput.length; i++) {
    const ch = cleanOutput[i];
    if (escape) { escape = false; continue; }
    if (ch === '\\') { escape = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;

    if (ch === '[') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0 && start !== -1) {
        try {
          arrays.push(JSON.parse(cleanOutput.slice(start, i + 1)));
        } catch {}
        start = -1;
      }
    }
  }
  return arrays;
}

function invalidateS3Cache() {
  s3Cache.timestamp = 0;
}

function handleFlowApi(req, res, reqPath, parsedUrl, ctx) {
  const { ROOT_DIR, DUCKDB_BIN, ENV, sendJSON, readJsonBody } = ctx;

  // 1. List Lake Schema Drill-Down (Folders -> Tables -> Columns)
  if (req.method === 'GET' && (reqPath === '/api/lake' || reqPath === '/api/tables')) {
    const forceRefresh = req.url.includes('refresh=1');
    const localFiles = scanDataFiles(ROOT_DIR);

    scanS3Files(ROOT_DIR, DUCKDB_BIN, ENV, forceRefresh, (s3Err, s3Files) => {
      const files = [...localFiles, ...(s3Files || [])];
      if (files.length === 0) {
        return sendJSON(res, 200, { success: true, folders: [], tables: [] });
      }

      const folderMap = new Map();
      files.forEach(f => {
        const folderKey = f.folder;
        if (!folderMap.has(folderKey)) {
          folderMap.set(folderKey, {
            name: folderKey,
            isS3: !!f.isS3,
            path: f.isS3 ? f.file : (folderKey === '(Raiz)' ? '' : folderKey),
            tables: []
          });
        }
        folderMap.get(folderKey).tables.push(f);
      });

      const describeQueries = [];
      const countQueries = [];
      const preamble = buildPreamble(files, ENV);

      files.forEach(f => {
        describeQueries.push(`SELECT '${f.fullName}' as table_id, column_name, column_type FROM (DESCRIBE SELECT * FROM "${f.fullName}")`);
        countQueries.push(`SELECT '${f.fullName}' as table_id, count(*) as total_rows FROM "${f.fullName}"`);
      });

      const inspectSql = `${preamble}\n${describeQueries.join(' UNION ALL ')};\n${countQueries.join(' UNION ALL ')};`;

      execFile(DUCKDB_BIN, ['-json', '-c', inspectSql], {
        cwd: ROOT_DIR,
        maxBuffer: 64 * 1024 * 1024,
        timeout: 45000
      }, (err, stdout, stderr) => {
        const columnsByTable = new Map();
        const countsByTable = new Map();

        if (err) {
          console.error('[ERRO DUCKDB SCHEMA]:', stderr || err.message || err);
        } else if (stdout) {
          try {
            const arrays = parseMultiJson(stdout.trim());
            if (arrays[0] && Array.isArray(arrays[0])) {
              arrays[0].forEach(row => {
                if (!columnsByTable.has(row.table_id)) columnsByTable.set(row.table_id, []);
                columnsByTable.get(row.table_id).push({ name: row.column_name, type: row.column_type });
              });
            }
            if (arrays[1] && Array.isArray(arrays[1])) {
              arrays[1].forEach(row => {
                countsByTable.set(row.table_id, Number(row.total_rows || 0));
              });
            }
          } catch (e) {
            console.error('Erro ao processar schema do DuckDB:', e);
          }
        }

        const folders = [];
        folderMap.forEach((fGroup) => {
          folders.push({
            name: fGroup.name,
            isS3: fGroup.isS3,
            path: fGroup.path,
            tables: fGroup.tables.map(tf => ({
              name: tf.name,
              fullName: tf.fullName,
              file: tf.file,
              folder: tf.folder,
              isS3: !!tf.isS3,
              type: tf.type,
              rowCount: countsByTable.get(tf.fullName) || 0,
              columns: columnsByTable.get(tf.fullName) || []
            }))
          });
        });

        sendJSON(res, 200, {
          success: true,
          folders,
          tables: files.map(tf => ({
            name: tf.name,
            fullName: tf.fullName,
            file: tf.file,
            isS3: !!tf.isS3,
            type: tf.type
          }))
        });
      });
    });
    return true;
  }

  // 2. List Folders
  if (req.method === 'GET' && reqPath === '/api/lake/folders') {
    callLakeService(ROOT_DIR, 'list_folders', {}, (err, data) => {
      if (err) return sendJSON(res, 500, { success: false, error: err.message });
      sendJSON(res, 200, data || { success: true });
    });
    return true;
  }

  // 3. Create Folder
  if (req.method === 'POST' && reqPath === '/api/lake/create-folder') {
    readJsonBody(req).then(payload => {
      callLakeService(ROOT_DIR, 'create_folder', payload, (err, data) => {
        if (err) return sendJSON(res, 500, { success: false, error: err.message });
        invalidateS3Cache();
        sendJSON(res, 200, data);
      });
    }).catch(pe => sendJSON(res, 400, { success: false, error: pe.message }));
    return true;
  }

  // 4. Presigned S3 Upload
  if (req.method === 'POST' && reqPath === '/api/lake/presigned-upload') {
    readJsonBody(req).then(payload => {
      callLakeService(ROOT_DIR, 'presigned_upload', payload, (err, data) => {
        if (err) return sendJSON(res, 500, { success: false, error: err.message });
        sendJSON(res, 200, data);
      });
    }).catch(pe => sendJSON(res, 400, { success: false, error: pe.message }));
    return true;
  }

  // 5. Convert Uploaded File to Parquet
  if (req.method === 'POST' && reqPath === '/api/lake/convert-file') {
    readJsonBody(req).then(payload => {
      callLakeService(ROOT_DIR, 'convert_file', payload, (err, data) => {
        if (err) return sendJSON(res, 500, { success: false, error: err.message });
        invalidateS3Cache();
        sendJSON(res, 200, data);
      });
    }).catch(pe => sendJSON(res, 400, { success: false, error: pe.message }));
    return true;
  }

  // 6. Direct Stream Upload to Local Lake
  if (req.method === 'POST' && reqPath === '/api/lake/upload-local') {
    try {
      const folder = parsedUrl.searchParams.get('folder') || 'lake';
      const filename = parsedUrl.searchParams.get('filename') || 'upload.csv';
      const compress = parsedUrl.searchParams.get('compress') === '1';

      const cleanFolder = folder.replace(/\.\./g, '').trim() || 'lake';
      const cleanFilename = filename.replace(/[^a-zA-Z0-9_.\-]/g, '_');
      const targetDir = path.join(ROOT_DIR, cleanFolder);
      fs.mkdirSync(targetDir, { recursive: true });

      const tempFilePath = path.join(targetDir, cleanFilename);
      const writeStream = fs.createWriteStream(tempFilePath);

      req.pipe(writeStream);
      writeStream.on('finish', () => {
        if (compress && (cleanFilename.endsWith('.csv') || cleanFilename.endsWith('.xlsx'))) {
          callLakeService(ROOT_DIR, 'convert_file', {
            source: tempFilePath.replace(/\\/g, '/'),
            folder: cleanFolder,
            targetName: path.basename(cleanFilename, path.extname(cleanFilename)),
            compressToParquet: true,
            deleteSource: true,
            isS3: false
          }, (convErr, convResult) => {
            invalidateS3Cache();
            sendJSON(res, 200, convResult || { success: true });
          });
        } else {
          invalidateS3Cache();
          sendJSON(res, 200, { success: true, file: tempFilePath.replace(/\\/g, '/') });
        }
      });
      writeStream.on('error', err => sendJSON(res, 500, { success: false, error: err.message }));
    } catch (err) {
      sendJSON(res, 500, { success: false, error: err.message });
    }
    return true;
  }

  // 7. Save Query Result to Lake
  if (req.method === 'POST' && reqPath === '/api/lake/save-query-result') {
    readJsonBody(req).then(payload => {
      const userSql = payload.sql;
      const destFolder = (payload.folder || '').trim().replace(/^\/+|\/+$/g, '');
      const tableName = (payload.tableName || '').trim();
      const isS3 = Boolean(payload.isS3);
      const format = (payload.format || 'parquet').toLowerCase();
      const writeMode = (payload.writeMode || 'overwrite').toLowerCase();
      const cleanMergeKey = (payload.mergeKey || '').trim().replace(/[^a-zA-Z0-9_]/g, '');

      if (!userSql || !userSql.trim()) return sendJSON(res, 400, { success: false, error: 'Consulta SQL vazia.' });
      if (!tableName) return sendJSON(res, 400, { success: false, error: 'Nome da tabela é obrigatório.' });

      const cleanTable = tableName.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+|_+$/g, '');
      const s3Config = getS3Config(ENV);
      const ext = format === 'parquet' ? '.parquet' : '.csv';

      let targetUri = '';
      let fullLocalPath = '';
      let tempLocalPath = '';
      let tempUri = '';
      const startTime = Date.now();

      if (isS3) {
        if (!s3Config) return sendJSON(res, 400, { success: false, error: 'Credenciais AWS S3 ausentes no .env' });
        const prefix = destFolder ? `${destFolder}/` : '';
        targetUri = `s3://${s3Config.bucket}/${prefix}${cleanTable}${ext}`;
        tempUri = `s3://${s3Config.bucket}/${prefix}${cleanTable}_tmp_${Date.now()}${ext}`;
      } else {
        const outDir = path.join(ROOT_DIR, destFolder || 'lake');
        fs.mkdirSync(outDir, { recursive: true });
        fullLocalPath = path.join(outDir, `${cleanTable}${ext}`);
        tempLocalPath = path.join(outDir, `${cleanTable}_tmp_${Date.now()}${ext}`);
        targetUri = fullLocalPath.replace(/\\/g, '/');
        tempUri = tempLocalPath.replace(/\\/g, '/');
      }

      const localFiles = scanDataFiles(ROOT_DIR);
      scanS3Files(ROOT_DIR, DUCKDB_BIN, ENV, false, (s3Err, s3Files) => {
        const files = [...localFiles, ...(s3Files || [])];
        const preamble = buildPreamble(files, ENV);
        const cleanUserSql = userSql.trim().replace(/;+\s*$/, '');
        const isParquet = format === 'parquet';
        const formatClause = isParquet ? '(FORMAT PARQUET, COMPRESSION ZSTD)' : "(HEADER, DELIMITER ';')";
        const reader = isParquet ? 'read_parquet' : 'read_csv_auto';

        let targetExists = false;
        if (isS3) {
          const relKey = (destFolder ? `${destFolder}/` : '') + `${cleanTable}${ext}`;
          targetExists = Boolean(s3Files && s3Files.some(f => f.file === relKey || f.fullName === cleanTable));
        } else {
          targetExists = fs.existsSync(fullLocalPath);
        }

        let executionSql = '';
        let usingTempFile = false;

        if (targetExists && (writeMode === 'incremental' || writeMode === 'append')) {
          usingTempFile = true;
          executionSql = `
CREATE TEMP TABLE __incoming__ AS ${cleanUserSql};
CREATE TEMP TABLE __combined__ AS SELECT * FROM ${reader}('${targetUri}') UNION ALL SELECT * FROM __incoming__;
COPY __combined__ TO '${tempUri}' ${formatClause};
SELECT count(*) as total_rows FROM ${reader}('${tempUri}');`;
        } else if (targetExists && (writeMode === 'merge' || writeMode === 'update')) {
          usingTempFile = true;
          const keyCol = cleanMergeKey || 'id';
          executionSql = `
CREATE TEMP TABLE __incoming__ AS ${cleanUserSql};
CREATE TEMP TABLE __combined__ AS SELECT e.* FROM ${reader}('${targetUri}') e WHERE e."${keyCol}" NOT IN (SELECT "${keyCol}" FROM __incoming__) UNION ALL SELECT * FROM __incoming__;
COPY __combined__ TO '${tempUri}' ${formatClause};
SELECT count(*) as total_rows FROM ${reader}('${tempUri}');`;
        } else {
          executionSql = `
COPY (${cleanUserSql}) TO '${targetUri}' ${formatClause};
SELECT count(*) as total_rows FROM ${reader}('${targetUri}');`;
        }

        const fullSql = `${preamble}\n${executionSql}`;
        execFile(DUCKDB_BIN, ['-json', '-c', fullSql], {
          cwd: ROOT_DIR,
          maxBuffer: 64 * 1024 * 1024,
          timeout: 60000
        }, (execErr, stdout, stderr) => {
          if (execErr) {
            if (usingTempFile && !isS3 && fs.existsSync(tempLocalPath)) {
              try { fs.unlinkSync(tempLocalPath); } catch {}
            }
            return sendJSON(res, 200, { success: false, error: stderr || execErr.message });
          }

          if (usingTempFile && !isS3) {
            try {
              fs.copyFileSync(tempLocalPath, fullLocalPath);
              fs.unlinkSync(tempLocalPath);
            } catch {}
          }
          if (isS3) invalidateS3Cache();

          let rowCount = 0;
          try {
            const rows = JSON.parse((stdout || '').trim() || '[]');
            if (Array.isArray(rows) && rows[0]) rowCount = Number(rows[0].total_rows || 0);
          } catch {}

          sendJSON(res, 200, {
            success: true,
            target: targetUri,
            folder: destFolder,
            tableName: cleanTable,
            format,
            rowCount,
            writeMode,
            durationMs: Date.now() - startTime,
            isS3
          });
        });
      });
    }).catch(pe => sendJSON(res, 400, { success: false, error: pe.message }));
    return true;
  }

  // 8. Schedules API
  if (req.method === 'POST' && reqPath === '/api/schedules/save') {
    readJsonBody(req).then(payload => {
      const jobName = (payload.jobName || 'job').trim();
      const safeName = jobName.toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const scriptsDir = path.join(ROOT_DIR, 'lake', 'jobs', 'scripts');
      fs.mkdirSync(scriptsDir, { recursive: true });

      const savedFiles = [];
      if (payload.sql) {
        fs.writeFileSync(path.join(scriptsDir, `${safeName}.sql`), payload.sql, 'utf8');
        savedFiles.push(`lake/jobs/scripts/${safeName}.sql`);
      }
      if (payload.batContent) {
        fs.writeFileSync(path.join(scriptsDir, `${safeName}.bat`), payload.batContent, 'utf8');
        savedFiles.push(`lake/jobs/scripts/${safeName}.bat`);
      }
      if (payload.shContent) {
        fs.writeFileSync(path.join(scriptsDir, `${safeName}.sh`), payload.shContent, 'utf8');
        savedFiles.push(`lake/jobs/scripts/${safeName}.sh`);
      }
      if (payload.pyContent) {
        fs.writeFileSync(path.join(scriptsDir, `lambda_${safeName}.py`), payload.pyContent, 'utf8');
        savedFiles.push(`lake/jobs/scripts/lambda_${safeName}.py`);
      }

      const schedulesFile = path.join(ROOT_DIR, 'lake', 'jobs', 'schedules.json');
      let currentSchedules = [];
      if (fs.existsSync(schedulesFile)) {
        try { currentSchedules = JSON.parse(fs.readFileSync(schedulesFile, 'utf8') || '[]'); } catch {}
      }

      const newSchedule = {
        id: payload.id || `sched-${Date.now()}`,
        jobId: payload.jobId,
        jobName: payload.jobName,
        platform: payload.platform,
        cronExpr: payload.cronExpr,
        frequencyText: payload.frequencyText,
        targetOutput: payload.targetOutput,
        safeName,
        savedFiles,
        commandToRun: payload.commandToRun,
        createdAt: Date.now()
      };

      const existingIdx = currentSchedules.findIndex(s => s.id === newSchedule.id || (s.jobId === newSchedule.jobId && s.platform === newSchedule.platform));
      if (existingIdx >= 0) currentSchedules[existingIdx] = newSchedule;
      else currentSchedules.unshift(newSchedule);

      fs.writeFileSync(schedulesFile, JSON.stringify(currentSchedules, null, 2), 'utf8');
      sendJSON(res, 200, { success: true, schedule: newSchedule, savedFiles });
    }).catch(err => sendJSON(res, 500, { success: false, error: err.message }));
    return true;
  }

  if (req.method === 'GET' && reqPath === '/api/schedules') {
    const schedulesFile = path.join(ROOT_DIR, 'lake', 'jobs', 'schedules.json');
    let schedules = [];
    if (fs.existsSync(schedulesFile)) {
      try { schedules = JSON.parse(fs.readFileSync(schedulesFile, 'utf8') || '[]'); } catch {}
    }
    sendJSON(res, 200, { success: true, schedules });
    return true;
  }

  if (req.method === 'DELETE' && reqPath.startsWith('/api/schedules/')) {
    const schedId = reqPath.replace('/api/schedules/', '').trim();
    const schedulesFile = path.join(ROOT_DIR, 'lake', 'jobs', 'schedules.json');
    let schedules = [];
    if (fs.existsSync(schedulesFile)) {
      try { schedules = JSON.parse(fs.readFileSync(schedulesFile, 'utf8') || '[]'); } catch {}
    }
    schedules = schedules.filter(s => s.id !== schedId);
    fs.writeFileSync(schedulesFile, JSON.stringify(schedules, null, 2), 'utf8');
    sendJSON(res, 200, { success: true, schedId });
    return true;
  }

  // 9. AI Generate CTE
  if (req.method === 'POST' && reqPath === '/api/ai/generate-cte') {
    readJsonBody(req).then(async payload => {
      try {
        let provider = (payload.provider || 'gemini').toLowerCase();
        let cleanKey = ((payload.apiKey || '').trim() ||
          ENV.DEEPSEEK_API_KEY || ENV.GEMINI_API_KEY || ENV.OPENAI_API_KEY || ENV.ANTHROPIC_API_KEY || ENV.GROQ_API_KEY || '').replace(/^["']|["']$/g, '');
        const model = (payload.model || '').trim();
        const baseUrl = (payload.baseUrl || '').trim();
        const prompt = (payload.prompt || '').trim();
        const folder = payload.folder || 'dvd_flow';
        const tables = payload.tables || [];

        if (!prompt) return sendJSON(res, 400, { success: false, error: 'A instrução do usuário não pode estar vazia.' });
        if (provider !== 'ollama' && !cleanKey) {
          return sendJSON(res, 400, {
            success: false,
            error: `Chave de API não informada para o provedor ${provider.toUpperCase()}. Configure sua chave de API.`
          });
        }

        if (provider === 'gemini' && cleanKey.startsWith('sk-')) {
          provider = cleanKey.startsWith('sk-or-') ? 'openrouter' : 'deepseek';
        }

        const schemaText = Array.isArray(tables) && tables.length > 0
          ? tables.map(t => `- ${t.name} (${(t.columns || []).map(c => typeof c === 'string' ? c : c.name).join(', ') || 'colunas padrão'})`).join('\n')
          : `Tabelas da pasta ${folder}`;

        const systemPrompt = `Você é um Engenheiro de Dados especialista em DuckDB e SQL analítico moderno.
Sua única função é gerar consultas SQL modulares utilizando EXCLUSIVAMENTE a sintaxe CTE (Common Table Expressions com WITH).
Regras Obrigatórias:
1. Comece com "WITH" e divida o pipeline em passos graduais.
2. Finalize SEMPRE com "SELECT * FROM <nome_da_ultima_cte>;"
3. Utilize SOMENTE as tabelas e colunas fornecidas no contexto.
4. Retorne ESTRITAMENTE o código SQL limpo, sem explicações em texto ou Markdown.`;

        const userContent = `Contexto DuckDB:\nPasta: "${folder}"\nTabelas:\n${schemaText}\n\nInstrução:\n"${prompt}"\n\nGere o SQL com CTEs:`;
        let generatedSql = '';

        if (['deepseek', 'openai', 'openrouter', 'groq', 'mistral', 'together', 'custom'].includes(provider)) {
          let endpoint = baseUrl ? `${baseUrl.replace(/\/+$/, '')}/chat/completions` : null;
          if (!endpoint) {
            if (provider === 'deepseek') endpoint = 'https://api.deepseek.com/chat/completions';
            else if (provider === 'openrouter') endpoint = 'https://openrouter.ai/api/v1/chat/completions';
            else if (provider === 'groq') endpoint = 'https://api.groq.com/openai/v1/chat/completions';
            else if (provider === 'mistral') endpoint = 'https://api.mistral.ai/v1/chat/completions';
            else if (provider === 'together') endpoint = 'https://api.together.xyz/v1/chat/completions';
            else endpoint = 'https://api.openai.com/v1/chat/completions';
          }
          let aiModel = model;
          if (!aiModel || aiModel.startsWith('gemini')) {
            aiModel = provider === 'deepseek' ? 'deepseek-chat'
              : provider === 'openrouter' ? 'deepseek/deepseek-chat'
              : provider === 'groq' ? 'llama-3.3-70b-versatile'
              : provider === 'mistral' ? 'mistral-large-latest' : 'gpt-4o-mini';
          }
          const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${cleanKey}` };
          const resp = await fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({ model: aiModel, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userContent }], temperature: 0.1 })
          });
          const data = await resp.json();
          if (!resp.ok) throw new Error(data?.error?.message || resp.statusText);
          generatedSql = data?.choices?.[0]?.message?.content || '';
        } else if (provider === 'gemini') {
          const listResp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${cleanKey}`);
          const listData = await listResp.json();
          if (!listResp.ok) throw new Error(listData?.error?.message || listResp.statusText);
          const contentModels = (listData.models || []).filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'));
          const candidateList = [];
          const reqClean = model.toLowerCase().replace(/^models\//, '');
          if (reqClean) {
            const pick = contentModels.find(m => m.name.toLowerCase().includes(reqClean));
            if (pick) candidateList.push(pick.name);
          }
          contentModels.forEach(m => { if (m.name.includes('flash') && !candidateList.includes(m.name)) candidateList.push(m.name); });
          if (candidateList.length === 0 && contentModels[0]) candidateList.push(contentModels[0].name);

          let lastErr = null;
          for (const mName of candidateList) {
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/${mName}:generateContent?key=${cleanKey}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userContent}` }] }], generationConfig: { temperature: 0.1 } })
            });
            const data = await resp.json();
            if (resp.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
              generatedSql = data.candidates[0].content.parts[0].text;
              break;
            }
            lastErr = new Error(data?.error?.message || resp.statusText);
          }
          if (!generatedSql) throw lastErr || new Error('Nenhum modelo Gemini respondeu.');
        } else if (provider === 'claude') {
          const resp = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': cleanKey, 'anthropic-version': '2023-06-01' },
            body: JSON.stringify({ model: model || 'claude-3-5-haiku-20241022', max_tokens: 2048, system: systemPrompt, messages: [{ role: 'user', content: userContent }] })
          });
          const data = await resp.json();
          if (!resp.ok) throw new Error(data?.error?.message || resp.statusText);
          generatedSql = data?.content?.[0]?.text || '';
        } else if (provider === 'ollama') {
          const ollamaUrl = baseUrl ? `${baseUrl.replace(/\/+$/, '')}/api/chat` : 'http://localhost:11434/api/chat';
          const resp = await fetch(ollamaUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: model || 'llama3.2', messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userContent }], stream: false })
          });
          const data = await resp.json();
          if (!resp.ok) throw new Error(data?.error || resp.statusText);
          generatedSql = data?.message?.content || '';
        } else {
          throw new Error(`Provedor desconhecido: ${provider}`);
        }

        const cleanSql = (generatedSql || '').trim().replace(/^```(?:sql)?\s*/i, '').replace(/\s*```$/i, '').trim();
        sendJSON(res, 200, { success: true, sql: cleanSql, provider, folder });
      } catch (err) {
        sendJSON(res, 500, { success: false, error: err.message });
      }
    }).catch(pe => sendJSON(res, 400, { success: false, error: pe.message }));
    return true;
  }

  // 10. Execute DuckDB Query (/api/query for DV Flow)
  if (req.method === 'POST' && reqPath === '/api/query') {
    readJsonBody(req).then(payload => {
      const userSql = payload.sql;
      if (!userSql || !userSql.trim()) return sendJSON(res, 400, { success: false, error: 'Query SQL vazia.' });

      const localFiles = scanDataFiles(ROOT_DIR);
      scanS3Files(ROOT_DIR, DUCKDB_BIN, ENV, false, (s3Err, s3Files) => {
        const files = [...localFiles, ...(s3Files || [])];
        const preamble = buildPreamble(files, ENV);
        const startTime = Date.now();
        const cleanUserSql = userSql.trim().replace(/;+\s*$/, '');
        const isWith = /^with\b/i.test(cleanUserSql);
        const summarizeCmd = isWith ? `SUMMARIZE ${cleanUserSql}` : `SUMMARIZE (${cleanUserSql})`;
        const multiQuery = `${preamble}\n${cleanUserSql};\n${summarizeCmd};`;

        function finishResult(rowsData, summaryData, durationMs, isPreParsed) {
          try {
            let rows = rowsData;
            if (!isPreParsed && typeof rowsData === 'string') {
              const trimmed = (rowsData || '').trim();
              rows = trimmed ? JSON.parse(trimmed) : [];
            }
            const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
            sendJSON(res, 200, {
              success: true,
              columns,
              rows,
              summary: summaryData || [],
              rowCount: rows.length,
              executionTimeMs: durationMs
            });
          } catch (pe) {
            sendJSON(res, 200, { success: false, error: 'Erro ao interpretar JSON do DuckDB: ' + pe.message });
          }
        }

        execFile(DUCKDB_BIN, ['-json', '-c', multiQuery], {
          cwd: ROOT_DIR,
          maxBuffer: 256 * 1024 * 1024,
          timeout: 60000
        }, (err, stdout) => {
          if (err) {
            const fallbackQuery = `${preamble}\n${cleanUserSql};`;
            execFile(DUCKDB_BIN, ['-json', '-c', fallbackQuery], {
              cwd: ROOT_DIR,
              maxBuffer: 256 * 1024 * 1024,
              timeout: 60000
            }, (fbErr, fbStdout, fbStderr) => {
              const durationMs = Date.now() - startTime;
              if (fbErr) return sendJSON(res, 200, { success: false, error: fbStderr || fbErr.message, executionTimeMs: durationMs });
              finishResult(fbStdout, [], durationMs, false);
            });
            return;
          }

          const durationMs = Date.now() - startTime;
          const parsed = parseMultiJson(stdout);
          finishResult(parsed[0] || [], parsed[1] || [], durationMs, true);
        });
      });
    }).catch(pe => sendJSON(res, 500, { success: false, error: pe.message }));
    return true;
  }

  return false;
}

module.exports = {
  handleFlowApi,
  scanDataFiles,
  scanS3Files,
  buildPreamble,
  parseMultiJson,
  getS3Config,
  invalidateS3Cache
};
