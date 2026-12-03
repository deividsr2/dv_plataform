#!/usr/bin/env bash
# ==============================================================================
# Script Linux / VPS para agendamento via Cron (crontab -e)
# Job: Carga analise_estoque | Agendamento: Todos os dias às 06:00 (0 6 * * *)
# ==============================================================================
set -e
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )/../.." >/dev/null 2>&1 && pwd )"
cd "$DIR"

echo "[$(date -u +'%Y-%m-%d %H:%M:%SZ')] [START] Executando Job: Carga analise_estoque..."

node flow_runner.js \
  --file "lake/jobs/scripts/analise_estoque.sql" \
  --output "vendas/analise_estoque.parquet" \
  --mode truncate \
  --key "id"

echo "[$(date -u +'%Y-%m-%d %H:%M:%SZ')] [SUCESSO] Job concluido com sucesso!"
