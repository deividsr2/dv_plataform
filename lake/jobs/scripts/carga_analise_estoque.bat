@echo off
REM ==============================================================================
REM Executavel / Script Batch para Windows Task Scheduler (Agendador de Tarefas)
REM Job: Carga analise_estoque | Agendamento: Todos os dias às 06:00 (0 6 * * *)
REM ==============================================================================
title Executando Job DuckDB - Carga analise_estoque
cd /d "%~dp0\..\.."

echo [%DATE% %TIME%] [START] Executando Job: Carga analise_estoque...
node flow_runner.js --file "lake/jobs/scripts/analise_estoque.sql" --output "vendas/analise_estoque.parquet" --mode truncate --key "id"

if %ERRORLEVEL% EQU 0 (
    echo [%DATE% %TIME%] [SUCESSO] Job concluido com sucesso!
) else (
    echo [%DATE% %TIME%] [ERRO] Falha ao executar job.
)
