#!/usr/bin/env python3
"""
==============================================================================
FLOW RUNNER PYTHON (Universal & AWS Serverless Runner)
Compatível com:
  - Local CLI e Windows .exe (via PyInstaller)
  - Linux VPS (Cron / Systemd)
  - AWS Lambda (Serverless)
  - AWS Glue (Python Shell Job)
==============================================================================
"""

import sys
import os
import argparse
import time
import json
import re

ROOT_DIR = os.getcwd()

def get_s3_config():
    env_file = os.path.join(ROOT_DIR, '.env')
    if not os.path.exists(env_file):
        # Also check system environment variables (useful in AWS Lambda / ECS / Glue)
        key_id = os.environ.get('AWS_ACCESS_KEY_ID')
        secret = os.environ.get('AWS_SECRET_ACCESS_KEY')
        region = os.environ.get('AWS_REGION', 'us-east-1')
        bucket = os.environ.get('S3_BUCKET')
        if key_id and secret:
            return {'access_key_id': key_id, 'secret_access_key': secret, 'region': region, 'bucket': bucket}
        return None

    config = {}
    with open(env_file, 'r', encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                k, v = line.split('=', 1)
                config[k.strip()] = v.strip().strip("'\"")

    key_id = config.get('AWS_ACCESS_KEY_ID') or os.environ.get('AWS_ACCESS_KEY_ID')
    secret = config.get('AWS_SECRET_ACCESS_KEY') or os.environ.get('AWS_SECRET_ACCESS_KEY')
    region = config.get('AWS_REGION') or os.environ.get('AWS_REGION', 'us-east-1')
    bucket = config.get('S3_BUCKET') or os.environ.get('S3_BUCKET')

    if key_id and secret:
        return {'access_key_id': key_id, 'secret_access_key': secret, 'region': region, 'bucket': bucket}
    return None

def execute_flow(query_sql, output_target=None, write_mode='overwrite', merge_key='id', output_format='parquet'):
    import duckdb

    con = duckdb.connect(':memory:')
    s3 = get_s3_config()
    if s3:
        con.execute("INSTALL httpfs; LOAD httpfs;")
        con.execute(f"SET s3_region='{s3['region']}';")
        con.execute(f"SET s3_access_key_id='{s3['access_key_id']}';")
        con.execute(f"SET s3_secret_access_key='{s3['secret_access_key']}';")

    query_sql = query_sql.strip().rstrip(';')

    # If no output, return query preview
    if not output_target:
        print("[INFO]: Executando preview da consulta no DuckDB...")
        df = con.execute(query_sql).df()
        print(f"[OK]: {len(df)} linhas retornadas.")
        print(df.head(20))
        return {'rowCount': len(df), 'data': df.to_dict(orient='records')}

    # Output target configuration
    is_s3 = output_target.startswith('s3://')
    is_parquet = output_target.endswith('.parquet') or output_format == 'parquet'
    format_clause = "(FORMAT PARQUET, COMPRESSION ZSTD)" if is_parquet else "(HEADER, DELIMITER ';')"
    reader = "read_parquet" if is_parquet else "read_csv_auto"

    target_uri = output_target.replace('\\', '/')
    full_local_path = ""
    temp_local_path = ""
    temp_uri = ""

    if not is_s3:
        full_local_path = os.path.abspath(output_target)
        out_dir = os.path.dirname(full_local_path)
        os.makedirs(out_dir, exist_ok=True)
        temp_local_path = os.path.join(out_dir, f"_tmp_{int(time.time()*1000)}_{os.path.basename(full_local_path)}")
        target_uri = full_local_path.replace('\\', '/')
        temp_uri = temp_local_path.replace('\\', '/')
    else:
        temp_uri = re.sub(r'(\.[a-z0-9]+)$', f'_tmp_{int(time.time()*1000)}\\1', target_uri, flags=re.I)

    target_exists = os.path.exists(full_local_path) if not is_s3 else False
    using_temp = False

    clean_key = re.sub(r'[^a-zA-Z0-9_]', '', merge_key) or 'id'
    write_mode = write_mode.lower()

    start_time = time.time()
    print(f"[START]: Executando carga no Lake [{write_mode.upper()}] -> {target_uri}")

    if target_exists and write_mode in ['incremental', 'append']:
        using_temp = True
        con.execute(f"CREATE TEMP TABLE __incoming__ AS {query_sql};")
        con.execute(f"CREATE TEMP TABLE __combined__ AS SELECT * FROM {reader}('{target_uri}') UNION ALL SELECT * FROM __incoming__;")
        con.execute(f"COPY __combined__ TO '{temp_uri}' {format_clause};")
        res = con.execute(f"SELECT count(*) FROM {reader}('{temp_uri}')").fetchone()
    elif target_exists and write_mode in ['merge', 'update']:
        using_temp = True
        con.execute(f"CREATE TEMP TABLE __incoming__ AS {query_sql};")
        con.execute(f"""
            CREATE TEMP TABLE __combined__ AS 
            SELECT e.* FROM {reader}('{target_uri}') e 
            WHERE e."{clean_key}" NOT IN (SELECT "{clean_key}" FROM __incoming__) 
            UNION ALL 
            SELECT * FROM __incoming__;
        """)
        con.execute(f"COPY __combined__ TO '{temp_uri}' {format_clause};")
        res = con.execute(f"SELECT count(*) FROM {reader}('{temp_uri}')").fetchone()
    else:
        # Overwrite or truncate
        using_temp = False
        con.execute(f"COPY ({query_sql}) TO '{target_uri}' {format_clause};")
        res = con.execute(f"SELECT count(*) FROM {reader}('{target_uri}')").fetchone()

    row_count = res[0] if res else 0

    if using_temp and not is_s3:
        import shutil
        shutil.copyfile(temp_local_path, full_local_path)
        if os.path.exists(temp_local_path):
            os.remove(temp_local_path)

    elapsed = round(time.time() - start_time, 2)
    print(f"[SUCESSO]: Carga finalizada em {elapsed}s!")
    print(f"[DESTINO]: {target_uri}")
    print(f"[LINHAS GRAVADAS]: {row_count}")

    return {
        'success': True,
        'target': target_uri,
        'rowCount': row_count,
        'elapsedSeconds': elapsed,
        'writeMode': write_mode
    }

# AWS Lambda Handler entrypoint
def lambda_handler(event, context):
    """
    Handler para execução via AWS Lambda / EventBridge / Step Functions.
    Pode receber o SQL diretamente no evento ou executar um job pré-definido.
    """
    sql = event.get('sql')
    output = event.get('output')
    mode = event.get('mode', 'overwrite')
    key = event.get('key', 'id')
    format_type = event.get('format', 'parquet')

    if not sql:
        return {'statusCode': 400, 'body': json.dumps({'error': 'SQL ausente no evento.'})}

    try:
        result = execute_flow(sql, output, mode, key, format_type)
        return {'statusCode': 200, 'body': json.dumps(result)}
    except Exception as e:
        return {'statusCode': 500, 'body': json.dumps({'error': str(e)})}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Flow Runner CLI - Executor Universal de Fluxos DuckDB")
    parser.add_argument('--sql', type=str, help="Código SQL ou CTE a executar")
    parser.add_argument('--file', type=str, help="Caminho para arquivo .sql contendo a consulta")
    parser.add_argument('--output', type=str, help="Caminho do arquivo de saída (ex: lake/jobs/vendas.parquet ou s3://...)")
    parser.add_argument('--mode', type=str, default='overwrite', choices=['overwrite', 'incremental', 'truncate', 'merge'], help="Estratégia de gravação")
    parser.add_argument('--key', type=str, default='id', help="Chave primária para modo merge")
    parser.add_argument('--format', type=str, default='parquet', choices=['parquet', 'csv'], help="Formato de saída")

    args = parser.parse_args()

    sql_code = args.sql
    if not sql_code and args.file:
        if not os.path.exists(args.file):
            print(f"[ERRO]: Arquivo {args.file} não encontrado.")
            sys.exit(1)
        with open(args.file, 'r', encoding='utf-8') as f:
            sql_code = f.read()

    if not sql_code:
        print("[ERRO]: Informe --sql '...' ou --file caminho.sql")
        sys.exit(1)

    try:
        execute_flow(sql_code, args.output, args.mode, args.key, args.format)
    except Exception as err:
        print(f"[ERRO]: {err}")
        sys.exit(1)

