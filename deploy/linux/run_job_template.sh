#!/usr/bin/env bash
# ==============================================================================
# Script Linux / VPS para agendamento via Cron (crontab -e)
# Exemplo crontab: 0 6 * * * /app/deploy/linux/run_job_template.sh >> /var/log/jobs.log 2>&1
# ==============================================================================

set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )/../.." >/dev/null 2>&1 && pwd )"
cd "$DIR"

JOB_NAME="${1:-job_vendas}"
echo "[$(date -u +'%Y-%m-%d %H:%M:%SZ')] [INFO] Iniciando Job: $JOB_NAME"

node flow_runner.js \
  --file "lake/jobs/scripts/${JOB_NAME}.sql" \
  --output "lake/jobs/${JOB_NAME}.parquet" \
  --mode overwrite

echo "[$(date -u +'%Y-%m-%d %H:%M:%SZ')] [SUCESSO] Job concluído com sucesso!"

