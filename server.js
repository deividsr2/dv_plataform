const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile, execSync } = require('child_process');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;

// Carregar variáveis de ambiente do .env de forma nativa e segura
function loadEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (fs.existsSync(envPath)) {
    try {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx > 0) {
          const k = trimmed.slice(0, eqIdx).trim();
          let v = trimmed.slice(eqIdx + 1).trim();
          if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
            v = v.slice(1, -1);
          }
          if (!process.env[k]) {
            process.env[k] = v;
          }
        }
      }
    } catch (e) {
      console.error('[ENV] Erro ao carregar .env:', e.message);
    }
  }
}
loadEnv();

// Ensure default lake and jobs directories exist
const defaultJobsDir = path.join(ROOT_DIR, 'lake', 'jobs');
if (!fs.existsSync(defaultJobsDir)) {
  try { fs.mkdirSync(defaultJobsDir, { recursive: true }); } catch (e) {}
}

function getS3Config() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const bucket = process.env.AWS_S3_BUCKET;
  const region = process.env.AWS_REGION || 'us-east-1';
  if (accessKeyId && secretAccessKey && bucket) {
    return {
      accessKeyId,
      secretAccessKey,
      region,
      bucket,
      prefix: process.env.AWS_S3_PREFIX || 'dvd_flow'
    };
  }
  return null;
}

function getDuckDBBinary() {
  const possiblePaths = [
    path.join(__dirname, 'duckdb.exe'),
    'duckdb',
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages', 'DuckDB.cli_Microsoft.Winget.Source_8wekyb3d8bbwe', 'duckdb.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Links', 'duckdb.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WindowsApps', 'duckdb.exe'),
    'C:\\ProgramData\\chocolatey\\bin\\duckdb.exe',
    path.join(process.env.USERPROFILE || '', 'scoop', 'shims', 'duckdb.exe')
  ];

  // Dynamic WinGet package search
  const wingetPkgDir = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages');
  try {
    if (fs.existsSync(wingetPkgDir)) {
      const entries = fs.readdirSync(wingetPkgDir);
      for (const entry of entries) {
        if (entry.toLowerCase().includes('duckdb')) {
          const candidate = path.join(wingetPkgDir, entry, 'duckdb.exe');
          if (fs.existsSync(candidate) && !possiblePaths.includes(candidate)) {
            possiblePaths.push(candidate);
          }
        }
      }
    }
  } catch (e) {}

  for (const p of possiblePaths) {
    try {
      execSync(`"${p}" --version`, { stdio: 'ignore' });
      return p;
    } catch (e) {}
  }
  return 'duckdb';
}

const DUCKDB_BIN = getDuckDBBinary();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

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
    } catch (e) {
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
  } catch (e) {
    return { delim: ';', encoding: 'latin-1' };
  }
}

function scanDataFiles(dir, baseDir = dir) {
  let results = [];
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'brain' || entry.name === 'css' || entry.name === 'js') {
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        results = results.concat(scanDataFiles(fullPath, baseDir));
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (ext === '.csv' || ext === '.parquet') {
          const folderRel = path.dirname(relPath).replace(/\\/g, '/');
          const folderName = folderRel === '.' ? '' : folderRel;
          const baseName = path.basename(entry.name, ext).replace(/[^a-zA-Z0-9_]/g, '_');
          const fullName = folderName ? `${folderName.replace(/[^a-zA-Z0-9_]/g, '_')}_${baseName}` : baseName;
          results.push({
            name: baseName,
            fullName: fullName,
            file: relPath,
            fullPath: fullPath,
            folder: folderName || '(Raiz)',
            type: ext === '.csv' ? 'csv' : 'parquet'
          });
        }
      }
    }
  } catch (err) {}
  return results;
}

let s3Cache = { timestamp: 0, files: [] };
const S3_CACHE_TTL_MS = 60000;

function callLakeService(action, params, callback) {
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

function scanS3Files(forceRefresh, callback) {
  const s3Config = getS3Config();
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
            fullName: fullName,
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

function buildPreamble(files) {
  let preamble = '';
  const s3Config = getS3Config();
  const hasS3 = files.some(f => f.isS3) || (s3Config !== null);

  if (hasS3 && s3Config) {
    preamble += `LOAD httpfs;\n`;
    preamble += `SET s3_region='${s3Config.region}';\n`;
    preamble += `SET s3_access_key_id='${s3Config.accessKeyId}';\n`;
    preamble += `SET s3_secret_access_key='${s3Config.secretAccessKey}';\n`;
  }

  const registeredNames = new Set();

  files.forEach(f => {
    const safeFile = f.file.replace(/'/g, "''");
    let createSql = '';
    if (f.isS3) {
      if (f.type === 'csv') {
        createSql = `read_csv_auto('${safeFile}')`;
      } else {
        createSql = `read_parquet('${safeFile}')`;
      }
    } else {
      if (f.type === 'csv') {
        const { delim, encoding } = detectCsvParams(f.fullPath);
        createSql = `read_csv('${safeFile}', auto_detect=true, delim='${delim}', encoding='${encoding}', header=true)`;
      } else {
        createSql = `read_parquet('${safeFile}')`;
      }
    }

    // Register full name (e.g. dvd_flow_arvore or lake_arvore)
    preamble += `CREATE OR REPLACE VIEW "${f.fullName}" AS SELECT * FROM ${createSql};\n`;

    // Also register base name (e.g. arvore) if not already registered
    if (f.name !== f.fullName && !registeredNames.has(f.name)) {
      preamble += `CREATE OR REPLACE VIEW "${f.name}" AS SELECT * FROM "${f.fullName}";\n`;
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
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\') {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === '[') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0 && start !== -1) {
        try {
          arrays.push(JSON.parse(cleanOutput.slice(start, i + 1)));
        } catch (pe) {}
        start = -1;
      }
    }
  }
  return arrays;
}

const server = http.createServer((req, res) => {
  let reqPath = decodeURI(req.url.split('?')[0]);

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // API Route: Data Lake & Schema Drill-Down (Folders -> Tables -> Columns)
  if (req.method === 'GET' && (reqPath === '/api/lake' || reqPath === '/api/tables')) {
    try {
      const forceRefresh = req.url.includes('refresh=1');
      const localFiles = scanDataFiles(ROOT_DIR);

      scanS3Files(forceRefresh, (s3Err, s3Files) => {
        const files = [...localFiles, ...(s3Files || [])];
        if (files.length === 0) {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ success: true, folders: [], tables: [] }));
          return;
        }

        // Group files by folder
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

        // Single-shot schema inspection via DuckDB
        let describeQueries = [];
        let countQueries = [];
        let preamble = buildPreamble(files);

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
          }

          if (!err && stdout) {
            try {
              const cleanOutput = stdout.trim();
              const arrays = parseMultiJson(cleanOutput);

              if (arrays[0] && Array.isArray(arrays[0])) {
                arrays[0].forEach(row => {
                  if (!columnsByTable.has(row.table_id)) columnsByTable.set(row.table_id, []);
                  columnsByTable.get(row.table_id).push({
                    name: row.column_name,
                    type: row.column_type
                  });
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
          folderMap.forEach((fGroup, folderName) => {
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

          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            success: true,
            folders,
            tables: files.map(tf => ({
              name: tf.name,
              fullName: tf.fullName,
              file: tf.file,
              isS3: !!tf.isS3,
              type: tf.type
            }))
          }));
        });
      });
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // API Route: List Available Folders (Local & S3)
  if (req.method === 'GET' && reqPath === '/api/lake/folders') {
    callLakeService('list_folders', {}, (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: err.message }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data || { success: true }));
    });
    return;
  }

  // API Route: Create Folder (Local or S3)
  if (req.method === 'POST' && reqPath === '/api/lake/create-folder') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        callLakeService('create_folder', payload, (err, data) => {
          if (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: false, error: err.message }));
            return;
          }
          s3Cache.timestamp = 0; // invalidate S3 cache
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(data));
        });
      } catch (pe) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: pe.message }));
      }
    });
    return;
  }

  // API Route: Generate S3 Presigned Upload URL
  if (req.method === 'POST' && reqPath === '/api/lake/presigned-upload') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        callLakeService('presigned_upload', payload, (err, data) => {
          if (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: false, error: err.message }));
            return;
          }
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(data));
        });
      } catch (pe) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: pe.message }));
      }
    });
    return;
  }

  // API Route: Convert Uploaded File to Compressed Parquet
  if (req.method === 'POST' && reqPath === '/api/lake/convert-file') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        callLakeService('convert_file', payload, (err, data) => {
          if (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: false, error: err.message }));
            return;
          }
          s3Cache.timestamp = 0; // invalidate S3 cache
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(data));
        });
      } catch (pe) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: pe.message }));
      }
    });
    return;
  }

  // API Route: Direct Stream Upload to Local Lake
  if (req.method === 'POST' && reqPath === '/api/lake/upload-local') {
    try {
      const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const folder = urlObj.searchParams.get('folder') || 'lake';
      const filename = urlObj.searchParams.get('filename') || 'upload.csv';
      const compress = urlObj.searchParams.get('compress') === '1';

      const cleanFolder = folder.replace(/\.\./g, '').trim() || 'lake';
      const cleanFilename = filename.replace(/[^a-zA-Z0-9_.\-]/g, '_');
      const targetDir = path.join(ROOT_DIR, cleanFolder);
      fs.mkdirSync(targetDir, { recursive: true });

      const tempFilePath = path.join(targetDir, cleanFilename);
      const writeStream = fs.createWriteStream(tempFilePath);

      req.pipe(writeStream);
      writeStream.on('finish', () => {
        if (compress && (cleanFilename.endsWith('.csv') || cleanFilename.endsWith('.xlsx'))) {
          callLakeService('convert_file', {
            source: tempFilePath.replace(/\\/g, '/'),
            folder: cleanFolder,
            targetName: path.basename(cleanFilename, path.extname(cleanFilename)),
            compressToParquet: true,
            deleteSource: true,
            isS3: false
          }, (convErr, convResult) => {
            s3Cache.timestamp = 0;
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(convResult || { success: true }));
          });
        } else {
          s3Cache.timestamp = 0;
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ success: true, file: tempFilePath.replace(/\\/g, '/') }));
        }
      });
      writeStream.on('error', (err) => {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      });
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // API Route: Save Query / View Result to Lake as Parquet / CSV
  if (req.method === 'POST' && reqPath === '/api/lake/save-query-result') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const userSql = payload.sql;
        const destFolder = (payload.folder || '').trim().replace(/^\/+|\/+$/g, '');
        const tableName = (payload.tableName || '').trim();
        const isS3 = Boolean(payload.isS3);
        const format = (payload.format || 'parquet').toLowerCase();
        const writeMode = (payload.writeMode || 'overwrite').toLowerCase();
        const rawMergeKey = (payload.mergeKey || '').trim();
        const cleanMergeKey = rawMergeKey.replace(/[^a-zA-Z0-9_]/g, '');

        if (!userSql || !userSql.trim()) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ success: false, error: 'Consulta SQL vazia.' }));
          return;
        }
        if (!tableName) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ success: false, error: 'Nome da tabela é obrigatório.' }));
          return;
        }

        const cleanTable = tableName.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+|_+$/g, '');
        const s3Config = getS3Config();
        const ext = format === 'parquet' ? '.parquet' : '.csv';

        let targetUri = '';
        let fullLocalPath = '';
        let tempLocalPath = '';
        let tempUri = '';
        const startTime = Date.now();

        if (isS3) {
          if (!s3Config) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: false, error: 'Credenciais AWS S3 ausentes no .env' }));
            return;
          }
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
        scanS3Files(false, (s3Err, s3Files) => {
          const files = [...localFiles, ...(s3Files || [])];
          const preamble = buildPreamble(files);

          const cleanUserSql = userSql.trim().replace(/;+\s*$/, '');
          const isParquet = format === 'parquet';
          const formatClause = isParquet ? '(FORMAT PARQUET, COMPRESSION ZSTD)' : "(HEADER, DELIMITER ';')";
          const reader = isParquet ? 'read_parquet' : 'read_csv_auto';

          // Check if target currently exists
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
CREATE TEMP TABLE __combined__ AS 
  SELECT * FROM ${reader}('${targetUri}') 
  UNION ALL 
  SELECT * FROM __incoming__;
COPY __combined__ TO '${tempUri}' ${formatClause};
SELECT count(*) as total_rows FROM ${reader}('${tempUri}');
`;
          } else if (targetExists && (writeMode === 'merge' || writeMode === 'update')) {
            usingTempFile = true;
            const keyCol = cleanMergeKey || 'id';
            executionSql = `
CREATE TEMP TABLE __incoming__ AS ${cleanUserSql};
CREATE TEMP TABLE __combined__ AS 
  SELECT e.* FROM ${reader}('${targetUri}') e 
  WHERE e."${keyCol}" NOT IN (SELECT "${keyCol}" FROM __incoming__) 
  UNION ALL 
  SELECT * FROM __incoming__;
COPY __combined__ TO '${tempUri}' ${formatClause};
SELECT count(*) as total_rows FROM ${reader}('${tempUri}');
`;
          } else {
            // Overwrite, truncate, or target file doesn't exist yet
            usingTempFile = false;
            executionSql = `
COPY (${cleanUserSql}) TO '${targetUri}' ${formatClause};
SELECT count(*) as total_rows FROM ${reader}('${targetUri}');
`;
          }

          const fullSql = `${preamble}\n${executionSql}`;

          execFile(DUCKDB_BIN, ['-json', '-c', fullSql], {
            cwd: ROOT_DIR,
            maxBuffer: 64 * 1024 * 1024,
            timeout: 60000
          }, (execErr, stdout, stderr) => {
            if (execErr) {
              console.error('[ERRO SALVAR LAKE]:', stderr || execErr.message);
              if (usingTempFile && !isS3 && fs.existsSync(tempLocalPath)) {
                try { fs.unlinkSync(tempLocalPath); } catch (_) {}
              }
              res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({
                success: false,
                error: stderr || execErr.message
              }));
              return;
            }

            if (usingTempFile && !isS3) {
              try {
                fs.copyFileSync(tempLocalPath, fullLocalPath);
                fs.unlinkSync(tempLocalPath);
              } catch (copyErr) {
                console.error('[ERRO ATUALIZAR ARQUIVO DESTINO]:', copyErr.message);
              }
            }

            if (isS3) {
              s3Cache.timestamp = 0; // invalidate S3 cache only when S3 changed
            }
            let rowCount = 0;
            try {
              const rows = JSON.parse((stdout || '').trim() || '[]');
              if (Array.isArray(rows) && rows[0]) {
                rowCount = Number(rows[0].total_rows || 0);
              }
            } catch (e) {}

            const durationMs = Date.now() - startTime;
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
              success: true,
              target: targetUri,
              folder: destFolder,
              tableName: cleanTable,
              format,
              rowCount,
              writeMode,
              durationMs,
              isS3
            }));
          });
        });
      } catch (pe) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: pe.message }));
      }
    });
    return;
  }

  // API Route: Salvar Arquivos de Agendamento (Windows .bat, Linux .sh, AWS Lambda .py, SQL)
  if (req.method === 'POST' && reqPath === '/api/schedules/save') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const jobName = (payload.jobName || 'job').trim();
        const safeName = jobName.toLowerCase().replace(/[^a-z0-9_]/g, '_');
        const scriptsDir = path.join(ROOT_DIR, 'lake', 'jobs', 'scripts');
        fs.mkdirSync(scriptsDir, { recursive: true });

        const savedFiles = [];

        // Save SQL script
        if (payload.sql) {
          const sqlPath = path.join(scriptsDir, `${safeName}.sql`);
          fs.writeFileSync(sqlPath, payload.sql, 'utf8');
          savedFiles.push(`lake/jobs/scripts/${safeName}.sql`);
        }

        // Save Windows .bat
        if (payload.batContent) {
          const batPath = path.join(scriptsDir, `${safeName}.bat`);
          fs.writeFileSync(batPath, payload.batContent, 'utf8');
          savedFiles.push(`lake/jobs/scripts/${safeName}.bat`);
        }

        // Save Linux .sh
        if (payload.shContent) {
          const shPath = path.join(scriptsDir, `${safeName}.sh`);
          fs.writeFileSync(shPath, payload.shContent, 'utf8');
          savedFiles.push(`lake/jobs/scripts/${safeName}.sh`);
        }

        // Save AWS Lambda .py
        if (payload.pyContent) {
          const pyPath = path.join(scriptsDir, `lambda_${safeName}.py`);
          fs.writeFileSync(pyPath, payload.pyContent, 'utf8');
          savedFiles.push(`lake/jobs/scripts/lambda_${safeName}.py`);
        }

        // Update lake/jobs/schedules.json
        const schedulesFile = path.join(ROOT_DIR, 'lake', 'jobs', 'schedules.json');
        let currentSchedules = [];
        if (fs.existsSync(schedulesFile)) {
          try {
            currentSchedules = JSON.parse(fs.readFileSync(schedulesFile, 'utf8') || '[]');
          } catch (_) {}
        }

        const newSchedule = {
          id: payload.id || `sched-${Date.now()}`,
          jobId: payload.jobId,
          jobName: payload.jobName,
          platform: payload.platform,
          cronExpr: payload.cronExpr,
          frequencyText: payload.frequencyText,
          targetOutput: payload.targetOutput,
          safeName: safeName,
          savedFiles: savedFiles,
          commandToRun: payload.commandToRun,
          createdAt: Date.now()
        };

        const existingIdx = currentSchedules.findIndex(s => s.id === newSchedule.id || (s.jobId === newSchedule.jobId && s.platform === newSchedule.platform));
        if (existingIdx >= 0) {
          currentSchedules[existingIdx] = newSchedule;
        } else {
          currentSchedules.unshift(newSchedule);
        }

        fs.writeFileSync(schedulesFile, JSON.stringify(currentSchedules, null, 2), 'utf8');

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          success: true,
          schedule: newSchedule,
          savedFiles: savedFiles
        }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // API Route: Listar Agendamentos Salvos
  if (req.method === 'GET' && reqPath === '/api/schedules') {
    const schedulesFile = path.join(ROOT_DIR, 'lake', 'jobs', 'schedules.json');
    let schedules = [];
    if (fs.existsSync(schedulesFile)) {
      try {
        schedules = JSON.parse(fs.readFileSync(schedulesFile, 'utf8') || '[]');
      } catch (_) {}
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ success: true, schedules }));
    return;
  }

  // API Route: Excluir Agendamento
  if (req.method === 'DELETE' && reqPath.startsWith('/api/schedules/')) {
    const schedId = reqPath.replace('/api/schedules/', '').trim();
    const schedulesFile = path.join(ROOT_DIR, 'lake', 'jobs', 'schedules.json');
    let schedules = [];
    if (fs.existsSync(schedulesFile)) {
      try {
        schedules = JSON.parse(fs.readFileSync(schedulesFile, 'utf8') || '[]');
      } catch (_) {}
    }
    schedules = schedules.filter(s => s.id !== schedId);
    fs.writeFileSync(schedulesFile, JSON.stringify(schedules, null, 2), 'utf8');
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ success: true, schedId }));
    return;
  }

  // API Route: AI Text-to-CTE Generation (Gemini, DeepSeek, OpenAI, OpenRouter, Claude, Ollama, Groq, Custom)
  if (req.method === 'POST' && reqPath === '/api/ai/generate-cte') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        let provider = (payload.provider || 'gemini').toLowerCase();
        let cleanKey = ((payload.apiKey || '').trim() ||
          process.env.DEEPSEEK_API_KEY ||
          process.env.GEMINI_API_KEY ||
          process.env.OPENAI_API_KEY ||
          process.env.ANTHROPIC_API_KEY ||
          process.env.GROQ_API_KEY || '').replace(/^["']|["']$/g, '');
        const model = (payload.model || '').trim();
        const baseUrl = (payload.baseUrl || '').trim();
        const prompt = (payload.prompt || '').trim();
        const folder = payload.folder || 'dvd_flow';
        const tables = payload.tables || [];

        if (!prompt) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ success: false, error: 'A instrução do usuário não pode estar vazia.' }));
        }

        if (provider !== 'ollama' && !cleanKey) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({
            success: false,
            error: `Chave de API não informada para o provedor ${provider.toUpperCase()}. Clique no ícone de engrenagem ⚙️ para configurar sua chave de API.`
          }));
        }

        // Auto-detect provider if user left 'gemini' but pasted a key starting with 'sk-'
        if (provider === 'gemini' && cleanKey.startsWith('sk-')) {
          if (cleanKey.startsWith('sk-or-')) {
            console.log("[AI] Chave iniciada com 'sk-or-' detectada. Redirecionando para OpenRouter...");
            provider = 'openrouter';
          } else {
            console.log("[AI] Chave iniciada com 'sk-' detectada no modo Gemini. Redirecionando automaticamente para DeepSeek...");
            provider = 'deepseek';
          }
        }

        // Schema context formatting
        let schemaText = '';
        if (Array.isArray(tables) && tables.length > 0) {
          schemaText = tables.map(t => {
            const cols = (t.columns || []).map(c => typeof c === 'string' ? c : c.name).join(', ');
            return `- ${t.name} (${cols || 'colunas padrão'})`;
          }).join('\n');
        } else {
          schemaText = `Tabelas da pasta ${folder}`;
        }

        const systemPrompt = `Você é um Engenheiro de Dados especialista em DuckDB e SQL analítico moderno.
Sua única função é gerar consultas SQL modulares utilizando EXCLUSIVAMENTE a sintaxe CTE (Common Table Expressions com WITH).

Regras Obrigatórias de Arquitetura CTE:
1. Comece com "WITH" e divida o pipeline em passos graduais e lógicos:
   - Origens/Filtros iniciais para carregar e filtrar apenas os dados necessários.
   - Enriquecimento / Junções intermediárias (JOINs claros entre as chaves relacionais).
   - Cálculos, agregações ou formatações finais (GROUP BY, SUM, COUNT, etc.).
2. Dê nomes claros, concisos e em snake_case a cada CTE (ex: vendas_base, produtos_filtrados, vendas_com_produtos, resumo_faturamento).
3. Finalize SEMPRE com "SELECT * FROM <nome_da_ultima_cte>;"
4. Utilize SOMENTE as tabelas e colunas fornecidas no contexto do banco. Não invente colunas ou tabelas que não existam.
5. Em DuckDB, use funções analíticas e de agregação padrão (SUM, AVG, COUNT, ROUND, COALESCE, DATE_TRUNC).
6. Retorne ESTRITAMENTE o código SQL limpo. Sem cumprimentos, sem explicações em Markdown ou texto fora da consulta.`;

        const userContent = `Contexto do Banco de Dados (DuckDB):
Pasta selecionada: "${folder}"
Tabelas e colunas disponíveis:
${schemaText}

Instrução do usuário:
"${prompt}"

Gere a consulta SQL modular completa com CTEs encadeadas:`;

        let generatedSql = '';

        if (
          provider === 'deepseek' ||
          provider === 'openai' ||
          provider === 'openrouter' ||
          provider === 'groq' ||
          provider === 'mistral' ||
          provider === 'together' ||
          provider === 'custom'
        ) {
          let endpoint = baseUrl ? `${baseUrl.replace(/\/+$/, '')}/chat/completions` : null;
          if (!endpoint) {
            if (provider === 'deepseek') endpoint = 'https://api.deepseek.com/chat/completions';
            else if (provider === 'openrouter') endpoint = 'https://openrouter.ai/api/v1/chat/completions';
            else if (provider === 'groq') endpoint = 'https://api.groq.com/openai/v1/chat/completions';
            else if (provider === 'mistral') endpoint = 'https://api.mistral.ai/v1/chat/completions';
            else if (provider === 'together') endpoint = 'https://api.together.xyz/v1/chat/completions';
            else endpoint = 'https://api.openai.com/v1/chat/completions';
          }

          let aiModel = (model || '').trim();
          if (!aiModel || aiModel.startsWith('gemini')) {
            if (provider === 'deepseek') aiModel = 'deepseek-chat';
            else if (provider === 'openrouter') aiModel = 'deepseek/deepseek-chat';
            else if (provider === 'groq') aiModel = 'llama-3.3-70b-versatile';
            else if (provider === 'mistral') aiModel = 'mistral-large-latest';
            else aiModel = 'gpt-4o-mini';
          }

          console.log(`[AI] Chamando provedor ${provider.toUpperCase()} no endpoint ${endpoint} com modelo ${aiModel}...`);

          const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${cleanKey}`
          };

          if (provider === 'openrouter') {
            headers['HTTP-Referer'] = 'http://localhost:3000';
            headers['X-Title'] = 'Obsidian FlowLake';
          }

          let resp = await fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              model: aiModel,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userContent }
              ],
              temperature: 0.1
            })
          });

          let data = await resp.json();

          // Auto-fallback: If auto-switched to DeepSeek and got 401, try OpenAI
          if (!resp.ok && provider === 'deepseek' && resp.status === 401 && (payload.provider || 'gemini') === 'gemini') {
            console.log('[AI] Tentativa com DeepSeek retornou 401. Tentando como chave da OpenAI...');
            const openAiResp = await fetch('https://api.openai.com/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${cleanKey}`
              },
              body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                  { role: 'system', content: systemPrompt },
                  { role: 'user', content: userContent }
                ],
                temperature: 0.1
              })
            });
            const openAiData = await openAiResp.json();
            if (openAiResp.ok) {
              resp = openAiResp;
              data = openAiData;
              provider = 'openai';
            }
          }

          if (!resp.ok) {
            const errDetail = data?.error?.message || (typeof data?.error === 'string' ? data.error : resp.statusText);
            console.error(`[AI] Erro no provedor ${provider}:`, resp.status, errDetail);
            throw new Error(`Erro na API ${provider.toUpperCase()} (${resp.status}): ${errDetail}`);
          }

          generatedSql = data?.choices?.[0]?.message?.content || '';
        } else if (provider === 'gemini') {
          // Step 1: Query ListModels directly to discover what models exist for this specific key
          const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${cleanKey}`;
          console.log('[GEMINI] Consultando modelos disponíveis via ListModels...');
          const listResp = await fetch(listUrl);
          const listData = await listResp.json();

          if (!listResp.ok) {
            const msg = listData?.error?.message || listResp.statusText;
            console.error('[GEMINI] Erro ao listar modelos:', listResp.status, msg);
            throw new Error(`Erro na API Gemini (${listResp.status}): ${msg}`);
          }

          const allModels = listData.models || [];
          console.log(`[GEMINI] Total de modelos retornados pela conta: ${allModels.length}`);

          // Filter models that support generateContent
          const contentModels = allModels.filter(m =>
            Array.isArray(m.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes('generateContent')
          );

          if (contentModels.length === 0) {
            console.error('[GEMINI] Nenhum modelo suporta generateContent:', allModels);
            throw new Error('Nenhum modelo compatível com generateContent foi encontrado para esta chave no Google AI Studio.');
          }

          console.log('[GEMINI] Modelos compatíveis encontrados:', contentModels.map(m => m.name).join(', '));

          // Build candidate list of models from account with automatic failover (handles 503 high demand, 429 rate limit, 404)
          const candidateList = [];

          const reqClean = (model || '').trim().toLowerCase().replace(/^models\//, '');
          if (reqClean) {
            const userPick = contentModels.find(m => m.name.toLowerCase().includes(reqClean));
            if (userPick) candidateList.push(userPick.name);
          }

          const preferredPatterns = [
            'gemini-3.7-flash',
            'gemini-3.5-flash',
            'gemini-flash-latest',
            'gemini-flash-lite-latest',
            'gemini-3.8-flash',
            'gemini-3.6-flash',
            'gemini-3.1-flash-lite',
            'gemini-3-flash-preview',
            'gemini-2.0-flash',
            'gemini-pro-latest'
          ];

          for (const pat of preferredPatterns) {
            const found = contentModels.find(m => m.name.includes(pat));
            if (found && !candidateList.includes(found.name)) {
              candidateList.push(found.name);
            }
          }

          contentModels.forEach(m => {
            if (m.name.includes('flash') && !candidateList.includes(m.name)) {
              candidateList.push(m.name);
            }
          });

          if (candidateList.length === 0 && contentModels.length > 0) {
            candidateList.push(contentModels[0].name);
          }

          console.log('[GEMINI] Fila de modelos para tentativa com failover:', candidateList);

          let successText = null;
          let lastGeminiError = null;

          for (const mName of candidateList) {
            console.log(`[GEMINI] Tentando executar com: ${mName}...`);
            try {
              const genUrl = `https://generativelanguage.googleapis.com/v1beta/${mName}:generateContent?key=${cleanKey}`;
              const resp = await fetch(genUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [
                    {
                      role: 'user',
                      parts: [{ text: `${systemPrompt}\n\n${userContent}` }]
                    }
                  ],
                  generationConfig: {
                    temperature: 0.1
                  }
                })
              });

              const data = await resp.json();
              if (resp.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
                successText = data.candidates[0].content.parts[0].text;
                console.log(`[GEMINI] Sucesso na geração com ${mName}!`);
                break;
              }

              const errMsg = data?.error?.message || resp.statusText;
              console.warn(`[GEMINI] Falha com ${mName} (${resp.status}): ${errMsg}`);
              lastGeminiError = new Error(`Erro na API Gemini (${resp.status}): ${errMsg}`);

              if (resp.status === 400 && errMsg.includes('API key')) {
                throw lastGeminiError;
              }
            } catch (err) {
              if (err.message && err.message.includes('API key')) throw err;
              lastGeminiError = err;
            }
          }

          if (!successText) {
            throw lastGeminiError || new Error('Nenhum modelo Gemini conseguiu responder no momento. Tente novamente em instantes.');
          }

          generatedSql = successText;
        } else if (provider === 'claude') {
          const claudeModel = model || 'claude-3-5-haiku-20241022';
          const apiUrl = 'https://api.anthropic.com/v1/messages';
          const resp = await fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': cleanKey,
              'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
              model: claudeModel,
              max_tokens: 2048,
              system: systemPrompt,
              messages: [{ role: 'user', content: userContent }]
            })
          });
          const data = await resp.json();
          if (!resp.ok) {
            const errDetail = data?.error?.message || resp.statusText;
            throw new Error(`Erro na API Anthropic (${resp.status}): ${errDetail}`);
          }
          generatedSql = data?.content?.[0]?.text || '';
        } else if (provider === 'ollama') {
          const ollamaUrl = baseUrl ? `${baseUrl.replace(/\/+$/, '')}/api/chat` : 'http://localhost:11434/api/chat';
          const ollamaModel = model || 'llama3.2';
          const resp = await fetch(ollamaUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: ollamaModel,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userContent }
              ],
              stream: false
            })
          });
          const data = await resp.json();
          if (!resp.ok) {
            const errDetail = data?.error || resp.statusText;
            throw new Error(`Erro no Ollama (${resp.status}): ${errDetail}`);
          }
          generatedSql = data?.message?.content || '';
        } else {
          throw new Error(`Provedor desconhecido: ${provider}`);
        }

        // Clean markdown backticks if returned
        let cleanSql = (generatedSql || '').trim();
        cleanSql = cleanSql.replace(/^```(?:sql)?\s*/i, '').replace(/\s*```$/i, '').trim();

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          success: true,
          sql: cleanSql,
          provider,
          folder
        }));
      } catch (err) {
        console.error('[AI] Erro ao gerar CTE:', err.message);
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          success: false,
          error: err.message
        }));
      }
    });
    return;
  }

  // API Route: Execute DuckDB Query
  if (req.method === 'POST' && reqPath === '/api/query') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const userSql = payload.sql;
        if (!userSql || !userSql.trim()) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ success: false, error: 'Query SQL vazia.' }));
          return;
        }

        const localFiles = scanDataFiles(ROOT_DIR);
        scanS3Files(false, (s3Err, s3Files) => {
          const files = [...localFiles, ...(s3Files || [])];
          const preamble = buildPreamble(files);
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
              res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({
                success: true,
                columns,
                rows,
                summary: summaryData || [],
                rowCount: rows.length,
                executionTimeMs: durationMs
              }));
            } catch (pe) {
              res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({
                success: false,
                error: 'Erro ao interpretar JSON retornado pelo DuckDB: ' + pe.message
              }));
            }
          }

          execFile(DUCKDB_BIN, ['-json', '-c', multiQuery], {
            cwd: ROOT_DIR,
            maxBuffer: 256 * 1024 * 1024,
            timeout: 60000
          }, (err, stdout, stderr) => {
            if (err) {
              // If multi-query with SUMMARIZE failed, try plain query as fallback
              const fallbackQuery = `${preamble}\n${cleanUserSql};`;
              execFile(DUCKDB_BIN, ['-json', '-c', fallbackQuery], {
                cwd: ROOT_DIR,
                maxBuffer: 256 * 1024 * 1024,
                timeout: 60000
              }, (fbErr, fbStdout, fbStderr) => {
                const durationMs = Date.now() - startTime;
                if (fbErr) {
                  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                  res.end(JSON.stringify({
                    success: false,
                    error: fbStderr || fbErr.message,
                    executionTimeMs: durationMs
                  }));
                  return;
                }
                finishResult(fbStdout, [], durationMs, false);
              });
              return;
            }

            const durationMs = Date.now() - startTime;
            const parsed = parseMultiJson(stdout);
            const rows = parsed[0] || [];
            const summary = parsed[1] || [];
            finishResult(rows, summary, durationMs, true);
          });
        });
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: e.message }));
      }
    });
    return;
  }

  // Static files serving
  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
  const filePath = path.join(ROOT_DIR, reqPath);

  // Security: prevent path traversal
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Proibido');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Arquivo não encontrado');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache'
    });

    const stream = fs.createReadStream(filePath);
    stream.on('error', (streamErr) => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Erro ao ler arquivo.');
      }
    });
    stream.pipe(res);
  });
});

process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION]:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[UNHANDLED REJECTION]:', reason);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Porta ${PORT} já está em uso!`);
  } else {
    console.error('Erro no servidor HTTP:', err);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  let isDuckAvailable = false;
  try {
    execSync(`"${DUCKDB_BIN}" --version`, { stdio: 'ignore' });
    isDuckAvailable = true;
  } catch (e) {}

  console.log(`====================================================`);
  console.log(`  OBSIDIAN WEB CLONE COM DUCKDB INICIADO!`);
  console.log(`  Acesse no seu navegador: http://localhost:${PORT}`);
  console.log(`  DuckDB Binário: ${DUCKDB_BIN} ${isDuckAvailable ? '[OK]' : '[NÃO ENCONTRADO - execute: winget install DuckDB.cli]'}`);
  console.log(`====================================================`);
});
