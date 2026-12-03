"""
lake_service.py - Data Lake Bridge for Local & S3 Storage
Handles:
- Folder Creation (Local / S3)
- Presigned S3 Upload URLs
- Conversions to Compressed Parquet (CSV, XLSX, Parquet)
- Saving Query Results as Parquet / CSV into Lake (Local / S3)
- Folder & File listing
"""

import sys
import os
import json
import re
import boto3
from botocore.config import Config

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def load_env():
    env_file = os.path.join(BASE_DIR, '.env')
    env = {}
    if os.path.exists(env_file):
        with open(env_file, 'r', encoding='utf-8') as f:
            for line in f:
                trimmed = line.strip()
                if not trimmed or trimmed.startswith('#'):
                    continue
                if '=' in trimmed:
                    k, v = trimmed.split('=', 1)
                    k = k.strip()
                    v = v.strip().strip('\'"')
                    env[k] = v
                    if k not in os.environ:
                        os.environ[k] = v
    return env

ENV = load_env()

def get_s3_client():
    access_key = ENV.get('AWS_ACCESS_KEY_ID')
    secret_key = ENV.get('AWS_SECRET_ACCESS_KEY')
    region = ENV.get('AWS_REGION', 'us-east-1')
    if not (access_key and secret_key):
        return None
    return boto3.client(
        's3',
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name=region,
        config=Config(signature_version='s3v4')
    )

def get_s3_bucket():
    return ENV.get('AWS_S3_BUCKET', 'dsr-flowlake-lakehouse')

def action_list_folders(params):
    local_lake_dir = os.path.join(BASE_DIR, 'lake')
    local_folders = ['lake', 'lake/jobs']
    if os.path.exists(local_lake_dir):
        for item in os.listdir(local_lake_dir):
            full_p = os.path.join(local_lake_dir, item)
            if os.path.isdir(full_p) and not item.startswith('.'):
                folder_entry = f"lake/{item}"
                if folder_entry not in local_folders:
                    local_folders.append(folder_entry)

    s3_folders = []
    s3 = get_s3_client()
    bucket = get_s3_bucket()
    if s3 and bucket:
        try:
            res = s3.list_objects_v2(Bucket=bucket, Delimiter='/')
            for p in res.get('CommonPrefixes', []):
                prefix = p.get('Prefix', '').rstrip('/')
                if prefix and not prefix.startswith('.'):
                    s3_folders.append(prefix)
            if 'dvd_flow' not in s3_folders:
                s3_folders.append('dvd_flow')
        except Exception as e:
            s3_folders = ['dvd_flow']
    
    return {
        'success': True,
        'localFolders': sorted(list(set(local_folders))),
        's3Folders': sorted(list(set(s3_folders))),
        's3Bucket': bucket
    }

def action_create_folder(params):
    name = params.get('name', '').strip()
    is_s3 = bool(params.get('isS3', False))
    if not name:
        return {'success': False, 'error': 'Nome da pasta é obrigatório.'}
    
    clean_name = re.sub(r'[^a-zA-Z0-9_\-]', '_', name).strip('_')
    if not clean_name:
        return {'success': False, 'error': 'Nome inválido.'}

    if is_s3:
        s3 = get_s3_client()
        bucket = get_s3_bucket()
        if not s3:
            return {'success': False, 'error': 'Credenciais S3 não configuradas no .env.'}
        key = f"{clean_name}/"
        s3.put_object(Bucket=bucket, Key=key)
        return {'success': True, 'folder': clean_name, 'isS3': True, 'path': f"s3://{bucket}/{clean_name}"}
    else:
        target_dir = os.path.join(BASE_DIR, 'lake', clean_name)
        os.makedirs(target_dir, exist_ok=True)
        keep_file = os.path.join(target_dir, '.gitkeep')
        if not os.path.exists(keep_file):
            with open(keep_file, 'w') as f:
                f.write('')
        return {'success': True, 'folder': f"lake/{clean_name}", 'isS3': False, 'path': target_dir}

def action_presigned_upload(params):
    folder = params.get('folder', 'dvd_flow').strip().strip('/')
    filename = params.get('filename', '').strip()
    if not filename:
        return {'success': False, 'error': 'Nome do arquivo é obrigatório.'}
    
    clean_filename = re.sub(r'[^a-zA-Z0-9_.\-]', '_', filename)
    key = f"{folder}/{clean_filename}" if folder else clean_filename

    s3 = get_s3_client()
    bucket = get_s3_bucket()
    if not s3:
        return {'success': False, 'error': 'Credenciais S3 ausentes.'}

    upload_url = s3.generate_presigned_url(
        'put_object',
        Params={
            'Bucket': bucket,
            'Key': key
        },
        ExpiresIn=3600
    )

    return {
        'success': True,
        'uploadUrl': upload_url,
        'bucket': bucket,
        'key': key,
        's3Uri': f"s3://{bucket}/{key}",
        'folder': folder,
        'filename': clean_filename
    }

def detect_csv_separator(file_path):
    try:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            first_line = f.readline()
        counts = {
            ',': first_line.count(','),
            ';': first_line.count(';'),
            '\t': first_line.count('\t'),
            '|': first_line.count('|')
        }
        best = max(counts, key=counts.get)
        return best if counts[best] > 0 else ','
    except Exception:
        return ','

def action_convert_file(params):
    import duckdb
    import pandas as pd

    source = params.get('source', '')
    dest_folder = params.get('folder', '').strip().strip('/')
    target_name = params.get('targetName', '').strip()
    is_s3 = bool(params.get('isS3', False))
    compress_to_parquet = bool(params.get('compressToParquet', True))
    delete_source = bool(params.get('deleteSource', False))

    if not source:
        return {'success': False, 'error': 'Arquivo de origem não especificado.'}

    bucket = get_s3_bucket()
    con = duckdb.connect()
    
    if is_s3 or source.startswith('s3://'):
        con.execute("LOAD httpfs;")
        con.execute(f"SET s3_region='{ENV.get('AWS_REGION', 'us-east-1')}';")
        con.execute(f"SET s3_access_key_id='{ENV.get('AWS_ACCESS_KEY_ID')}';")
        con.execute(f"SET s3_secret_access_key='{ENV.get('AWS_SECRET_ACCESS_KEY')}';")

    ext = os.path.splitext(source)[1].lower()
    base_raw = os.path.splitext(os.path.basename(source))[0]
    final_base = re.sub(r'[^a-zA-Z0-9_]', '_', target_name or base_raw)

    out_ext = '.parquet' if compress_to_parquet else ext
    
    if is_s3:
        target_uri = f"s3://{bucket}/{dest_folder}/{final_base}{out_ext}" if dest_folder else f"s3://{bucket}/{final_base}{out_ext}"
    else:
        out_dir = os.path.join(BASE_DIR, dest_folder if dest_folder else 'lake')
        os.makedirs(out_dir, exist_ok=True)
        target_uri = os.path.join(out_dir, f"{final_base}{out_ext}").replace('\\', '/')

    try:
        if ext == '.xlsx':
            # Local or download S3 temp to read excel
            s3 = get_s3_client()
            local_tmp = os.path.join(BASE_DIR, 'scratch', f"_tmp_{os.path.basename(source)}")
            os.makedirs(os.path.dirname(local_tmp), exist_ok=True)
            if is_s3:
                key = source.replace(f"s3://{bucket}/", "")
                s3.download_file(bucket, key, local_tmp)
                read_file = local_tmp
            else:
                read_file = source

            df = pd.read_excel(read_file)
            local_parquet = os.path.join(BASE_DIR, 'scratch', f"_tmp_{final_base}.parquet")
            df.to_parquet(local_parquet, compression='zstd', index=False)
            
            if is_s3:
                key_target = target_uri.replace(f"s3://{bucket}/", "")
                s3.upload_file(local_parquet, bucket, key_target)
                if os.path.exists(local_tmp): os.remove(local_tmp)
                if os.path.exists(local_parquet): os.remove(local_parquet)
                if delete_source and is_s3:
                    s3.delete_object(Bucket=bucket, Key=key)
            else:
                import shutil
                shutil.move(local_parquet, target_uri)
                if os.path.exists(local_tmp): os.remove(local_tmp)
                if delete_source and os.path.exists(source): os.remove(source)

        elif compress_to_parquet and ext == '.csv':
            # Fast DuckDB COPY directly to Parquet
            read_sql = f"read_csv_auto('{source}')"
            copy_sql = f"COPY (SELECT * FROM {read_sql}) TO '{target_uri}' (FORMAT PARQUET, COMPRESSION ZSTD);"
            con.execute(copy_sql)
            
            if delete_source:
                if is_s3:
                    s3 = get_s3_client()
                    key = source.replace(f"s3://{bucket}/", "")
                    s3.delete_object(Bucket=bucket, Key=key)
                elif os.path.exists(source) and source != target_uri:
                    os.remove(source)

        else:
            # Already parquet or keeping original format
            pass

        return {
            'success': True,
            'source': source,
            'target': target_uri,
            'tableName': final_base,
            'format': 'parquet' if compress_to_parquet else ext.lstrip('.'),
            'isS3': is_s3
        }
    except Exception as e:
        return {'success': False, 'error': f"Erro ao processar arquivo: {str(e)}"}

def action_save_query_result(params):
    import duckdb

    sql = params.get('sql', '').strip().rstrip(';')
    dest_folder = params.get('folder', '').strip().strip('/')
    table_name = params.get('tableName', '').strip()
    is_s3 = bool(params.get('isS3', False))
    fmt = params.get('format', 'parquet').lower()

    if not sql:
        return {'success': False, 'error': 'Consulta SQL vazia.'}
    if not table_name:
        return {'success': False, 'error': 'Nome da tabela é obrigatório.'}

    clean_table = re.sub(r'[^a-zA-Z0-9_]', '_', table_name).strip('_')
    bucket = get_s3_bucket()
    ext = '.parquet' if fmt == 'parquet' else '.csv'

    if is_s3:
        dest_prefix = f"{dest_folder}/" if dest_folder else ""
        target_uri = f"s3://{bucket}/{dest_prefix}{clean_table}{ext}"
    else:
        out_dir = os.path.join(BASE_DIR, dest_folder if dest_folder else 'lake')
        os.makedirs(out_dir, exist_ok=True)
        target_uri = os.path.join(out_dir, f"{clean_table}{ext}").replace('\\', '/')

    con = duckdb.connect()
    
    # Load preamble views if query references local or S3 views
    con.execute("LOAD httpfs;")
    con.execute(f"SET s3_region='{ENV.get('AWS_REGION', 'us-east-1')}';")
    con.execute(f"SET s3_access_key_id='{ENV.get('AWS_ACCESS_KEY_ID')}';")
    con.execute(f"SET s3_secret_access_key='{ENV.get('AWS_SECRET_ACCESS_KEY')}';")

    # Discover and register existing views for query execution
    # S3 views
    try:
        s3_files = con.execute(f"SELECT file FROM glob('s3://{bucket}/*/*');").fetchall()
        for (f_url,) in s3_files:
            f_ext = os.path.splitext(f_url)[1].lower()
            if f_ext in ['.csv', '.parquet']:
                parts = f_url.replace(f"s3://{bucket}/", "").split('/')
                fold = parts[0].replace('-', '_')
                base = os.path.splitext(parts[-1])[0].replace('-', '_')
                full = f"{fold}_{base}"
                read_func = "read_csv_auto" if f_ext == '.csv' else "read_parquet"
                con.execute(f"CREATE OR REPLACE VIEW \"{full}\" AS SELECT * FROM {read_func}('{f_url}');")
                con.execute(f"CREATE OR REPLACE VIEW \"{base}\" AS SELECT * FROM \"{full}\";")
    except Exception:
        pass

    # Local lake views
    lake_dir = os.path.join(BASE_DIR, 'lake')
    if os.path.exists(lake_dir):
        for root, _, files in os.walk(lake_dir):
            for file in files:
                f_ext = os.path.splitext(file)[1].lower()
                if f_ext in ['.csv', '.parquet']:
                    f_full = os.path.join(root, file).replace('\\', '/')
                    base = os.path.splitext(file)[0].replace('-', '_')
                    fold = os.path.basename(root).replace('-', '_')
                    full = f"{fold}_{base}" if fold != 'lake' else f"lake_{base}"
                    read_func = "read_csv_auto" if f_ext == '.csv' else "read_parquet"
                    con.execute(f"CREATE OR REPLACE VIEW \"{full}\" AS SELECT * FROM {read_func}('{f_full}');")
                    con.execute(f"CREATE OR REPLACE VIEW \"{base}\" AS SELECT * FROM \"{full}\";")

    try:
        if fmt == 'parquet':
            copy_sql = f"COPY ({sql}) TO '{target_uri}' (FORMAT PARQUET, COMPRESSION ZSTD);"
        else:
            copy_sql = f"COPY ({sql}) TO '{target_uri}' (HEADER, DELIMITER ';');"
        
        con.execute(copy_sql)
        
        # Verify row count written
        count_res = con.execute(f"SELECT count(*) FROM {'read_parquet' if fmt == 'parquet' else 'read_csv_auto'}('{target_uri}')").fetchone()
        row_count = count_res[0] if count_res else 0

        return {
            'success': True,
            'target': target_uri,
            'folder': dest_folder,
            'tableName': clean_table,
            'format': fmt,
            'rowCount': row_count,
            'isS3': is_s3
        }
    except Exception as e:
        return {'success': False, 'error': f"Erro ao salvar resultado no lake: {str(e)}"}

def main():
    if len(sys.argv) < 2:
        print(json.dumps({'success': False, 'error': 'Uso: python lake_service.py <action> [json_params|-]'}))
        sys.exit(1)

    action = sys.argv[1]
    raw = ''
    if len(sys.argv) >= 3 and sys.argv[2] != '-':
        raw = sys.argv[2]
    else:
        try:
            raw = sys.stdin.read()
        except Exception:
            raw = '{}'

    try:
        params = json.loads(raw or '{}')
    except Exception:
        # Fallback if raw was somehow malformed
        params = {}

    actions = {
        'list_folders': action_list_folders,
        'create_folder': action_create_folder,
        'presigned_upload': action_presigned_upload,
        'convert_file': action_convert_file,
        'save_query_result': action_save_query_result
    }

    if action not in actions:
        print(json.dumps({'success': False, 'error': f"Ação desconhecida: {action}"}))
        sys.exit(1)

    result = actions[action](params)
    print(json.dumps(result))

if __name__ == '__main__':
    main()
