"""
lab_python_kernel.py — Persistent stateful Python Kernel for DV Lab Notebooks
Protocol: JSON lines over stdin -> JSON lines over stdout.
Provides pre-configured DuckDB (with S3 HTTPFS), Pandas, NumPy, boto3 and
helper functions: load_table(), query_sql(), save_parquet(), display().
"""

import ast
import io
import json
import os
import sys
import time
import traceback
from contextlib import redirect_stdout, redirect_stderr

# Ensure UTF-8 I/O on Windows
if hasattr(sys.stdin, 'reconfigure'):
    sys.stdin.reconfigure(encoding='utf-8')
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def load_env():
    env_file = os.path.join(BASE_DIR, '.env')
    env = {}
    if os.path.exists(env_file):
        with open(env_file, 'r', encoding='utf-8') as f:
            for line in f:
                t = line.strip()
                if not t or t.startswith('#') or '=' not in t:
                    continue
                k, v = t.split('=', 1)
                k = k.strip()
                v = v.strip().strip('\'"')
                env[k] = v
                if k not in os.environ:
                    os.environ[k] = v
    return env

ENV = load_env()

import duckdb
import pandas as pd
import numpy as np

try:
    import boto3
except Exception:
    boto3 = None

def create_duckdb_conn():
    con = duckdb.connect(database=':memory:')
    access_key = ENV.get('AWS_ACCESS_KEY_ID') or os.environ.get('AWS_ACCESS_KEY_ID')
    secret_key = ENV.get('AWS_SECRET_ACCESS_KEY') or os.environ.get('AWS_SECRET_ACCESS_KEY')
    region = ENV.get('AWS_REGION') or os.environ.get('AWS_REGION') or 'us-east-1'
    if access_key and secret_key:
        try:
            con.execute("LOAD httpfs;")
        except Exception:
            try:
                con.execute("INSTALL httpfs; LOAD httpfs;")
            except Exception:
                pass
        con.execute(f"SET s3_region='{region}';")
        con.execute(f"SET s3_access_key_id='{access_key}';")
        con.execute(f"SET s3_secret_access_key='{secret_key}';")
    return con

def df_to_table_payload(df, max_rows=1000):
    total_rows = int(len(df))
    truncated = total_rows > max_rows
    sliced = df.head(max_rows).copy()
    # Convert non-JSON-serializable values (timestamps, NaNs, numpy types)
    columns = [str(c) for c in sliced.columns.tolist()]
    rows = []
    for rec in sliced.to_dict(orient='records'):
        clean_rec = {}
        for k, v in rec.items():
            key = str(k)
            if v is None or (isinstance(v, float) and (np.isnan(v) or np.isinf(v))):
                clean_rec[key] = None
            elif pd.isna(v) if not isinstance(v, (list, dict, np.ndarray)) else False:
                clean_rec[key] = None
            elif isinstance(v, (np.integer,)):
                clean_rec[key] = int(v)
            elif isinstance(v, (np.floating,)):
                clean_rec[key] = float(v)
            elif isinstance(v, (np.bool_,)):
                clean_rec[key] = bool(v)
            elif isinstance(v, (pd.Timestamp,)):
                clean_rec[key] = v.isoformat()
            elif isinstance(v, (bytes, bytearray)):
                clean_rec[key] = v.decode('utf-8', errors='replace')
            elif isinstance(v, (list, dict, int, float, bool, str)):
                clean_rec[key] = v
            else:
                clean_rec[key] = str(v)
        rows.append(clean_rec)
    return {
        'columns': columns,
        'rows': rows,
        'rowCount': len(rows),
        'totalRows': total_rows,
        'truncated': truncated
    }

def build_namespace():
    con = create_duckdb_conn()
    s3_bucket = ENV.get('AWS_S3_BUCKET') or 'dsr-flowlake-lakehouse'
    captured = {'tables': [], 'reprs': []}

    lake_synced = {'done': False}

    def sync_lake_views(force=False):
        if lake_synced['done'] and not force:
            return
        lake_synced['done'] = True
        import re
        # Local files in data/ and lake/
        for root_folder in ('data', 'lake'):
            folder_path = os.path.join(BASE_DIR, root_folder)
            if not os.path.isdir(folder_path):
                continue
            for dirpath, _, filenames in os.walk(folder_path):
                for fn in filenames:
                    ext = os.path.splitext(fn)[1].lower()
                    if ext not in ('.parquet', '.csv'):
                        continue
                    full_p = os.path.join(dirpath, fn).replace('\\', '/')
                    rel_dir = os.path.relpath(dirpath, BASE_DIR).replace('\\', '/')
                    schema = re.sub(r'[^a-zA-Z0-9_]', '_', rel_dir).strip('_') or root_folder
                    tname = re.sub(r'[^a-zA-Z0-9_]', '_', os.path.splitext(fn)[0]).strip('_')
                    reader = f"read_parquet('{full_p}')" if ext == '.parquet' else f"read_csv_auto('{full_p}')"
                    try:
                        con.execute(f'CREATE SCHEMA IF NOT EXISTS "{schema}";')
                        con.execute(f'CREATE OR REPLACE VIEW "{schema}"."{tname}" AS SELECT * FROM {reader};')
                    except Exception:
                        pass
        # S3 files
        if s3_bucket:
            try:
                rows = con.execute(f"SELECT file FROM glob(['s3://{s3_bucket}/*/*', 's3://{s3_bucket}/*']);").fetchall()
                for (furl,) in rows:
                    ext = os.path.splitext(furl)[1].lower()
                    if ext not in ('.parquet', '.csv'):
                        continue
                    m = re.match(rf'^s3://{re.escape(s3_bucket)}/([^/]+)/(.+)$', furl)
                    schema_raw = m.group(1) if m else 's3_root'
                    fname = m.group(2) if m else os.path.basename(furl)
                    schema = re.sub(r'[^a-zA-Z0-9_]', '_', schema_raw).strip('_') or 's3_root'
                    tname = re.sub(r'[^a-zA-Z0-9_]', '_', os.path.splitext(os.path.basename(fname))[0]).strip('_')
                    reader = f"read_parquet('{furl}')" if ext == '.parquet' else f"read_csv_auto('{furl}')"
                    try:
                        con.execute(f'CREATE SCHEMA IF NOT EXISTS "{schema}";')
                        con.execute(f'CREATE OR REPLACE VIEW "{schema}"."{tname}" AS SELECT * FROM {reader};')
                    except Exception:
                        pass
            except Exception:
                pass

    def query_sql(sql):
        sync_lake_views()
        return con.execute(sql).df()

    def load_table(source_path):
        p = str(source_path).strip()
        if p.lower().endswith('.csv') or p.lower().endswith('.txt'):
            return con.execute(f"SELECT * FROM read_csv_auto('{p}')").df()
        if p.lower().endswith('.parquet') or p.startswith('s3://'):
            return con.execute(f"SELECT * FROM read_parquet('{p}')").df()
        sync_lake_views()
        return con.execute(f"SELECT * FROM {p}").df()

    def save_parquet(df, folder='outputs', table_name='resultado_lab', is_s3=True):
        if not isinstance(df, pd.DataFrame):
            raise ValueError('O primeiro argumento de save_parquet deve ser um pandas.DataFrame.')
        clean_folder = str(folder or '').strip().strip('/')
        clean_name = ''.join(ch if ch.isalnum() or ch == '_' else '_' for ch in str(table_name or 'resultado_lab')).strip('_')
        if is_s3:
            prefix = f"{clean_folder}/" if clean_folder else ""
            target = f"s3://{s3_bucket}/{prefix}{clean_name}.parquet"
        else:
            out_dir = os.path.join(BASE_DIR, clean_folder or 'lake')
            os.makedirs(out_dir, exist_ok=True)
            target = os.path.join(out_dir, f"{clean_name}.parquet").replace('\\', '/')
        con.register('__dv_save_df__', df)
        con.execute(f"COPY __dv_save_df__ TO '{target}' (FORMAT PARQUET, COMPRESSION ZSTD);")
        con.unregister('__dv_save_df__')
        print(f"✓ Parquet salvo em: {target} ({len(df)} linhas)")
        return target

    def display(obj):
        if isinstance(obj, pd.DataFrame):
            captured['tables'].append(df_to_table_payload(obj))
        elif isinstance(obj, pd.Series):
            captured['tables'].append(df_to_table_payload(obj.to_frame()))
        elif isinstance(obj, list) and len(obj) > 0 and isinstance(obj[0], dict):
            captured['tables'].append(df_to_table_payload(pd.DataFrame(obj)))
        else:
            captured['reprs'].append(repr(obj))

    ns = {
        '__name__': '__main__',
        'pd': pd,
        'np': np,
        'duckdb': duckdb,
        'con': con,
        'boto3': boto3,
        'S3_BUCKET': s3_bucket,
        'query_sql': query_sql,
        'load_table': load_table,
        'save_parquet': save_parquet,
        'display': display,
        '_dv_captured': captured
    }
    return ns

NAMESPACE = build_namespace()

def execute_code(code, max_rows=1000):
    global NAMESPACE
    t0 = time.time()
    NAMESPACE['_dv_captured']['tables'] = []
    NAMESPACE['_dv_captured']['reprs'] = []

    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    last_val = None
    has_last_val = False

    try:
        tree = ast.parse(code, mode='exec')
        last_expr = None
        if tree.body and isinstance(tree.body[-1], ast.Expr):
            last_expr = ast.Expression(body=tree.body.pop().value)
            ast.fix_missing_locations(last_expr)

        with redirect_stdout(stdout_buf), redirect_stderr(stderr_buf):
            if tree.body:
                exec(compile(tree, '<dv_lab_cell>', 'exec'), NAMESPACE, NAMESPACE)
            if last_expr is not None:
                last_val = eval(compile(last_expr, '<dv_lab_cell>', 'eval'), NAMESPACE, NAMESPACE)
                has_last_val = True

        table_payload = None
        repr_output = ''

        if NAMESPACE['_dv_captured']['tables']:
            table_payload = NAMESPACE['_dv_captured']['tables'][-1]
        elif has_last_val and last_val is not None:
            if isinstance(last_val, pd.DataFrame):
                table_payload = df_to_table_payload(last_val, max_rows=max_rows)
            elif isinstance(last_val, pd.Series):
                table_payload = df_to_table_payload(last_val.to_frame(), max_rows=max_rows)
            elif isinstance(last_val, list) and len(last_val) > 0 and isinstance(last_val[0], dict):
                table_payload = df_to_table_payload(pd.DataFrame(last_val), max_rows=max_rows)
            else:
                repr_output = repr(last_val)

        if NAMESPACE['_dv_captured']['reprs']:
            extra = '\n'.join(NAMESPACE['_dv_captured']['reprs'])
            repr_output = f"{extra}\n{repr_output}".strip()

        duration_ms = int((time.time() - t0) * 1000)
        res = {
            'success': True,
            'stdout': stdout_buf.getvalue(),
            'stderr': stderr_buf.getvalue(),
            'resultText': repr_output,
            'executionTimeMs': duration_ms
        }
        if table_payload:
            res.update(table_payload)
        else:
            res.update({'columns': [], 'rows': [], 'rowCount': 0, 'totalRows': 0, 'truncated': False})
        return res
    except Exception:
        duration_ms = int((time.time() - t0) * 1000)
        return {
            'success': False,
            'stdout': stdout_buf.getvalue(),
            'stderr': stderr_buf.getvalue(),
            'error': traceback.format_exc(),
            'executionTimeMs': duration_ms
        }

def main():
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
            cmd = req.get('cmd', 'exec')
            req_id = req.get('id')
            if cmd == 'reset':
                global NAMESPACE
                NAMESPACE = build_namespace()
                out = {'id': req_id, 'success': True, 'message': 'Kernel Python reiniciado.'}
            else:
                code = req.get('code', '')
                max_rows = int(req.get('limit') or 1000)
                out = execute_code(code, max_rows=max_rows)
                out['id'] = req_id
        except Exception as e:
            out = {'id': None, 'success': False, 'error': str(e)}
        sys.stdout.write(json.dumps(out, ensure_ascii=False) + '\n')
        sys.stdout.flush()

if __name__ == '__main__':
    main()
