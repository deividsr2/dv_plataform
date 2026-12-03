@echo off
REM ==============================================================================
REM Executável / Script Batch para Windows Task Scheduler (Agendador de Tarefas)
REM ==============================================================================
title Executando Job DuckDB Lakehouse

cd /d "%~dp0\..\.."

echo [INFO] Iniciando execucao do Job...
node flow_runner.js --file "lake/jobs/scripts/%~n0.sql" --output "lake/jobs/%~n0.parquet" --mode overwrite

if %ERRORLEVEL% EQU 0 (
    echo [SUCESSO] Job concluido com sucesso!
) else (
    echo [ERRO] Ocorreu uma falha na execucao do job.
)
pause

