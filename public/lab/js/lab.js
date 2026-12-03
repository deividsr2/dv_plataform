// DV Lab — Interactive SQL & Python Notebook (Monaco Editor + DuckDB + Pandas S3 Lakehouse)

const labState = {
  notebooks: [],
  activeNotebookId: null,
  activeNotebook: null,
  focusedCellId: null,
  dirty: false,
  monacoReady: false,
  editors: new Map(),      // cellId -> monaco editor instance
  cellResults: new Map(),  // cellId -> execution result
  cellCharts: new Map(),   // cellId -> Chart.js instance
  buckets: [],
  currentBucket: '',
  currentPrefix: '',
  selectedSource: null,    // { name, path, columns }
  knownColumns: new Map(), // colName -> { name, type, table }
  knownTables: new Map(),  // key -> { label, schema, table, sqlExpr, path, detail }
  runningCells: new Map(), // cellId -> { controller, queryId, isPy }
  runningAll: false,
  savingCellId: null
};

function showLabToast(msg) {
  const el = document.getElementById('labToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showLabToast._t);
  showLabToast._t = setTimeout(() => el.classList.remove('show'), 2800);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSimpleMarkdown(md) {
  const lines = String(md || '').split(/\r?\n/);
  return lines.map(line => {
    let h = escapeHtml(line);
    h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
    h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    if (h.startsWith('### ')) return `<h3>${h.slice(4)}</h3>`;
    if (h.startsWith('## ')) return `<h2>${h.slice(3)}</h2>`;
    if (h.startsWith('# ')) return `<h1>${h.slice(2)}</h1>`;
    return `<p style="margin-bottom:4px;">${h || '&nbsp;'}</p>`;
  }).join('');
}

function markDirty(isDirty = true) {
  labState.dirty = isDirty;
  const badge = document.getElementById('labSaveBadge');
  if (!badge) return;
  if (isDirty) {
    badge.className = 'lab-save-badge dirty';
    badge.textContent = '● Alterações não salvas';
  } else {
    badge.className = 'lab-save-badge saved';
    badge.textContent = '✓ Salvo';
  }
}

function switchLabSidebarTab(tab) {
  document.querySelectorAll('.lab-side-tab').forEach(b => b.classList.toggle('active', b.dataset.side === tab));
  document.getElementById('paneLabNotebooks').classList.toggle('active', tab === 'notebooks');
  document.getElementById('paneLabLake').classList.toggle('active', tab === 'lake');
}

function sanitizeIdentifier(str) {
  return String(str || '').replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+|_+$/g, '');
}

function toSchemaTableName(sourcePath, displayName = '') {
  const p = String(sourcePath || '').trim().replace(/\\/g, '/');
  if (!p) return sanitizeIdentifier(displayName) || 'tabela';

  // S3 path: s3://bucket/folder/file.parquet -> folder.file
  const s3Match = p.match(/^s3:\/\/[^/]+\/(.+)$/i);
  if (s3Match) {
    const rel = s3Match[1];
    const parts = rel.split('/').filter(Boolean);
    const file = parts.pop() || displayName;
    const base = sanitizeIdentifier(file.replace(/\.(parquet|csv|txt)$/i, ''));
    const schema = sanitizeIdentifier(parts[0] || 's3_root') || 's3_root';
    return `${schema}.${base}`;
  }

  // Local path: data/file.parquet or lake/file.csv -> data.file / lake.file
  const parts = p.split('/').filter(Boolean);
  const file = parts.pop() || displayName;
  const base = sanitizeIdentifier(file.replace(/\.(parquet|csv|txt)$/i, ''));
  const schema = sanitizeIdentifier(parts.join('_') || 'local') || 'local';
  return `${schema}.${base}`;
}

function buildTableSqlReader(sourcePath) {
  return toSchemaTableName(sourcePath);
}

// =========================================================================
// MONACO LOADER + RICH SQL & PYTHON AUTOCOMPLETE
// =========================================================================
function initMonacoLoader() {
  return new Promise(resolve => {
    if (typeof window.require !== 'function') {
      return resolve(false);
    }
    try {
      window.require.config({
        paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs' }
      });
      window.require(['vs/editor/editor.main'], () => {
        monaco.editor.defineTheme('dv-lab-dark', {
          base: 'vs-dark',
          inherit: true,
          rules: [
            { token: 'keyword', foreground: '38bdf8', fontStyle: 'bold' },
            { token: 'string', foreground: '6ee7b7' },
            { token: 'string.sql', foreground: '6ee7b7' },
            { token: 'number', foreground: 'fbbf24' },
            { token: 'comment', foreground: '64748b', fontStyle: 'italic' }
          ],
          colors: {
            'editor.background': '#0b1120',
            'editor.lineHighlightBackground': '#111b33',
            'editorLineNumber.foreground': '#475569',
            'editorCursor.foreground': '#38bdf8'
          }
        });

        // 1) Rich SQL Autocomplete (Schema.Table dot-trigger + Keywords + Snippets + Columns)
        monaco.languages.registerCompletionItemProvider('sql', {
          triggerCharacters: ['.', ' ', '"', "'"],
          provideCompletionItems: (model, position) => {
            const word = model.getWordUntilPosition(position);
            const range = {
              startLineNumber: position.lineNumber,
              endLineNumber: position.lineNumber,
              startColumn: word.startColumn,
              endColumn: word.endColumn
            };

            const lineUntilCursor = model.getValueInRange({
              startLineNumber: position.lineNumber,
              startColumn: 1,
              endLineNumber: position.lineNumber,
              endColumn: position.column
            });

            // Dot-completion: typing "vendas." suggests tables inside schema "vendas"
            const schemaDotMatch = lineUntilCursor.match(/([a-zA-Z0-9_]+)\.\w*$/);
            if (schemaDotMatch) {
              const typedSchema = schemaDotMatch[1].toLowerCase();
              const matchingTables = [];
              labState.knownTables.forEach(t => {
                if ((t.schema || '').toLowerCase() === typedSchema) {
                  matchingTables.push({
                    label: t.table,
                    kind: monaco.languages.CompletionItemKind.Struct,
                    insertText: t.table,
                    detail: `Tabela em ${t.schema} (${t.detail || 'Lake'})`,
                    range
                  });
                }
              });
              if (matchingTables.length > 0) {
                return { suggestions: matchingTables };
              }
            }

            const suggestions = [];

            // Schemas (bancos) + full banco.tabela entries at top priority
            const seenSchemas = new Set();
            labState.knownTables.forEach(t => {
              if (t.schema && !seenSchemas.has(t.schema)) {
                seenSchemas.add(t.schema);
                suggestions.push({
                  label: t.schema,
                  kind: monaco.languages.CompletionItemKind.Module,
                  insertText: `${t.schema}.`,
                  detail: 'Banco / Schema do Data Lake',
                  sortText: '0_' + t.schema,
                  range
                });
              }
              suggestions.push({
                label: t.sqlExpr,
                kind: monaco.languages.CompletionItemKind.Struct,
                insertText: t.sqlExpr,
                detail: t.detail || 'Tabela Data Lake',
                sortText: '1_' + t.sqlExpr,
                range
              });
            });

            const sqlSnippets = [
              { label: 'SELECT * FROM', insertText: 'SELECT *\nFROM ${1:banco.tabela}\nLIMIT ${2:50};', detail: 'Snippet SQL' },
              { label: 'WITH cte', insertText: 'WITH ${1:base} AS (\n  SELECT *\n  FROM ${2:banco.tabela}\n)\nSELECT *\nFROM ${1:base}\nLIMIT 50;', detail: 'Snippet CTE' },
              { label: 'GROUP BY agg', insertText: 'SELECT ${1:dimensao}, SUM(${2:metrica}) AS total\nFROM ${3:banco.tabela}\nGROUP BY ${1:dimensao}\nORDER BY total DESC;', detail: 'Agregação SQL' }
            ];
            sqlSnippets.forEach(s => suggestions.push({
              label: s.label,
              kind: monaco.languages.CompletionItemKind.Snippet,
              insertText: s.insertText,
              insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              detail: s.detail,
              sortText: '2_' + s.label,
              range
            }));

            const keywords = [
              'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET',
              'WITH', 'AS', 'JOIN', 'LEFT JOIN', 'INNER JOIN', 'RIGHT JOIN', 'FULL OUTER JOIN',
              'ON', 'AND', 'OR', 'NOT', 'IN', 'BETWEEN', 'LIKE', 'ILIKE', 'IS NULL', 'IS NOT NULL',
              'UNION', 'UNION ALL', 'DISTINCT', 'CASE WHEN', 'THEN', 'ELSE', 'END',
              'SUM', 'AVG', 'COUNT', 'MIN', 'MAX', 'ROUND', 'COALESCE', 'CAST', 'TRY_CAST',
              'DATE_TRUNC', 'DATE_DIFF', 'STRFTIME', 'ROW_NUMBER() OVER ()', 'RANK() OVER ()',
              'DESCRIBE', 'SUMMARIZE', 'SHOW TABLES', 'EXPLAIN', 'COPY'
            ];
            keywords.forEach(k => suggestions.push({
              label: k,
              kind: monaco.languages.CompletionItemKind.Keyword,
              insertText: k,
              detail: 'DuckDB SQL',
              sortText: '3_' + k,
              range
            }));

            // Lake columns
            labState.knownColumns.forEach(c => {
              suggestions.push({
                label: c.name,
                kind: monaco.languages.CompletionItemKind.Field,
                insertText: c.name,
                detail: `${c.type || 'COL'} · ${c.table || 'Lake'}`,
                range
              });
            });

            return { suggestions };
          }
        });

        // 2) Rich Python Autocomplete (DV Lab Helpers + Pandas/DuckDB/NumPy + Lake Tables/Cols)
        monaco.languages.registerCompletionItemProvider('python', {
          triggerCharacters: ['.', '(', '"', "'"],
          provideCompletionItems: (model, position) => {
            const word = model.getWordUntilPosition(position);
            const range = {
              startLineNumber: position.lineNumber,
              endLineNumber: position.lineNumber,
              startColumn: word.startColumn,
              endColumn: word.endColumn
            };

            const suggestions = [];

            const pyHelpers = [
              { label: 'load_table', insertText: 'load_table("${1:s3://dsr-flowlake-lakehouse/}")', detail: 'DV Lab: Carrega Parquet/CSV do S3 em DataFrame', snippet: true },
              { label: 'query_sql', insertText: 'query_sql("""\nSELECT *\nFROM ${1:tabela}\nLIMIT 50\n""")', detail: 'DV Lab: Executa SQL DuckDB e retorna DataFrame', snippet: true },
              { label: 'save_parquet', insertText: 'save_parquet(${1:df}, folder="${2:outputs}", table_name="${3:minha_tabela}", is_s3=True)', detail: 'DV Lab: Salva DataFrame como Parquet ZSTD no Lake', snippet: true },
              { label: 'display', insertText: 'display(${1:df})', detail: 'DV Lab: Exibe DataFrame em Tabela + Gráfico', snippet: true },
              { label: 'S3_BUCKET', insertText: 'S3_BUCKET', detail: 'Nome do bucket S3 configurado', snippet: false },
              { label: 'con.execute', insertText: 'con.execute("${1:SELECT 1}").df()', detail: 'Conexão DuckDB S3 ativa', snippet: true }
            ];
            pyHelpers.forEach(h => suggestions.push({
              label: h.label,
              kind: monaco.languages.CompletionItemKind.Function,
              insertText: h.insertText,
              insertTextRules: h.snippet ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet : undefined,
              detail: h.detail,
              range
            }));

            const pyDataMethods = [
              { label: 'pd.DataFrame', insertText: 'pd.DataFrame(${1})', detail: 'Pandas' },
              { label: 'pd.concat', insertText: 'pd.concat([${1:df1}, ${2:df2}])', detail: 'Pandas' },
              { label: 'pd.merge', insertText: 'pd.merge(${1:df1}, ${2:df2}, on="${3:id}", how="left")', detail: 'Pandas' },
              { label: 'pd.to_datetime', insertText: 'pd.to_datetime(${1:df["data"]})', detail: 'Pandas' },
              { label: 'head', insertText: 'head(${1:20})', detail: 'DataFrame.head()' },
              { label: 'tail', insertText: 'tail(${1:20})', detail: 'DataFrame.tail()' },
              { label: 'info', insertText: 'info()', detail: 'DataFrame.info()' },
              { label: 'describe', insertText: 'describe()', detail: 'DataFrame.describe()' },
              { label: 'groupby', insertText: 'groupby("${1:coluna}", as_index=False)["${2:valor}"].sum()', detail: 'DataFrame.groupby()' },
              { label: 'sort_values', insertText: 'sort_values("${1:coluna}", ascending=False)', detail: 'DataFrame.sort_values()' },
              { label: 'value_counts', insertText: 'value_counts()', detail: 'Series.value_counts()' },
              { label: 'fillna', insertText: 'fillna(${1:0})', detail: 'DataFrame.fillna()' },
              { label: 'dropna', insertText: 'dropna()', detail: 'DataFrame.dropna()' },
              { label: 'reset_index', insertText: 'reset_index(drop=True)', detail: 'DataFrame.reset_index()' },
              { label: 'rename', insertText: 'rename(columns={"${1:old}": "${2:new}"})', detail: 'DataFrame.rename()' },
              { label: 'np.where', insertText: 'np.where(${1:cond}, ${2:val_true}, ${3:val_false})', detail: 'NumPy' },
              { label: 'np.mean', insertText: 'np.mean(${1})', detail: 'NumPy' },
              { label: 'np.sum', insertText: 'np.sum(${1})', detail: 'NumPy' }
            ];
            pyDataMethods.forEach(m => suggestions.push({
              label: m.label,
              kind: monaco.languages.CompletionItemKind.Method,
              insertText: m.insertText,
              insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              detail: m.detail,
              range
            }));

            // Lake table paths for load_table("...")
            labState.knownTables.forEach(t => {
              if (t.path) {
                suggestions.push({
                  label: t.label,
                  kind: monaco.languages.CompletionItemKind.File,
                  insertText: t.path,
                  detail: `Lake Path · ${t.detail || ''}`,
                  range
                });
              }
            });

            // Lake columns for df["..."]
            labState.knownColumns.forEach(c => {
              suggestions.push({
                label: c.name,
                kind: monaco.languages.CompletionItemKind.Field,
                insertText: c.name,
                detail: `${c.type || 'COL'} · ${c.table || 'Lake'}`,
                range
              });
            });

            return { suggestions };
          }
        });

        labState.monacoReady = true;
        resolve(true);
      }, () => resolve(false));
    } catch {
      resolve(false);
    }
  });
}

function disposeAllEditors() {
  labState.editors.forEach(ed => {
    try { ed.dispose(); } catch {}
  });
  labState.editors.clear();
  labState.cellCharts.forEach(ch => {
    try { ch.destroy(); } catch {}
  });
  labState.cellCharts.clear();
}

// Preload Lake tables & columns in background so Autocomplete works immediately
async function preloadLakeAutocompleteCatalog() {
  try {
    const res = await fetch('/api/lake');
    const data = await res.json();
    if (!data.success) return;
    (data.folders || []).forEach(folder => {
      const schema = sanitizeIdentifier(folder.name === '(Raiz)' ? (folder.isS3 ? 's3_root' : 'local') : folder.name) || 'lake';
      (folder.tables || []).forEach(tbl => {
        const tname = sanitizeIdentifier(tbl.name);
        const schemaTable = `${schema}.${tname}`;
        labState.knownTables.set(schemaTable, {
          label: schemaTable,
          schema,
          table: tname,
          sqlExpr: schemaTable,
          path: tbl.file,
          detail: `${tbl.isS3 ? 'S3' : 'Local'} · ${folder.name}`
        });
        (tbl.columns || []).forEach(c => {
          labState.knownColumns.set(c.name, { name: c.name, type: c.type, table: schemaTable });
        });
      });
    });
  } catch (e) {
    console.warn('Autocomplete preload aviso:', e);
  }
}

// =========================================================================
// NOTEBOOKS CRUD
// =========================================================================
async function loadNotebooksList(selectId = null) {
  try {
    const res = await fetch('/api/lab/notebooks');
    const data = await res.json();
    labState.notebooks = Array.isArray(data.notebooks) ? data.notebooks : [];
    renderNotebookList();
    const target = (selectId && labState.notebooks.find(n => n.id === selectId))
      || labState.notebooks[0];
    if (target) openNotebook(target);
  } catch (e) {
    showLabToast('Erro ao carregar notebooks: ' + e.message);
  }
}

function getNotebookLangTag(nb) {
  const cells = nb.cells || [];
  const hasSql = cells.some(c => c.type === 'sql' || !c.type);
  const hasPy = cells.some(c => c.type === 'python');
  if (hasSql && hasPy) return { cls: 'mix', label: 'MIX' };
  if (hasPy) return { cls: 'py', label: 'PY' };
  return { cls: 'sql', label: 'SQL' };
}

function renderNotebookList() {
  const host = document.getElementById('labNotebookList');
  if (!host) return;
  if (labState.notebooks.length === 0) {
    host.innerHTML = '<div class="lab-empty-muted">Nenhum notebook salvo.</div>';
    return;
  }
  host.innerHTML = labState.notebooks.map(nb => {
    const isActive = nb.id === labState.activeNotebookId;
    const cellCount = (nb.cells || []).length;
    const tag = getNotebookLangTag(nb);
    return `
      <div class="lab-nb-item ${isActive ? 'active' : ''}" onclick="selectNotebookById('${escapeHtml(nb.id)}')">
        <div class="lab-nb-meta">
          <div class="lab-nb-title"><span class="lab-nb-lang ${tag.cls}">${tag.label}</span>${escapeHtml(nb.title)}</div>
          <div class="lab-nb-sub">${cellCount} célula(s)</div>
        </div>
        <button type="button" class="lab-icon-btn" onclick="event.stopPropagation(); deleteNotebookById('${escapeHtml(nb.id)}')" title="Excluir Notebook">🗑️</button>
      </div>
    `;
  }).join('');
}

function selectNotebookById(id) {
  const nb = labState.notebooks.find(n => n.id === id);
  if (nb) openNotebook(nb);
}

function openNotebook(nb) {
  disposeAllEditors();
  labState.activeNotebookId = nb.id;
  labState.activeNotebook = JSON.parse(JSON.stringify(nb));
  labState.cellResults.clear();
  const firstCodeCell = (nb.cells || []).find(c => c.type !== 'markdown') || nb.cells?.[0];
  labState.focusedCellId = firstCodeCell?.id || null;
  document.getElementById('labNotebookTitle').value = nb.title || 'Notebook';
  markDirty(false);
  renderNotebookList();
  renderCells();
}

function createNewNotebook(mode = 'sql') {
  const isPy = mode === 'python';
  const bucket = document.getElementById('labFooterBucket')?.textContent || 'dsr-flowlake-lakehouse';
  const nb = {
    id: `nb_${Date.now()}`,
    title: isPy ? `Notebook Python ${labState.notebooks.length + 1}` : `Notebook SQL ${labState.notebooks.length + 1}`,
    description: isPy ? 'Análise em Python com Pandas, NumPy e DuckDB conectados ao S3.' : 'Consultas SQL no Lakehouse S3.',
    updatedAt: new Date().toISOString(),
    cells: isPy
      ? [
          {
            id: `cell_${Date.now()}_1`,
            type: 'markdown',
            title: 'Guia Rápido Python',
            content: '### Notebook Python (Kernel Persistente)\nJá vêm prontos: `pd` (Pandas), `np` (NumPy), `duckdb`, `con` (S3 ativo), `load_table(caminho)`, `query_sql(sql)` e `save_parquet(df, folder, table_name)`. Clique em qualquer tabela na aba **Data Lake** para inserir automaticamente!'
          },
          {
            id: `cell_${Date.now()}_2`,
            type: 'python',
            title: 'Carregar Tabela do Lakehouse',
            content: `# Clique em uma tabela no Data Lake à esquerda ou execute este exemplo\ndf = load_table("s3://${bucket}/vendas/analise_vendas_estoque_consolidada.parquet")\nprint(f"Linhas: {len(df)} | Colunas: {list(df.columns[:8])}")\ndf.head(20)`
          },
          {
            id: `cell_${Date.now()}_3`,
            type: 'python',
            title: 'Agregação com Pandas (usa df da célula acima)',
            content: `# Variáveis ficam em memória entre células!\nresumo = df.groupby(df.columns[6], as_index=False).size().sort_values("size", ascending=False)\nresumo.head(15)`
          }
        ]
      : [
          {
            id: `cell_${Date.now()}_1`,
            type: 'sql',
            title: 'Consulta Inicial',
            content: '-- Clique em qualquer tabela na aba Data Lake à esquerda para inserir aqui (Ctrl+Enter para executar)\nSELECT 1 AS status, current_timestamp AS executado_em;'
          }
        ]
  };
  labState.notebooks.unshift(nb);
  openNotebook(nb);
  markDirty(true);
  saveCurrentNotebook();
}

async function deleteNotebookById(id) {
  if (labState.notebooks.length <= 1) {
    return showLabToast('Mantenha pelo menos 1 notebook ativo.');
  }
  try {
    const res = await fetch(`/api/lab/notebooks/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      labState.notebooks = data.notebooks || [];
      if (labState.activeNotebookId === id && labState.notebooks[0]) {
        openNotebook(labState.notebooks[0]);
      } else {
        renderNotebookList();
      }
      showLabToast('Notebook excluído.');
    }
  } catch (e) {
    showLabToast('Erro ao excluir: ' + e.message);
  }
}

async function saveCurrentNotebook() {
  if (!labState.activeNotebook) return;
  syncEditorsToModel();
  labState.activeNotebook.title = document.getElementById('labNotebookTitle').value.trim() || 'Notebook';
  try {
    const res = await fetch('/api/lab/notebooks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(labState.activeNotebook)
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Falha ao salvar');
    labState.notebooks = data.notebooks || labState.notebooks;
    markDirty(false);
    renderNotebookList();
    showLabToast('Notebook salvo com sucesso!');
  } catch (e) {
    showLabToast('Erro ao salvar: ' + e.message);
  }
}

function syncEditorsToModel() {
  if (!labState.activeNotebook) return;
  (labState.activeNotebook.cells || []).forEach(c => {
    const ed = labState.editors.get(c.id);
    if (ed) c.content = ed.getValue();
  });
}

// =========================================================================
// CELL MANAGEMENT & MONACO RENDERING
// =========================================================================
function renderCells() {
  const container = document.getElementById('labCellsContainer');
  if (!container || !labState.activeNotebook) return;

  disposeAllEditors();
  const cells = labState.activeNotebook.cells || [];

  if (cells.length === 0) {
    container.innerHTML = `<div class="lab-empty-muted" style="text-align:center; padding:48px;">Notebook vazio. Clique em <strong>+ SQL</strong>, <strong>+ Python</strong> ou <strong>+ Nota</strong> acima.</div>`;
    return;
  }

  container.innerHTML = cells.map((cell, idx) => {
    const kind = cell.type || 'sql';
    const isCode = kind === 'sql' || kind === 'python';
    const res = labState.cellResults.get(cell.id);
    const isFocused = labState.focusedCellId === cell.id;

    let statusBadge = '';
    if (res?.running) statusBadge = `<span class="lab-cell-status running">⏳ Executando...</span>`;
    else if (res && res.success) {
      const rowInfo = (res.totalRows ?? res.rowCount) ? `${res.totalRows ?? res.rowCount} linhas · ` : '';
      statusBadge = `<span class="lab-cell-status ok">✓ ${rowInfo}${res.executionTimeMs} ms</span>`;
    } else if (res && !res.success) {
      statusBadge = `<span class="lab-cell-status err">✕ Erro · ${res.executionTimeMs || 0} ms</span>`;
    }

    const kindCls = kind === 'python' ? 'py' : (kind === 'markdown' ? 'md' : 'sql');
    const kindLabel = kind === 'python' ? `PY #${idx + 1}` : (kind === 'markdown' ? `MD #${idx + 1}` : `SQL #${idx + 1}`);

    const isRunning = labState.runningCells.has(cell.id);
    return `
      <section class="lab-cell ${isFocused ? 'focused' : ''}" id="lab-cell-${escapeHtml(cell.id)}" onclick="focusCell('${escapeHtml(cell.id)}')">
        <div class="lab-cell-header">
          <div class="lab-cell-header-left">
            <span class="lab-cell-kind ${kindCls}">${kindLabel}</span>
            <input type="text" class="lab-cell-title-input" value="${escapeHtml(cell.title || '')}" placeholder="Título da célula..." oninput="updateCellTitle('${escapeHtml(cell.id)}', this.value)">
            ${statusBadge}
          </div>
          <div class="lab-cell-actions">
            ${isCode
              ? `<button type="button" id="run-btn-${escapeHtml(cell.id)}" class="lab-btn ${kind === 'python' ? 'lab-btn-py' : 'lab-btn-sky'}" style="padding:4px 10px;" ${isRunning ? 'disabled' : ''} onclick="event.stopPropagation(); runCell('${escapeHtml(cell.id)}')">${isRunning ? '⏳ Executando...' : '▶ Executar'}</button>
                 <button type="button" id="cancel-btn-${escapeHtml(cell.id)}" class="lab-btn lab-btn-danger" style="padding:4px 10px; display:${isRunning ? 'inline-flex' : 'none'};" onclick="event.stopPropagation(); cancelCell('${escapeHtml(cell.id)}')" title="Abortar execução desta célula">⏹ Cancelar</button>`
              : `<button type="button" class="lab-icon-btn" onclick="event.stopPropagation(); toggleMdEdit('${escapeHtml(cell.id)}')">✏️</button>`}
            <button type="button" class="lab-icon-btn" onclick="event.stopPropagation(); moveCell('${escapeHtml(cell.id)}', -1)" title="Mover para cima">↑</button>
            <button type="button" class="lab-icon-btn" onclick="event.stopPropagation(); moveCell('${escapeHtml(cell.id)}', 1)" title="Mover para baixo">↓</button>
            <button type="button" class="lab-icon-btn" onclick="event.stopPropagation(); deleteCell('${escapeHtml(cell.id)}')" title="Excluir célula">🗑️</button>
          </div>
        </div>

        <div class="lab-cell-editor-host" id="editor-host-${escapeHtml(cell.id)}">
          ${isCode
            ? (labState.monacoReady
                ? `<div class="lab-monaco-wrap" id="monaco-${escapeHtml(cell.id)}"></div>`
                : `<textarea class="lab-fallback-sql" id="fallback-${escapeHtml(cell.id)}" oninput="updateFallbackCode('${escapeHtml(cell.id)}', this.value)">${escapeHtml(cell.content)}</textarea>`)
            : (cell._editing
                ? `<textarea class="lab-md-textarea" oninput="updateMdContent('${escapeHtml(cell.id)}', this.value)">${escapeHtml(cell.content)}</textarea>`
                : `<div class="lab-md-body" ondblclick="toggleMdEdit('${escapeHtml(cell.id)}')">${renderSimpleMarkdown(cell.content)}</div>`)}
        </div>

        <div class="lab-output" id="output-${escapeHtml(cell.id)}" style="${res ? '' : 'display:none;'}"></div>
      </section>
    `;
  }).join('');

  cells.forEach(cell => {
    const kind = cell.type || 'sql';
    if ((kind === 'sql' || kind === 'python') && labState.monacoReady) {
      const mountEl = document.getElementById(`monaco-${cell.id}`);
      if (mountEl) mountMonacoCell(cell, mountEl);
    }
    if (labState.cellResults.has(cell.id)) {
      renderCellOutput(cell.id);
    }
  });
}

function mountMonacoCell(cell, mountEl) {
  const lang = cell.type === 'python' ? 'python' : 'sql';
  const lineCount = Math.max(4, Math.min(20, (cell.content || '').split('\n').length + 1));
  mountEl.style.height = `${lineCount * 20 + 18}px`;

  const editor = monaco.editor.create(mountEl, {
    value: cell.content || '',
    language: lang,
    theme: 'dv-lab-dark',
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontSize: 13,
    fontFamily: "'JetBrains Mono', Consolas, monospace",
    lineNumbersMinChars: 3,
    padding: { top: 10, bottom: 10 },
    wordWrap: 'on',
    quickSuggestions: { other: true, comments: false, strings: true },
    suggestOnTriggerCharacters: true,
    acceptSuggestionOnEnter: 'on',
    tabCompletion: 'on',
    wordBasedSuggestions: 'allDocuments'
  });

  editor.onDidFocusEditorText(() => focusCell(cell.id));
  editor.onDidChangeModelContent(() => {
    cell.content = editor.getValue();
    markDirty(true);
    const lines = Math.max(4, Math.min(24, editor.getModel().getLineCount() + 1));
    mountEl.style.height = `${lines * 20 + 18}px`;
    editor.layout();
  });

  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runCell(cell.id));
  editor.addCommand(monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => runCell(cell.id));

  labState.editors.set(cell.id, editor);
}

function focusCell(cellId) {
  labState.focusedCellId = cellId;
  document.querySelectorAll('.lab-cell').forEach(el => {
    el.classList.toggle('focused', el.id === `lab-cell-${cellId}`);
  });
}

function addNotebookCell(type = 'sql') {
  if (!labState.activeNotebook) return;
  syncEditorsToModel();
  let title = 'Nova Consulta SQL';
  let content = '-- Clique em uma tabela no Data Lake à esquerda para inserir aqui\nSELECT *\nFROM ';
  if (type === 'python') {
    title = 'Nova Célula Python';
    content = '# Clique em uma tabela no Data Lake à esquerda para inserir load_table(...)\n';
  } else if (type === 'markdown') {
    title = 'Anotação';
    content = '### Nova Seção\nDescreva sua análise aqui.';
  }

  const cell = {
    id: `cell_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    type,
    title,
    content,
    _editing: type === 'markdown'
  };
  labState.activeNotebook.cells.push(cell);
  labState.focusedCellId = cell.id;
  markDirty(true);
  renderCells();
  const ed = labState.editors.get(cell.id);
  if (ed) ed.focus();
}

function updateCellTitle(cellId, title) {
  const cell = labState.activeNotebook?.cells?.find(c => c.id === cellId);
  if (cell) {
    cell.title = title;
    markDirty(true);
  }
}

function updateFallbackCode(cellId, val) {
  const cell = labState.activeNotebook?.cells?.find(c => c.id === cellId);
  if (cell) {
    cell.content = val;
    markDirty(true);
  }
}

function toggleMdEdit(cellId) {
  const cell = labState.activeNotebook?.cells?.find(c => c.id === cellId);
  if (!cell) return;
  cell._editing = !cell._editing;
  renderCells();
}

function updateMdContent(cellId, val) {
  const cell = labState.activeNotebook?.cells?.find(c => c.id === cellId);
  if (cell) {
    cell.content = val;
    markDirty(true);
  }
}

function moveCell(cellId, delta) {
  syncEditorsToModel();
  const cells = labState.activeNotebook?.cells || [];
  const idx = cells.findIndex(c => c.id === cellId);
  const newIdx = idx + delta;
  if (idx < 0 || newIdx < 0 || newIdx >= cells.length) return;
  const [item] = cells.splice(idx, 1);
  cells.splice(newIdx, 0, item);
  markDirty(true);
  renderCells();
}

function deleteCell(cellId) {
  syncEditorsToModel();
  const cells = labState.activeNotebook?.cells || [];
  if (cells.length <= 1) return showLabToast('O notebook precisa ter ao menos 1 célula.');
  labState.activeNotebook.cells = cells.filter(c => c.id !== cellId);
  labState.cellResults.delete(cellId);
  markDirty(true);
  renderCells();
}

// =========================================================================
// SQL & PYTHON EXECUTION
// =========================================================================
function updateCellRunButtons(cellId) {
  const running = labState.runningCells.has(cellId);
  const runBtn = document.getElementById(`run-btn-${cellId}`);
  const cancelBtn = document.getElementById(`cancel-btn-${cellId}`);
  if (runBtn) {
    runBtn.disabled = running;
    runBtn.textContent = running ? '⏳ Executando...' : '▶ Executar';
  }
  if (cancelBtn) {
    cancelBtn.style.display = running ? 'inline-flex' : 'none';
  }
}

async function runCell(cellId) {
  if (labState.runningCells.has(cellId)) {
    return showLabToast('Esta célula já está em execução. Clique em Cancelar se quiser abortar.');
  }

  syncEditorsToModel();
  const cell = labState.activeNotebook?.cells?.find(c => c.id === cellId);
  if (!cell || cell.type === 'markdown') return;

  const isPy = cell.type === 'python';
  const code = (cell.content || '').trim();
  if (!code) return showLabToast(isPy ? 'Célula Python vazia.' : 'Célula SQL vazia.');

  const controller = new AbortController();
  const queryId = `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  labState.runningCells.set(cellId, { controller, queryId, isPy });
  labState.cellResults.set(cellId, { running: true });
  updateCellRunButtons(cellId);
  updateCellHeaderStatus(cellId);

  try {
    const endpoint = isPy ? '/api/lab/python/exec' : '/api/lab/query';
    const body = isPy
      ? { notebookId: labState.activeNotebookId || 'default', queryId, code, limit: 1000 }
      : { queryId, sql: code, limit: 1000 };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const data = await res.json();
    const hasRows = Array.isArray(data.rows) && data.rows.length > 0;
    const defaultTab = isPy && !hasRows ? 'console' : 'table';

    labState.cellResults.set(cellId, { ...data, isPy, running: false, activeTab: defaultTab });
  } catch (e) {
    const wasAborted = e?.name === 'AbortError';
    labState.cellResults.set(cellId, {
      success: false,
      cancelled: wasAborted,
      isPy,
      error: wasAborted ? 'Consulta cancelada pelo usuário.' : e.message,
      running: false,
      executionTimeMs: 0
    });
  } finally {
    labState.runningCells.delete(cellId);
    updateCellRunButtons(cellId);
    updateCellHeaderStatus(cellId);
    renderCellOutput(cellId);
  }
}

async function cancelCell(cellId) {
  const info = labState.runningCells.get(cellId);
  if (!info) return;
  try { info.controller.abort(); } catch {}
  labState.runningCells.delete(cellId);
  labState.cellResults.set(cellId, {
    success: false,
    cancelled: true,
    isPy: info.isPy,
    error: 'Consulta cancelada pelo usuário.',
    running: false,
    executionTimeMs: 0
  });
  updateCellRunButtons(cellId);
  updateCellHeaderStatus(cellId);
  renderCellOutput(cellId);
  showLabToast('⏹ Execução cancelada.');

  try {
    await fetch('/api/lab/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        queryId: info.queryId,
        notebookId: labState.activeNotebookId || 'default',
        type: info.isPy ? 'python' : 'sql'
      })
    });
  } catch {}
}

async function runAllCells() {
  if (labState.runningAll) return;
  labState.runningAll = true;
  const cells = (labState.activeNotebook?.cells || []).filter(c => c.type !== 'markdown');
  try {
    for (const c of cells) {
      await runCell(c.id);
      if (labState.cellResults.get(c.id)?.cancelled) break;
    }
    showLabToast(`${cells.length} célula(s) processada(s).`);
  } finally {
    labState.runningAll = false;
  }
}

async function resetPythonKernel() {
  try {
    const res = await fetch('/api/lab/python/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notebookId: labState.activeNotebookId || 'default' })
    });
    const data = await res.json();
    showLabToast(data.success ? '🔄 Kernel Python reiniciado (memória limpa).' : ('Erro: ' + data.error));
  } catch (e) {
    showLabToast('Erro ao reiniciar kernel: ' + e.message);
  }
}

function updateCellHeaderStatus(cellId) {
  const cellEl = document.getElementById(`lab-cell-${cellId}`);
  if (!cellEl) return;
  const left = cellEl.querySelector('.lab-cell-header-left');
  if (!left) return;
  const old = left.querySelector('.lab-cell-status');
  if (old) old.remove();

  const res = labState.cellResults.get(cellId);
  if (!res) return;
  const span = document.createElement('span');
  if (res.running) { span.className = 'lab-cell-status running'; span.textContent = '⏳ Executando...'; }
  else if (res.cancelled) { span.className = 'lab-cell-status cancelled'; span.textContent = '⏹ Cancelada'; }
  else if (res.success) {
    const rowInfo = (res.totalRows ?? res.rowCount) ? `${res.totalRows ?? res.rowCount} linhas · ` : '';
    span.className = 'lab-cell-status ok';
    span.textContent = `✓ ${rowInfo}${res.executionTimeMs} ms`;
  } else {
    span.className = 'lab-cell-status err';
    span.textContent = `✕ Erro · ${res.executionTimeMs || 0} ms`;
  }
  left.appendChild(span);
}

function renderCellOutput(cellId) {
  const outEl = document.getElementById(`output-${cellId}`);
  const res = labState.cellResults.get(cellId);
  if (!outEl) return;
  if (!res || res.running) {
    outEl.style.display = 'none';
    return;
  }

  outEl.style.display = 'block';
  if (!res.success) {
    const stdoutPart = res.stdout ? `<div class="lab-console-box">${escapeHtml(res.stdout)}</div>` : '';
    outEl.innerHTML = `${stdoutPart}<div class="lab-error-box">❌ ${escapeHtml(res.error || 'Erro ao executar célula.')}</div>`;
    return;
  }

  const activeTab = res.activeTab || 'table';
  const hasSummary = Array.isArray(res.summary) && res.summary.length > 0;
  const hasRows = Array.isArray(res.rows) && res.rows.length > 0;
  const hasConsole = Boolean(res.stdout || res.stderr || res.resultText);

  let bodyHtml = '';
  if (activeTab === 'console') {
    bodyHtml = `
      <div class="lab-console-box">
        ${res.stdout ? `<div>${escapeHtml(res.stdout)}</div>` : ''}
        ${res.resultText ? `<div class="lab-console-repr">Out: ${escapeHtml(res.resultText)}</div>` : ''}
        ${res.stderr ? `<div class="lab-console-stderr">${escapeHtml(res.stderr)}</div>` : ''}
        ${!hasConsole ? '<span style="color:#64748b;">Executado com sucesso (sem saída de texto).</span>' : ''}
      </div>
    `;
  } else if (activeTab === 'table') {
    if (!hasRows) {
      bodyHtml = `<div class="lab-empty-muted" style="padding:14px;">Executado com sucesso (0 linhas retornadas).</div>`;
    } else {
      const cols = res.columns || Object.keys(res.rows[0]);
      bodyHtml = `
        <div class="lab-table-wrap">
          <table class="lab-table">
            <thead><tr>${cols.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
            <tbody>
              ${res.rows.map(r => `<tr>${cols.map(c => `<td title="${escapeHtml(r[c])}">${escapeHtml(r[c] === null || r[c] === undefined ? '∅' : r[c])}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  } else if (activeTab === 'chart') {
    const cols = res.columns || [];
    const numericCols = cols.filter(c => typeof res.rows?.[0]?.[c] === 'number');
    const xDefault = cols[0] || '';
    const yDefault = numericCols[0] || cols[1] || cols[0] || '';
    bodyHtml = `
      <div class="lab-chart-panel">
        <div class="lab-chart-controls">
          <label>Tipo:
            <select class="lab-select" style="width:auto;" id="chart-type-${cellId}" onchange="drawCellChart('${cellId}')">
              <option value="bar">Barras</option>
              <option value="line">Linha</option>
              <option value="doughnut">Rosca</option>
            </select>
          </label>
          <label>Eixo X:
            <select class="lab-select" style="width:auto;" id="chart-x-${cellId}" onchange="drawCellChart('${cellId}')">
              ${cols.map(c => `<option value="${escapeHtml(c)}" ${c === xDefault ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </label>
          <label>Métrica Y:
            <select class="lab-select" style="width:auto;" id="chart-y-${cellId}" onchange="drawCellChart('${cellId}')">
              ${cols.map(c => `<option value="${escapeHtml(c)}" ${c === yDefault ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="lab-chart-box"><canvas id="canvas-chart-${cellId}"></canvas></div>
      </div>
    `;
  } else if (activeTab === 'summary') {
    if (!hasSummary) {
      bodyHtml = `<div class="lab-empty-muted" style="padding:14px;">Estatísticas disponíveis apenas para queries SQL SELECT / WITH únicas.</div>`;
    } else {
      const sCols = Object.keys(res.summary[0]);
      bodyHtml = `
        <div class="lab-table-wrap">
          <table class="lab-table">
            <thead><tr>${sCols.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
            <tbody>${res.summary.map(r => `<tr>${sCols.map(c => `<td>${escapeHtml(r[c] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      `;
    }
  }

  outEl.innerHTML = `
    <div class="lab-output-bar">
      <div class="lab-out-tabs">
        ${hasRows || !res.isPy ? `<button type="button" class="lab-out-tab ${activeTab === 'table' ? 'active' : ''}" onclick="switchCellOutputTab('${cellId}', 'table')">📋 Tabela (${res.rowCount || 0}${res.truncated ? ` de ${res.totalRows}` : ''})</button>` : ''}
        ${res.isPy || hasConsole ? `<button type="button" class="lab-out-tab ${activeTab === 'console' ? 'active' : ''}" onclick="switchCellOutputTab('${cellId}', 'console')">🖥️ Console</button>` : ''}
        ${hasRows ? `<button type="button" class="lab-out-tab ${activeTab === 'chart' ? 'active' : ''}" onclick="switchCellOutputTab('${cellId}', 'chart')">📊 Gráfico Rápido</button>` : ''}
        ${!res.isPy ? `<button type="button" class="lab-out-tab ${activeTab === 'summary' ? 'active' : ''}" onclick="switchCellOutputTab('${cellId}', 'summary')">📈 Estatísticas</button>` : ''}
      </div>
      <div class="lab-out-tools">
        ${hasRows ? `<button type="button" class="lab-mini-btn" onclick="downloadCellCsv('${cellId}')">📥 CSV</button>` : ''}
        ${!res.isPy ? `<button type="button" class="lab-mini-btn" onclick="openSaveLakeModal('${cellId}')">☁️ Salvar no Lake</button>` : ''}
      </div>
    </div>
    ${bodyHtml}
  `;

  if (activeTab === 'chart' && hasRows) {
    setTimeout(() => drawCellChart(cellId), 30);
  }
}

function switchCellOutputTab(cellId, tab) {
  const res = labState.cellResults.get(cellId);
  if (!res) return;
  res.activeTab = tab;
  renderCellOutput(cellId);
}

function drawCellChart(cellId) {
  const res = labState.cellResults.get(cellId);
  const canvas = document.getElementById(`canvas-chart-${cellId}`);
  if (!res?.rows?.length || !canvas || typeof Chart === 'undefined') return;

  const prev = labState.cellCharts.get(cellId);
  if (prev) { try { prev.destroy(); } catch {} }

  const type = document.getElementById(`chart-type-${cellId}`)?.value || 'bar';
  const xCol = document.getElementById(`chart-x-${cellId}`)?.value || res.columns[0];
  const yCol = document.getElementById(`chart-y-${cellId}`)?.value || res.columns[1] || res.columns[0];

  const slice = res.rows.slice(0, 35);
  const labels = slice.map(r => String(r[xCol] ?? ''));
  const values = slice.map(r => Number(r[yCol]) || 0);

  const chart = new Chart(canvas, {
    type,
    data: {
      labels,
      datasets: [{
        label: yCol,
        data: values,
        backgroundColor: type === 'doughnut'
          ? ['#38bdf8', '#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f97316']
          : 'rgba(56, 189, 248, 0.65)',
        borderColor: '#38bdf8',
        borderWidth: 1.5,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbd5e1' } } },
      scales: type === 'doughnut' ? {} : {
        x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.08)' } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.08)' } }
      }
    }
  });
  labState.cellCharts.set(cellId, chart);
}

function downloadCellCsv(cellId) {
  const res = labState.cellResults.get(cellId);
  if (!res?.rows?.length) return;
  const cols = res.columns || Object.keys(res.rows[0]);
  const csv = [
    cols.join(';'),
    ...res.rows.map(r => cols.map(c => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(';'))
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `dv_lab_result_${Date.now()}.csv`;
  a.click();
}

function exportNotebookCode() {
  if (!labState.activeNotebook) return;
  syncEditorsToModel();
  const cells = labState.activeNotebook.cells || [];
  const hasPy = cells.some(c => c.type === 'python');
  const baseName = (labState.activeNotebook.title || 'notebook').toLowerCase().replace(/[^a-z0-9_]/g, '_');

  let content = '';
  let ext = 'sql';
  if (hasPy) {
    ext = 'py';
    content = cells.filter(c => c.type !== 'markdown').map((c, i) => {
      if (c.type === 'sql') {
        return `# === Célula ${i + 1} (SQL): ${c.title || ''} ===\ndf_sql_${i + 1} = query_sql("""\n${c.content}\n""")`;
      }
      return `# === Célula ${i + 1} (Python): ${c.title || ''} ===\n${c.content}`;
    }).join('\n\n');
  } else {
    content = cells.filter(c => c.type !== 'markdown')
      .map((c, i) => `-- === Célula ${i + 1}: ${c.title || ''} ===\n${c.content}`)
      .join('\n\n');
  }

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${baseName}.${ext}`;
  a.click();
}

// =========================================================================
// LAKEHOUSE S3 + LOCAL EXPLORER (AUTO-INSERT ON TABLE SELECT)
// =========================================================================
async function loadLabBuckets() {
  try {
    const res = await fetch('/api/lake/buckets');
    const data = await res.json();
    const sel = document.getElementById('labBucketSelect');
    const buckets = data.buckets || [];
    sel.innerHTML = `<option value="__local__">📁 Arquivos Locais (lake/ &amp; data/)</option>` +
      buckets.map(b => `<option value="${escapeHtml(b)}">☁️ s3://${escapeHtml(b)}</option>`).join('');
    if (buckets.includes('dsr-flowlake-lakehouse')) {
      sel.value = 'dsr-flowlake-lakehouse';
    } else if (buckets[0]) {
      sel.value = buckets[0];
    } else {
      sel.value = '__local__';
    }
    onLabBucketChange();
  } catch (e) {
    console.warn(e);
  }
}

function onLabBucketChange() {
  const val = document.getElementById('labBucketSelect').value;
  labState.currentBucket = val;
  labState.currentPrefix = '';
  if (val && val !== '__local__') {
    document.getElementById('labFooterBucket').textContent = val;
  }
  refreshLabExplorer();
}

async function refreshLabExplorer() {
  const tree = document.getElementById('labLakeTree');
  const crumb = document.getElementById('labLakeBreadcrumb');
  const bucket = labState.currentBucket;

  if (!bucket || bucket === '__local__') {
    crumb.textContent = '📁 Fontes Locais';
    const res = await fetch('/api/lake/sources');
    const data = await res.json();
    const locals = (data.sources || []).filter(s => s.source === 'local_lake');
    if (locals.length === 0) {
      tree.innerHTML = '<div class="lab-empty-muted">Nenhum arquivo local em data/.</div>';
      return;
    }
    locals.forEach(s => {
      const st = toSchemaTableName(s.path, s.name);
      const [schema, table] = st.split('.');
      labState.knownTables.set(st, {
        label: st,
        schema,
        table,
        sqlExpr: st,
        path: s.path,
        detail: 'Local Lake'
      });
    });
    tree.innerHTML = locals.map(s => `
      <div class="lab-tree-item" onclick="selectAndInsertLakeSource('${escapeHtml(s.path)}', '${escapeHtml(s.name)}')" title="Clique para inserir na célula ativa e ver colunas">
        <span class="lab-tree-name">📄 ${escapeHtml(s.name)}</span>
        <span class="lab-tree-badge">${escapeHtml(s.format.toUpperCase())}</span>
      </div>
    `).join('');
    return;
  }

  crumb.textContent = `s3://${bucket}/${labState.currentPrefix}`;
  tree.innerHTML = '<div class="lab-empty-muted">Listando S3...</div>';
  try {
    const url = `/api/lake/browse?bucket=${encodeURIComponent(bucket)}&prefix=${encodeURIComponent(labState.currentPrefix)}`;
    const res = await fetch(url);
    const data = await res.json();
    const dirs = data.folders || [];
    const files = data.files || [];

    let html = '';
    if (labState.currentPrefix) {
      html += `<div class="lab-tree-item" onclick="goUpPrefix()"><span>⬅️ .. (Voltar)</span></div>`;
    }
    dirs.forEach(d => {
      html += `
        <div class="lab-tree-item" onclick="enterPrefix('${escapeHtml(d.prefix)}')">
          <span class="lab-tree-name">📂 ${escapeHtml(d.name)}</span>
          <span class="lab-tree-badge">Pasta</span>
        </div>
      `;
    });
    files.forEach(f => {
      const s3Path = f.path || f.fullPath || f.s3Path || `s3://${bucket}/${labState.currentPrefix}${f.name}`;
      const st = toSchemaTableName(s3Path, f.name);
      const [schema, table] = st.split('.');
      labState.knownTables.set(st, {
        label: st,
        schema,
        table,
        sqlExpr: st,
        path: s3Path,
        detail: `S3 · ${bucket}`
      });
      html += `
        <div class="lab-tree-item" onclick="selectAndInsertLakeSource('${escapeHtml(s3Path)}', '${escapeHtml(f.name)}')" title="Clique para inserir ${escapeHtml(st)} na célula ativa e ver colunas">
          <span class="lab-tree-name">🗄️ ${escapeHtml(f.name)}</span>
          <span class="lab-tree-badge">${escapeHtml((f.format || 'parquet').toUpperCase())}</span>
        </div>
      `;
    });
    tree.innerHTML = html || '<div class="lab-empty-muted">Pasta vazia.</div>';
  } catch (e) {
    tree.innerHTML = `<div class="lab-empty-muted">Erro: ${escapeHtml(e.message)}</div>`;
  }
}

function enterPrefix(prefix) {
  labState.currentPrefix = prefix;
  refreshLabExplorer();
}

function goUpPrefix() {
  const parts = labState.currentPrefix.replace(/\/$/, '').split('/').filter(Boolean);
  parts.pop();
  labState.currentPrefix = parts.length ? parts.join('/') + '/' : '';
  refreshLabExplorer();
}

function getActiveCodeCell() {
  const cells = labState.activeNotebook?.cells || [];
  let cell = cells.find(c => c.id === labState.focusedCellId && c.type !== 'markdown');
  if (!cell) cell = cells.find(c => c.type !== 'markdown');
  if (!cell) {
    addNotebookCell('sql');
    cell = labState.activeNotebook.cells[labState.activeNotebook.cells.length - 1];
  }
  focusCell(cell.id);
  return cell;
}

function isPlaceholderCellContent(content) {
  const clean = String(content || '')
    .split(/\r?\n/)
    .filter(l => !l.trim().startsWith('--') && !l.trim().startsWith('#'))
    .join('\n')
    .trim();
  return !clean || /^SELECT\s+\*\s+FROM\s*$/i.test(clean) || /^SELECT\s+\*\s+FROM\s+\.\.\./i.test(clean) || /^SELECT\s+1\s+AS\s+status/i.test(clean);
}

function insertTableIntoActiveCell(sourcePath, displayName, forceFull = false) {
  const cell = getActiveCodeCell();
  if (!cell) return;
  const isPy = cell.type === 'python';
  const schemaTable = toSchemaTableName(sourcePath, displayName);
  const ed = labState.editors.get(cell.id);
  const currentVal = ed ? ed.getValue() : (cell.content || '');
  const useFull = forceFull || isPlaceholderCellContent(currentVal);

  if (useFull) {
    const snippet = isPy
      ? `df = load_table("${schemaTable}")\nprint(f"Linhas: {len(df)} | Colunas: {len(df.columns)}")\ndf.head(20)`
      : `SELECT *\nFROM ${schemaTable}\nLIMIT 50;`;
    if (ed) {
      ed.setValue(snippet);
      ed.focus();
    } else {
      cell.content = snippet;
      renderCells();
    }
  } else {
    const insertExpr = isPy ? `load_table("${schemaTable}")` : schemaTable;
    if (ed) {
      const sel = ed.getSelection();
      ed.executeEdits('dv-lab-table', [{ range: sel, text: insertExpr, forceMoveMarkers: true }]);
      ed.focus();
    } else {
      cell.content = `${currentVal}\n${insertExpr}`;
      renderCells();
    }
  }
  markDirty(true);
  showLabToast(`Tabela inserida (${isPy ? 'Python' : 'SQL'}): ${schemaTable}`);
}

async function selectAndInsertLakeSource(sourcePath, displayName) {
  // 1) Immediately insert into active SQL/Python cell
  insertTableIntoActiveCell(sourcePath, displayName, false);

  // 2) Inspect schema & register columns for Monaco autocomplete
  const schemaTable = toSchemaTableName(sourcePath, displayName);
  const box = document.getElementById('labSchemaBox');
  const title = document.getElementById('labSchemaTitle');
  const colsDiv = document.getElementById('labSchemaCols');
  box.style.display = 'flex';
  title.textContent = schemaTable;
  title.title = schemaTable;
  colsDiv.innerHTML = '<span class="lab-empty-muted">Lendo colunas...</span>';

  try {
    const res = await fetch('/api/lake/schema', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourcePath })
    });
    const data = await res.json();
    const rawCols = Array.isArray(data.columns) ? data.columns : [];
    const cols = rawCols.map(c => ({
      name: c.name || c.column_name || '',
      type: c.type || c.column_type || ''
    })).filter(c => c.name);

    cols.forEach(c => labState.knownColumns.set(c.name, { name: c.name, type: c.type, table: schemaTable }));
    labState.selectedSource = { name: displayName, schemaTable, path: sourcePath, columns: cols };
    colsDiv.innerHTML = cols.length
      ? cols.map(c =>
          `<span class="lab-col-chip" onclick="insertTextAtCursor('${escapeHtml(c.name)}')" title="${escapeHtml(c.name)} (${escapeHtml(c.type)}) — clique para inserir">${escapeHtml(c.name)}<span>${escapeHtml(c.type)}</span></span>`
        ).join('')
      : '<span class="lab-empty-muted">Nenhuma coluna detectada.</span>';
  } catch (e) {
    colsDiv.innerHTML = `<span class="lab-empty-muted">Erro schema: ${escapeHtml(e.message)}</span>`;
  }
}

function insertSelectedTableAtCursor() {
  if (!labState.selectedSource) return;
  const cell = getActiveCodeCell();
  const isPy = cell?.type === 'python';
  const schemaTable = toSchemaTableName(labState.selectedSource.path, labState.selectedSource.name);
  const expr = isPy ? `load_table("${schemaTable}")` : schemaTable;
  insertTextAtCursor(expr);
}

function insertSelectedTableFullSnippet() {
  if (!labState.selectedSource) return;
  insertTableIntoActiveCell(labState.selectedSource.path, labState.selectedSource.name, true);
}

function insertTextAtCursor(txt) {
  const cell = getActiveCodeCell();
  const ed = cell ? labState.editors.get(cell.id) : null;
  if (ed) {
    const sel = ed.getSelection();
    ed.executeEdits('dv-lab', [{ range: sel, text: txt, forceMoveMarkers: true }]);
    ed.focus();
    markDirty(true);
  } else {
    navigator.clipboard?.writeText(txt);
    showLabToast(`Copiado: ${txt}`);
  }
}

// =========================================================================
// SAVE CELL RESULT TO LAKE MODAL
// =========================================================================
function openSaveLakeModal(cellId) {
  labState.savingCellId = cellId;
  document.getElementById('saveLakeFeedback').style.display = 'none';
  document.getElementById('saveLakeTableName').value = `consulta_lab_${Date.now().toString().slice(-4)}`;
  document.getElementById('labSaveLakeModal').style.display = 'flex';
}
function closeSaveLakeModal() {
  document.getElementById('labSaveLakeModal').style.display = 'none';
}
async function confirmSaveCellToLake() {
  syncEditorsToModel();
  const cell = labState.activeNotebook?.cells?.find(c => c.id === labState.savingCellId);
  if (!cell) return;
  const isS3 = document.getElementById('saveLakeDestType').value === 's3';
  const folder = document.getElementById('saveLakeFolder').value.trim();
  const tableName = document.getElementById('saveLakeTableName').value.trim();
  const writeMode = document.getElementById('saveLakeWriteMode').value;
  const fb = document.getElementById('saveLakeFeedback');

  const btn = document.getElementById('btnConfirmSaveLake');
  btn.disabled = true;
  btn.textContent = '⏳ Gravando...';
  try {
    const res = await fetch('/api/lake/save-query-result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql: cell.content, folder, tableName, isS3, format: 'parquet', writeMode })
    });
    const data = await res.json();
    fb.style.display = 'block';
    if (data.success) {
      fb.textContent = `✓ Salvo em ${data.target} (${data.rowCount} linhas em ${data.durationMs} ms)`;
      refreshLabExplorer();
    } else {
      fb.textContent = `✕ Erro: ${data.error}`;
    }
  } catch (e) {
    fb.style.display = 'block';
    fb.textContent = `✕ Erro: ${e.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = '☁️ Gravar Parquet';
  }
}

// =========================================================================
// BOOTSTRAP
// =========================================================================
document.getElementById('labCollapseBtn')?.addEventListener('click', () => {
  document.getElementById('labSidebar')?.classList.toggle('collapsed');
});

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    saveCurrentNotebook();
  }
});

(async function bootLab() {
  await initMonacoLoader();
  await Promise.all([loadNotebooksList(), loadLabBuckets()]);
  preloadLakeAutocompleteCatalog();
})();
