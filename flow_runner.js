#!/usr/bin/env node
/**
 * ==============================================================================
 * FLOW RUNNER CLI (Universal Job Executor)
 * Permite rodar qualquer fluxo de dados headless via linha de comando,
 * cron, Windows Task Scheduler, Docker, VPS ou AWS.
 *
 * Exemplos de uso:
 *   node flow_runner.js --sql "SELECT * FROM read_csv_auto('lake/vendas.csv')" --output "lake/jobs/vendas.parquet" --mode overwrite
 *   node flow_runner.js --file "lake/jobs/scripts/job_vendas.sql" --output "lake/jobs/vendas.parquet" --mode incremental
 *   node flow_runner.js --file "lake/jobs/scripts/job_clientes.sql" --output "lake/jobs/clientes.parquet" --mode merge --key "id"
 * ==============================================================================
 */

const fs = require('fs');
const path = require('path');
const { execFile, execSync } = require('child_process');

const ROOT_DIR = process.cwd();

// Detect DuckDB Binary
function findDuckDbBin() {
  const candidates = [
    'duckdb',
    path.join(ROOT_DIR, 'duckdb'),
    path.join(ROOT_DIR, 'duckdb.exe'),
    '/usr/local/bin/duckdb',
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Packages', 'DuckDB.cli_Microsoft.Winget.Source_8wekyb3d8bbwe', 'duckdb.exe') : null
  ].filter(Boolean);

  for (const c of candidates) {
    try {
      execSync(`"${c}" --version`, { stdio: 'pipe' });
      return c;
    } catch (_) {}
  }
  return 'duckdb';
}

const DUCKDB_BIN = findDuckDbBin();

// Read AWS S3 config from .env if present
function getS3Config() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return null;
  const content = fs.readFileSync(envPath, 'utf8');
  const getVal = key => {
    const match = content.match(new RegExp(`^\\s*${key}\\s*=\\s*(.+)$`, 'm'));
    return match ? match[1].trim().replace(/^['"]|['"]$/g, '') : null;
  };
  const keyId = getVal('AWS_ACCESS_KEY_ID');
  const secret = getVal('AWS_SECRET_ACCESS_KEY');
  const region = getVal('AWS_REGION') || 'us-east-1';
  const bucket = getVal('S3_BUCKET');
  if (keyId && secret && bucket) {
    return { accessKeyId: keyId, secretAccessKey: secret, region, bucket };
  }
  return null;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    sql: null,
    file: null,
    output: null,
    mode: 'overwrite',
    key: 'id',
    format: 'parquet'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--sql' && args[i + 1]) options.sql = args[++i];
    else if (arg === '--file' && args[i + 1]) options.file = args[++i];
    else if (arg === '--output' && args[i + 1]) options.output = args[++i];
    else if (arg === '--mode' && args[i + 1]) options.mode = args[++i].toLowerCase();
    else if (arg === '--key' && args[i + 1]) options.key = args[++i];
    else if (arg === '--format' && args[i + 1]) options.format = args[++i].toLowerCase();
    else if (arg === '--help' || arg === '-h') {
      console.log(`
Uso do Flow Runner CLI:
  node flow_runner.js [opções]

Opções:
  --sql <string>      Comando SQL ou CTE a ser executado
  --file <path>       Arquivo .sql contendo a consulta
  --output <path>     Caminho de saída (ex: lake/jobs/vendas.parquet ou s3://bucket/jobs/vendas.parquet)
  --mode <modo>       Estratégia de gravação:
                        - overwrite   (Sobrescreve a tabela inteira)
                        - incremental (Acrescenta linhas ao final / Append)
                        - truncate    (Limpa e reinsere)
                        - merge       (Upsert baseado na chave primária)
  --key <coluna>      Nome da coluna Chave Primária (para o modo merge, padrão: id)
  --format <fmt>      Formato de saída: parquet (padrão) ou csv
  --help, -h          Exibe esta ajuda
      `);
      process.exit(0);
    }
  }
  return options;
}

async function run() {
  const options = parseArgs();

  let querySql = options.sql;
  if (!querySql && options.file) {
    const fullFilePath = path.resolve(ROOT_DIR, options.file);
    if (!fs.existsSync(fullFilePath)) {
      console.error(`[ERRO]: Arquivo SQL "${options.file}" não encontrado.`);
      process.exit(1);
    }
    querySql = fs.readFileSync(fullFilePath, 'utf8');
  }

  if (!querySql) {
    console.error('[ERRO]: Nenhuma consulta informada. Use --sql "..." ou --file caminho.sql');
    process.exit(1);
  }

  querySql = querySql.trim().replace(/;+\s*$/, '');

  // If no output specified, just run query and print results to stdout
  if (!options.output) {
    console.log(`[INFO]: Executando consulta no DuckDB (Modo Preview/Visualização)...`);
    const preamble = getPreamble();
    const fullSql = `${preamble}\n${querySql};`;

    execFile(DUCKDB_BIN, ['-json', '-c', fullSql], { cwd: ROOT_DIR }, (err, stdout, stderr) => {
      if (err) {
        console.error('[ERRO DUCKDB]:', stderr || err.message);
        process.exit(1);
      }
      try {
        const rows = JSON.parse(stdout || '[]');
        console.log(`[OK]: ${rows.length} linhas retornadas.`);
        console.table(rows.slice(0, 20));
        if (rows.length > 20) console.log(`... e mais ${rows.length - 20} linhas ocultadas.`);
      } catch (_) {
        console.log(stdout);
      }
    });
    return;
  }

  // Running output loading job
  const isS3 = options.output.startsWith('s3://');
  const ext = path.extname(options.output).toLowerCase() || (options.format === 'csv' ? '.csv' : '.parquet');
  const isParquet = ext === '.parquet';
  const formatClause = isParquet ? '(FORMAT PARQUET, COMPRESSION ZSTD)' : "(HEADER, DELIMITER ';')";
  const reader = isParquet ? 'read_parquet' : 'read_csv_auto';

  let targetUri = options.output.replace(/\\/g, '/');
  let fullLocalPath = '';
  let tempLocalPath = '';
  let tempUri = '';

  if (!isS3) {
    fullLocalPath = path.resolve(ROOT_DIR, options.output);
    const dir = path.dirname(fullLocalPath);
    fs.mkdirSync(dir, { recursive: true });
    tempLocalPath = path.join(dir, `_tmp_${Date.now()}_${path.basename(fullLocalPath)}`);
    targetUri = fullLocalPath.replace(/\\/g, '/');
    tempUri = tempLocalPath.replace(/\\/g, '/');
  } else {
    tempUri = targetUri.replace(/(\.[a-z0-9]+)$/i, `_tmp_${Date.now()}$1`);
  }

  const targetExists = !isS3 ? fs.existsSync(fullLocalPath) : false;
  let usingTempFile = false;
  let executionSql = '';

  const writeMode = options.mode;
  const keyCol = options.key.replace(/[^a-zA-Z0-9_]/g, '') || 'id';

  if (targetExists && (writeMode === 'incremental' || writeMode === 'append')) {
    usingTempFile = true;
    executionSql = `
CREATE TEMP TABLE __incoming__ AS ${querySql};
CREATE TEMP TABLE __combined__ AS 
  SELECT * FROM ${reader}('${targetUri}') 
  UNION ALL 
  SELECT * FROM __incoming__;
COPY __combined__ TO '${tempUri}' ${formatClause};
SELECT count(*) as total_rows FROM ${reader}('${tempUri}');
`;
  } else if (targetExists && (writeMode === 'merge' || writeMode === 'update')) {
    usingTempFile = true;
    executionSql = `
CREATE TEMP TABLE __incoming__ AS ${querySql};
CREATE TEMP TABLE __combined__ AS 
  SELECT e.* FROM ${reader}('${targetUri}') e 
  WHERE e."${keyCol}" NOT IN (SELECT "${keyCol}" FROM __incoming__) 
  UNION ALL 
  SELECT * FROM __incoming__;
COPY __combined__ TO '${tempUri}' ${formatClause};
SELECT count(*) as total_rows FROM ${reader}('${tempUri}');
`;
  } else {
    // Overwrite or truncate
    usingTempFile = false;
    executionSql = `
COPY (${querySql}) TO '${targetUri}' ${formatClause};
SELECT count(*) as total_rows FROM ${reader}('${targetUri}');
`;
  }

  const preamble = getPreamble();
  const fullSql = `${preamble}\n${executionSql}`;

  const startTime = Date.now();
  console.log(`[START]: Executando carga no Lake [${writeMode.toUpperCase()}] -> ${targetUri}`);

  execFile(DUCKDB_BIN, ['-json', '-c', fullSql], { cwd: ROOT_DIR }, (err, stdout, stderr) => {
    if (err) {
      console.error(`[ERRO NA CARGA]:`, stderr || err.message);
      if (usingTempFile && !isS3 && fs.existsSync(tempLocalPath)) {
        try { fs.unlinkSync(tempLocalPath); } catch (_) {}
      }
      process.exit(1);
    }

    if (usingTempFile && !isS3) {
      try {
        fs.copyFileSync(tempLocalPath, fullLocalPath);
        fs.unlinkSync(tempLocalPath);
      } catch (copyErr) {
        console.error(`[ERRO AO ATUALIZAR ARQUIVO]:`, copyErr.message);
        process.exit(1);
      }
    }

    let rowCount = 0;
    try {
      const rows = JSON.parse(stdout || '[]');
      if (rows && rows[0]) rowCount = Number(rows[0].total_rows || 0);
    } catch (_) {}

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`[SUCESSO]: Carga concluída em ${elapsed}s!`);
    console.log(`[DESTINO]: ${targetUri}`);
    console.log(`[LINHAS GRAVADAS]: ${rowCount}`);
    process.exit(0);
  });
}

function getPreamble() {
  const s3 = getS3Config();
  if (!s3) return '';
  return `
LOAD httpfs;
SET s3_region='${s3.region}';
SET s3_access_key_id='${s3.accessKeyId}';
SET s3_secret_access_key='${s3.secretAccessKey}';
`;
}

run();

