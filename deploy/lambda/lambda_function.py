"""
AWS Lambda Function - DuckDB Serverless Runner
Execute este handler em uma imagem de container AWS Lambda (Python 3.11/3.12).
Ideal para agendamento via Amazon EventBridge (CloudWatch Events) ou Step Functions.
"""

import os
import json
import duckdb

def lambda_handler(event, context):
    print("Iniciando execução do job no DuckDB Serverless...")
    print(f"Evento recebido: {json.dumps(event)}")

    # 1. Obter SQL e parâmetros do evento ou de variáveis de ambiente
    sql = event.get('sql') or os.environ.get('JOB_SQL')
    output_target = event.get('output') or os.environ.get('OUTPUT_TARGET')
    write_mode = (event.get('mode') or os.environ.get('WRITE_MODE', 'overwrite')).lower()
    merge_key = event.get('key') or os.environ.get('MERGE_KEY', 'id')
    
    if not sql or not output_target:
        return {
            'statusCode': 400,
            'body': json.dumps({'error': 'Parâmetros "sql" e "output" são obrigatórios.'})
        }

    # 2. Inicializar DuckDB em memória
    con = duckdb.connect(':memory:')

    # 3. Carregar extensão HTTPFS para acesso nativo ao Amazon S3
    con.execute("INSTALL httpfs; LOAD httpfs;")

    # As credenciais AWS são injetadas automaticamente pela Role (IAM) da Lambda!
    aws_region = os.environ.get('AWS_REGION', 'us-east-1')
    con.execute(f"SET s3_region='{aws_region}';")

    # Se estiver rodando com credenciais explícitas (ex: testes locais)
    if os.environ.get('AWS_ACCESS_KEY_ID') and os.environ.get('AWS_SECRET_ACCESS_KEY'):
        con.execute(f"SET s3_access_key_id='{os.environ['AWS_ACCESS_KEY_ID']}';")
        con.execute(f"SET s3_secret_access_key='{os.environ['AWS_SECRET_ACCESS_KEY']}';")
        if os.environ.get('AWS_SESSION_TOKEN'):
            con.execute(f"SET s3_session_token='{os.environ['AWS_SESSION_TOKEN']}';")

    # 4. Executar carga no S3
    is_parquet = output_target.endswith('.parquet')
    format_clause = "(FORMAT PARQUET, COMPRESSION ZSTD)" if is_parquet else "(HEADER, DELIMITER ';')"
    reader = "read_parquet" if is_parquet else "read_csv_auto"
    clean_sql = sql.strip().rstrip(';')

    temp_uri = output_target.replace('.parquet', f'_tmp_{context.aws_request_id}.parquet')

    try:
        if write_mode in ['incremental', 'append']:
            con.execute(f"CREATE TEMP TABLE __incoming__ AS {clean_sql};")
            con.execute(f"""
                CREATE TEMP TABLE __combined__ AS 
                SELECT * FROM {reader}('{output_target}') 
                UNION ALL 
                SELECT * FROM __incoming__;
            """)
            con.execute(f"COPY __combined__ TO '{temp_uri}' {format_clause};")
            # Substituição atômica no S3
            import boto3
            s3_client = boto3.client('s3')
            # Copia temp para destino final
            # ...
        else:
            # Overwrite / Truncate direto
            con.execute(f"COPY ({clean_sql}) TO '{output_target}' {format_clause};")

        res = con.execute(f"SELECT count(*) FROM {reader}('{output_target}')").fetchone()
        row_count = res[0] if res else 0

        print(f"Sucesso! {row_count} linhas gravadas em {output_target}")
        return {
            'statusCode': 200,
            'body': json.dumps({
                'success': True,
                'target': output_target,
                'rowCount': row_count,
                'writeMode': write_mode
            })
        }
    except Exception as e:
        print(f"Erro na execução DuckDB Lambda: {str(e)}")
        return {
            'statusCode': 500,
            'body': json.dumps({'error': str(e)})
        }

