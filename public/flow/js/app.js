/**
 * OBSIDIAN WEB CLONE
 * Full-featured browser-based Obsidian implementation:
 * - Hierarchical Vault & Folders
 * - Markdown Live Preview & Syntax Rendering
 * - Obsidian [[Wikilinks]] with Auto-linking & Backlinks Panel
 * - Interactive 2D Canvas Force-Directed Physics Graph View
 * - Obsidian Infinite Whiteboard CANVAS (.canvas) with interactive cards and bezier wires!
 * - Quick Switcher (Ctrl+O)
 * - Multi-Tab Workspace
 * - LocalStorage Persistence & Vault Export/Reset
 */

(function () {
  'use strict';

  // ==========================================================================
  // ELEGANT CENTERED NATIVE HTML5 DIALOGS (<dialog>)
  // ==========================================================================
  function showConfirmDialog({
    title = 'Confirmação',
    message = 'Tem certeza que deseja prosseguir?',
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    danger = true,
    icon = 'trash'
  } = {}) {
    return new Promise((resolve) => {
      const dialog = document.getElementById('custom-app-dialog');
      if (!dialog || typeof dialog.showModal !== 'function') {
        resolve(window.confirm(message));
        return;
      }

      const titleEl = document.getElementById('custom-dialog-title');
      const msgEl = document.getElementById('custom-dialog-message');
      const iconEl = document.getElementById('custom-dialog-icon');
      const inputWrap = document.getElementById('custom-dialog-input-wrap');
      const btnCancel = document.getElementById('custom-dialog-cancel');
      const btnConfirm = document.getElementById('custom-dialog-confirm');

      if (inputWrap) inputWrap.classList.add('hidden');

      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;

      const iconSvgs = {
        trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>',
        warning: '<svg viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
        plus: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
      };

      if (iconEl) {
        iconEl.className = `custom-dialog-icon ${danger ? 'danger' : (icon === 'warning' ? 'warning' : 'info')}`;
        iconEl.innerHTML = iconSvgs[icon] || iconSvgs.warning;
      }

      if (btnCancel) {
        btnCancel.style.display = 'inline-flex';
        btnCancel.textContent = cancelText;
      }

      if (btnConfirm) {
        btnConfirm.textContent = confirmText;
        btnConfirm.className = `custom-dialog-btn ${danger ? 'btn-confirm-danger' : 'btn-confirm-primary'}`;
      }

      let isResolved = false;
      const finish = (result) => {
        if (isResolved) return;
        isResolved = true;
        cleanup();
        try { dialog.close(); } catch (_) {}
        resolve(result);
      };

      const onConfirm = () => finish(true);
      const onCancel = () => finish(false);
      const onNativeCancel = (e) => {
        e.preventDefault();
        finish(false);
      };
      const onBackdropClick = (e) => {
        if (e.target === dialog) {
          finish(false);
        }
      };

      const cleanup = () => {
        if (btnConfirm) btnConfirm.removeEventListener('click', onConfirm);
        if (btnCancel) btnCancel.removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onNativeCancel);
        dialog.removeEventListener('click', onBackdropClick);
      };

      if (btnConfirm) btnConfirm.addEventListener('click', onConfirm);
      if (btnCancel) btnCancel.addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onNativeCancel);
      dialog.addEventListener('click', onBackdropClick);

      try {
        dialog.showModal();
        if (btnConfirm) btnConfirm.focus();
      } catch (err) {
        cleanup();
        resolve(window.confirm(message));
      }
    });
  }

  function showAlertDialog({
    title = 'Aviso',
    message = '',
    okText = 'Entendido',
    type = 'info'
  } = {}) {
    return new Promise((resolve) => {
      const dialog = document.getElementById('custom-app-dialog');
      if (!dialog || typeof dialog.showModal !== 'function') {
        window.alert(message);
        resolve();
        return;
      }

      const titleEl = document.getElementById('custom-dialog-title');
      const msgEl = document.getElementById('custom-dialog-message');
      const iconEl = document.getElementById('custom-dialog-icon');
      const inputWrap = document.getElementById('custom-dialog-input-wrap');
      const btnCancel = document.getElementById('custom-dialog-cancel');
      const btnConfirm = document.getElementById('custom-dialog-confirm');

      if (inputWrap) inputWrap.classList.add('hidden');

      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;

      const iconSvgs = {
        error: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        warning: '<svg viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
        success: '<svg viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
      };

      const iconClass = type === 'error' ? 'danger' : (type === 'warning' ? 'warning' : (type === 'success' ? 'success' : 'info'));
      if (iconEl) {
        iconEl.className = `custom-dialog-icon ${iconClass}`;
        iconEl.innerHTML = iconSvgs[type] || iconSvgs.info;
      }

      if (btnCancel) btnCancel.style.display = 'none';

      if (btnConfirm) {
        btnConfirm.textContent = okText;
        btnConfirm.className = 'custom-dialog-btn btn-confirm-primary';
      }

      let isResolved = false;
      const finish = () => {
        if (isResolved) return;
        isResolved = true;
        cleanup();
        try { dialog.close(); } catch (_) {}
        resolve();
      };

      const onOk = () => finish();
      const onCancel = (e) => {
        e.preventDefault();
        finish();
      };
      const onBackdropClick = (e) => {
        if (e.target === dialog) {
          finish();
        }
      };

      const cleanup = () => {
        if (btnConfirm) btnConfirm.removeEventListener('click', onOk);
        dialog.removeEventListener('cancel', onCancel);
        dialog.removeEventListener('click', onBackdropClick);
      };

      if (btnConfirm) btnConfirm.addEventListener('click', onOk);
      dialog.addEventListener('cancel', onCancel);
      dialog.addEventListener('click', onBackdropClick);

      try {
        dialog.showModal();
        if (btnConfirm) btnConfirm.focus();
      } catch (err) {
        cleanup();
        window.alert(message);
        resolve();
      }
    });
  }

  function showPromptDialog({
    title = 'Novo Projeto',
    message = 'Informe o nome:',
    placeholder = 'Digite aqui...',
    defaultValue = '',
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    icon = 'folder'
  } = {}) {
    return new Promise((resolve) => {
      const dialog = document.getElementById('custom-app-dialog');
      const inputWrap = document.getElementById('custom-dialog-input-wrap');
      const inputEl = document.getElementById('custom-dialog-input');
      if (!dialog || !inputWrap || !inputEl || typeof dialog.showModal !== 'function') {
        resolve(window.prompt(message, defaultValue));
        return;
      }

      const titleEl = document.getElementById('custom-dialog-title');
      const msgEl = document.getElementById('custom-dialog-message');
      const iconEl = document.getElementById('custom-dialog-icon');
      const btnCancel = document.getElementById('custom-dialog-cancel');
      const btnConfirm = document.getElementById('custom-dialog-confirm');

      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;

      const iconSvgs = {
        folder: '<svg viewBox="0 0 24 24"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><line x1="12" x2="12" y1="11" y2="17"/><line x1="9" x2="15" y1="14" y2="14"/></svg>',
        edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
        image: '<svg viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>'
      };

      if (iconEl) {
        iconEl.className = 'custom-dialog-icon info';
        iconEl.innerHTML = iconSvgs[icon] || iconSvgs.folder;
      }

      inputWrap.classList.remove('hidden');
      inputEl.value = defaultValue || '';
      inputEl.placeholder = placeholder || '';

      if (btnCancel) {
        btnCancel.style.display = 'inline-flex';
        btnCancel.textContent = cancelText;
      }
      if (btnConfirm) {
        btnConfirm.textContent = confirmText;
        btnConfirm.className = 'custom-dialog-btn btn-confirm-primary';
      }

      let isResolved = false;
      const finish = (val) => {
        if (isResolved) return;
        isResolved = true;
        cleanup();
        inputWrap.classList.add('hidden');
        try { dialog.close(); } catch (_) {}
        resolve(val);
      };

      const onConfirm = () => finish(inputEl.value);
      const onCancel = () => finish(null);
      const onKeyDown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          finish(inputEl.value);
        }
      };
      const onNativeCancel = (e) => {
        e.preventDefault();
        finish(null);
      };
      const onBackdropClick = (e) => {
        if (e.target === dialog) finish(null);
      };

      const cleanup = () => {
        if (btnConfirm) btnConfirm.removeEventListener('click', onConfirm);
        if (btnCancel) btnCancel.removeEventListener('click', onCancel);
        inputEl.removeEventListener('keydown', onKeyDown);
        dialog.removeEventListener('cancel', onNativeCancel);
        dialog.removeEventListener('click', onBackdropClick);
      };

      if (btnConfirm) btnConfirm.addEventListener('click', onConfirm);
      if (btnCancel) btnCancel.addEventListener('click', onCancel);
      inputEl.addEventListener('keydown', onKeyDown);
      dialog.addEventListener('cancel', onNativeCancel);
      dialog.addEventListener('click', onBackdropClick);

      try {
        dialog.showModal();
        setTimeout(() => {
          inputEl.focus();
          inputEl.select();
        }, 20);
      } catch (err) {
        cleanup();
        inputWrap.classList.add('hidden');
        resolve(window.prompt(message, defaultValue));
      }
    });
  }

  // ==========================================================================
  // DOCUMENTATION & STARTER DATA CANVAS
  // ==========================================================================
  const DOCS_CANVAS_ID = 'canvas-docs';

  function createDocumentationCanvas() {
    return {
      id: DOCS_CANVAS_ID,
      name: '📖 Guia de Uso',
      type: 'canvas',
      folderId: null,
      isDocs: true,
      nodes: [
        {
          id: 'doc-node-1',
          x: 60,
          y: 110,
          width: 280,
          height: 120,
          noteId: 'n-doc-1',
          title: '1. Segundo Cérebro & Lake',
          text: 'Plataforma analítica unificada ao Obsidian.\nNotas em Markdown + pipelines modulares em DuckDB e S3 com nós conectados no Canvas.',
          color: 'purple'
        },
        {
          id: 'doc-node-2',
          x: 390,
          y: 50,
          width: 280,
          height: 120,
          noteId: 'n-doc-2',
          title: '2. Data Lake & AWS S3',
          text: 'Arraste tabelas .parquet ou .csv da aba lateral "Conexões" para o canvas.\nConfigure o arquivo .env para ler S3 na nuvem com DuckDB.',
          color: 'cyan'
        },
        {
          id: 'doc-node-3',
          x: 720,
          y: 50,
          width: 280,
          height: 120,
          noteId: 'n-doc-3',
          title: '3. Pipelines IA (Ctrl+K)',
          text: 'Aperte Ctrl+K ou use o botão ✨ IA.\nDescreva a transformação e a IA gera scripts SQL modulares (CTEs) e cartões conectados!',
          color: 'yellow'
        },
        {
          id: 'doc-node-4',
          x: 390,
          y: 220,
          width: 280,
          height: 120,
          noteId: 'n-doc-4',
          title: '4. Executar SQL (Play ▶)',
          text: 'Clique no botão Play ▶ do cartão para rodar no DuckDB.\nA gaveta Kaggle exibe prévia instantânea, estatísticas e opções de exportação.',
          color: 'green'
        },
        {
          id: 'doc-node-5',
          x: 720,
          y: 220,
          width: 280,
          height: 120,
          noteId: 'n-doc-5',
          title: '5. dbt & Auditoria',
          text: 'No painel lateral direito, audite versões de esquemas, veja changelog de alterações e gere especificações schema.yml para dbt.',
          color: 'orange'
        }
      ],
      edges: [
        { id: 'doc-edge-1', fromNode: 'doc-node-1', fromSide: 'right', toNode: 'doc-node-2', toSide: 'left' },
        { id: 'doc-edge-2', fromNode: 'doc-node-2', fromSide: 'right', toNode: 'doc-node-3', toSide: 'left' },
        { id: 'doc-edge-3', fromNode: 'doc-node-1', fromSide: 'right', toNode: 'doc-node-4', toSide: 'left' },
        { id: 'doc-edge-4', fromNode: 'doc-node-4', fromSide: 'right', toNode: 'doc-node-5', toSide: 'left' }
      ]
    };
  }

  const DOC_NOTES = [
    {
      id: 'n-doc-1',
      title: '1. Segundo Cérebro & Lake',
      folderId: null,
      content: `# 🌟 Segundo Cérebro & Lakehouse\n\nBem-vindo ao clone moderno do **Obsidian** integrado nativamente ao **DuckDB** e **AWS S3**.\n\n### Como Funciona:\n- **Notas & Canvas:** Você pode manter anotações textuais e fluxos visuais de dados no mesmo ambiente.\n- **Canvas Infinito:** Adicione cartões de texto ou passos SQL modulares e conecte-os com setas Bézier.\n- **Aba Documentação:** Este canvas padrão é mantido como guia de referência rápido para que você sempre saiba como operar todas as funcionalidades da ferramenta.`,
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now()
    },
    {
      id: 'n-doc-2',
      title: '2. Data Lake & AWS S3',
      folderId: null,
      content: `# 🔌 Data Lake & Conexões (DuckDB & S3)\n\nO explorador de **Conexões** no menu lateral esquerdo lista suas pastas e tabelas.\n\n### Recursos:\n- **Pastas Fechadas por Padrão:** O Lake inicia com as pastas recolhidas para manter a visualização limpa.\n- **Arrastar e Soltar:** Arraste qualquer tabela diretamente para o Canvas para criar uma consulta inicial.\n- **Upload Fácil:** Use o botão **+ Upload** no topo da barra para carregar CSV, XLSX ou Parquet.\n- **AWS S3:** Preencha o arquivo \`.env\` na raiz com \`AWS_ACCESS_KEY_ID\`, \`AWS_SECRET_ACCESS_KEY\` e \`AWS_S3_BUCKET\` para consultar arquivos na nuvem.`,
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now()
    },
    {
      id: 'n-doc-3',
      title: '3. Pipelines IA (Ctrl+K)',
      folderId: null,
      content: `# ⚡ Assistente de Pipelines com IA\n\nCrie pipelines de dados completos e inteligentes em segundos:\n\n### Passo a Passo:\n1. Pressione **Ctrl+K** ou clique no botão flutuante **✨ IA**.\n2. Escolha as tabelas de origem que deseja cruzar ou transformar.\n3. Escreva sua instrução em português (ex: *"Cruze vendas com estoque pelo id_prod e filtre itens com estoque baixo"*).\n4. A IA analisa o schema das tabelas e gera a query modular em CTEs (\`WITH step_1 AS ...\`).\n5. Clique em **Confirmar** para criar todos os cartões conectados automaticamente no Canvas!`,
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now()
    },
    {
      id: 'n-doc-4',
      title: '4. Executar SQL (Play ▶)',
      folderId: null,
      content: `# 📊 Execução SQL & Visualizador Kaggle\n\nCada cartão SQL no Canvas pode ser executado individualmente:\n\n### Detalhes:\n- **Botão ▶:** Execute a consulta no motor DuckDB ultrarrápido em milissegundos.\n- **Gaveta Inferior:** Abre uma gaveta moderna estilo Kaggle com paginação rápida, total de linhas e tipos de dados.\n- **Exportar:** Salve os resultados como novas tabelas no Data Lake ou exporte para Parquet / CSV.`,
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now()
    },
    {
      id: 'n-doc-5',
      title: '5. dbt & Auditoria',
      folderId: null,
      content: `# 🛡️ dbt, Changelog & Auditoria de Tabelas\n\nNo painel lateral direito, gerencie a governança dos dados:\n\n### O que você pode fazer:\n- **Changelog Automático:** Rastreia adições, remoções e mudanças de tipos de colunas em cada tabela.\n- **Auditoria de Versões:** Compare a versão atual com snapshots anteriores (*schema drift*).\n- **Exportação dbt:** Gere o arquivo de documentação \`schema.yml\` padrão dbt para suas tabelas com 1 clique!`,
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now()
    }
  ];

  function ensureDocumentationCanvasExists(targetVault) {
    const v = targetVault || state;
    if (!v) return;
    if (!v.canvases) v.canvases = [];
    if (!v.notes) v.notes = [];

    let docCanvas = v.canvases.find(c => c.id === DOCS_CANVAS_ID);
    if (!docCanvas) {
      docCanvas = createDocumentationCanvas();
      v.canvases.unshift(docCanvas);
    }

    DOC_NOTES.forEach(docNote => {
      if (!v.notes.some(n => n.id === docNote.id)) {
        v.notes.push({ ...docNote });
      }
    });
  }

  // ==========================================================================
  // DEFAULT STARTER VAULT DATA
  // ==========================================================================
  const DEFAULT_VAULT = {
    vaultName: 'Meu Cofre (Web)',
    folders: [
      { id: 'f-1', name: 'Projetos', parentId: null },
      { id: 'f-2', name: 'Guias e Dicas', parentId: null }
    ],
    notes: [
      ...DOC_NOTES,
      {
        id: 'n-fluxo-es',
        title: 'entrada1',
        folderId: null,
        content: `# entrada1\n\nConsulta aos dados de eleições do Espírito Santo (es.csv):\n\n\`\`\`sql\nselect * from es\n\`\`\`\n\nReferenciado no canvas [[fluxo]].`,
        createdAt: Date.now() - 3600000 * 25,
        updatedAt: Date.now() - 3600000 * 1
      },
      {
        id: 'n-fluxo-1',
        title: 'conexao_estoque',
        folderId: null,
        content: `# conexao_estoque\n\nConexão com o banco de dados operacional de estoque (PostgreSQL).\n\n\`\`\`sql\nSELECT id, produto_id, quantidade, deposito\nFROM estoque\nWHERE status = 'ativo';\n\`\`\`\n\nReferenciado no canvas [[fluxo]].`,
        createdAt: Date.now() - 3600000 * 20,
        updatedAt: Date.now() - 3600000 * 10
      },
      {
        id: 'n-fluxo-2',
        title: 'conexao_produtos',
        folderId: null,
        content: `# conexao_produtos\n\nConexão com o catálogo mestre de produtos.\n\n\`\`\`sql\nSELECT id, sku, nome_produto, categoria, preco_unitario\nFROM produtos;\n\`\`\`\n\nReferenciado no canvas [[fluxo]].`,
        createdAt: Date.now() - 3600000 * 19,
        updatedAt: Date.now() - 3600000 * 9
      },
      {
        id: 'n-fluxo-3',
        title: 'conexao_vendas',
        folderId: null,
        content: `# conexao_vendas\n\nConexão com o pipeline de faturamento e vendas.\n\n\`\`\`sql\nSELECT id, data_venda, cliente_id, produto_id, quantidade, valor_total\nFROM vendas\nWHERE data_venda >= CURRENT_DATE - INTERVAL '30 days';\n\`\`\`\n\nReferenciado no canvas [[fluxo]].`,
        createdAt: Date.now() - 3600000 * 18,
        updatedAt: Date.now() - 3600000 * 8
      },
      {
        id: 'n-fluxo-4',
        title: 'imput estoque',
        folderId: null,
        content: `# imput estoque\n\n\`\`\`sql\nselect * from estoque\n\`\`\``,
        createdAt: Date.now() - 3600000 * 17,
        updatedAt: Date.now() - 3600000 * 7
      },
      {
        id: 'n-fluxo-5',
        title: 'imput produtos',
        folderId: null,
        content: `# imput produtos\n\n\`\`\`sql\nselect * from produtos\n\`\`\``,
        createdAt: Date.now() - 3600000 * 16,
        updatedAt: Date.now() - 3600000 * 6
      },
      {
        id: 'n-fluxo-6',
        title: 'imput vendas',
        folderId: null,
        content: `# imput vendas\n\n\`\`\`sql\nselect * from vendas\n\`\`\``,
        createdAt: Date.now() - 3600000 * 15,
        updatedAt: Date.now() - 3600000 * 5
      },
      {
        id: 'n-fluxo-7',
        title: 'join',
        folderId: null,
        content: `# join\n\n\`\`\`sql\nSELECT \n  v.data_venda,\n  p.nome_produto,\n  p.categoria,\n  v.quantidade,\n  v.valor_total,\n  e.quantidade as estoque_atual\nFROM vendas v\nJOIN produtos p ON v.produto_id = p.id\nJOIN estoque e ON v.produto_id = e.produto_id;\n\`\`\`\n\nConecta os dados de vendas, estoque e produtos para a [[base final]].`,
        createdAt: Date.now() - 3600000 * 14,
        updatedAt: Date.now() - 3600000 * 4
      },
      {
        id: 'n-1',
        title: 'Bem-vindo ao Obsidian Web',
        folderId: null,
        content: `# Bem-vindo ao Obsidian Web 🧠

O **Obsidian Web** é um clone fiel e moderno do Obsidian, projetado para funcionar 100% diretamente no seu navegador, sem necessidade de servidores externos ou instalação do Electron.

---

### Principais Recursos Implementados

1. **Obsidian Canvas (Whiteboard Infinito)**: Crie quadros visuais com cartões, notas e conexões em curvas bezier! Veja o canvas [[fluxo]].
2. **Visão em Grafo Interativa**: Visualize todas as suas notas como uma rede neural conectada em tempo real com física 2D. Veja a nota [[Visão em Grafo]].
3. **Links Bidirecionais ([[Wikilinks]])**: Conecte ideias facilmente usando colchetes duplos, por exemplo [[Atalhos de Teclado]] ou [[Projetos/Clone Obsidian]].
4. **Painel de Backlinks**: Veja no painel lateral direito todas as outras notas que fazem referência à nota atual!
5. **Quick Switcher (Ctrl+O)**: Navegação ultra rápida entre notas digitando parte do título.
6. **Checklists Interativas**:
   - [x] Desenvolver interface com tema escuro Obsidian
   - [x] Motor de física para visualização em Grafo
   - [x] Recurso de Criar Novo Canvas infinito com fios e cartões
   - [ ] Criar minhas próprias anotações e fluxos hoje!
7. **Organização em Pastas**: Crie pastas e subpastas para organizar suas notas.
8. **Tags Dinâmicas**: Use hashtags como #produtividade, #obsidian e #sql.`,
        createdAt: Date.now() - 3600000 * 24 * 2,
        updatedAt: Date.now() - 3600000 * 4
      },
      {
        id: 'n-2',
        title: 'Visão em Grafo',
        folderId: 'f-2',
        content: `# Visão em Grafo (Graph View) 🕸️

A **Visão em Grafo** transforma seu cofre de notas em uma representação visual do seu cérebro (*Second Brain*).

- Nós representam notas; o tamanho reflete a quantidade de links.
- Linhas representam \`[[Wikilinks]]\`.
- Arraste nós, use o scroll para zoom e clique para navegar até a nota!

Conectado com: [[Bem-vindo ao Obsidian Web]]. #obsidian #grafo`,
        createdAt: Date.now() - 3600000 * 24,
        updatedAt: Date.now() - 3600000 * 2
      },
      {
        id: 'n-3',
        title: 'Atalhos de Teclado',
        folderId: 'f-2',
        content: `# Atalhos de Teclado ⌨️

| Atalho | Ação |
| :--- | :--- |
| \`Ctrl + O\` ou \`Ctrl + K\` | Abrir o **Quick Switcher** para buscar notas |
| \`Ctrl + N\` | Criar uma **Nova Nota** |
| \`Ctrl + G\` | Alternar para a **Visão em Grafo** |
| \`Ctrl + E\` | Alternar entre modo de **Edição** e **Leitura** |
| \`Ctrl + B\` | Recolher ou expandir a **Barra Lateral Esquerda** |
| \`Esc\` | Fechar modais |

#dicas #produtividade`,
        createdAt: Date.now() - 3600000 * 18,
        updatedAt: Date.now() - 3600000 * 1
      }
    ],
    canvases: [
      createDocumentationCanvas(),
      {
        id: 'canvas-fluxo',
        name: 'fluxo',
        type: 'canvas',
        folderId: null,
        nodes: [
          {
            id: 'cnode-1',
            x: 80,
            y: 60,
            width: 260,
            height: 110,
            noteId: 'n-fluxo-6',
            title: 'imput vendas',
            text: 'select * from vendas',
            color: 'default'
          },
          {
            id: 'cnode-2',
            x: 80,
            y: 230,
            width: 260,
            height: 80,
            noteId: 'n-fluxo-4',
            title: 'imput estoque',
            text: 'select * from estoque',
            color: 'default'
          },
          {
            id: 'cnode-3',
            x: 80,
            y: 380,
            width: 260,
            height: 80,
            noteId: 'n-fluxo-5',
            title: 'imput produtos',
            text: 'select * from produtos',
            color: 'default'
          },
          {
            id: 'cnode-4',
            x: 480,
            y: 230,
            width: 240,
            height: 80,
            noteId: 'n-fluxo-7',
            title: 'join',
            text: 'join',
            color: 'default'
          },
          {
            id: 'cnode-5',
            x: 820,
            y: 230,
            width: 240,
            height: 80,
            noteId: 'n-fluxo-8',
            title: 'base final',
            text: 'base final',
            color: 'default'
          }
        ],
        edges: [
          { id: 'cedge-1', fromNode: 'cnode-1', fromSide: 'right', toNode: 'cnode-4', toSide: 'left' },
          { id: 'cedge-2', fromNode: 'cnode-2', fromSide: 'right', toNode: 'cnode-4', toSide: 'left' },
          { id: 'cedge-3', fromNode: 'cnode-3', fromSide: 'right', toNode: 'cnode-4', toSide: 'left' },
          { id: 'cedge-4', fromNode: 'cnode-4', fromSide: 'right', toNode: 'cnode-5', toSide: 'left' }
        ]
      }
    ],
    activeTabId: DOCS_CANVAS_ID,
    activeNoteId: 'n-1',
    activeCanvasId: DOCS_CANVAS_ID,
    openTabs: [DOCS_CANVAS_ID, 'canvas-fluxo', 'n-1'],
    savedJobs: [],
    schedules: [],
    viewMode: 'split' // 'split' | 'edit' | 'reading'
  };

  // ==========================================================================
  // STATE MANAGEMENT
  // ==========================================================================
  const STORAGE_KEY = 'obsidian_web_vault_v2';
  const DEFAULT_CARD_WIDTH = 260;
  const DEFAULT_CARD_HEIGHT = 110;
  const EXPANDED_CARD_WIDTH = 480;
  const EXPANDED_CARD_HEIGHT = 260;
  let state = loadVault();

  function loadVault() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.notes) && parsed.notes.length > 0) {
          if (!parsed.savedJobs || !Array.isArray(parsed.savedJobs)) {
            parsed.savedJobs = [];
          }
          if (!parsed.schedules || !Array.isArray(parsed.schedules)) {
            parsed.schedules = [];
          }
          if (!parsed.canvases || parsed.canvases.length === 0) {
            parsed.canvases = DEFAULT_VAULT.canvases;
          }
          if (!parsed.folders) {
            parsed.folders = DEFAULT_VAULT.folders;
          }
          parsed.canvases.forEach(c => {
            if (c.folderId === undefined) c.folderId = null;
          });
          parsed.notes.forEach(n => {
            if (n.folderId === undefined) n.folderId = null;
          });
          if (!parsed.notes.some(n => n.title === 'entrada1')) {
            parsed.notes.unshift({
              id: 'n-fluxo-es',
              title: 'entrada1',
              folderId: null,
              content: `# entrada1\n\nConsulta aos dados de eleições do Espírito Santo (es.csv):\n\n\`\`\`sql\nselect * from es\n\`\`\`\n\nReferenciado no canvas [[fluxo]].`,
              createdAt: Date.now() - 3600000 * 25,
              updatedAt: Date.now() - 3600000 * 1
            });
          }

          // Auto-link or auto-create notes for canvas nodes, and keep live content synchronized
          parsed.canvases.forEach(c => {
            if (Array.isArray(c.nodes)) {
              c.nodes.forEach(node => {
                let note = null;
                if (node.noteId) {
                  note = parsed.notes.find(n => n.id === node.noteId);
                }
                if (!note && node.title && node.title.trim()) {
                  const match = parsed.notes.find(n => n.title.trim().toLowerCase() === node.title.trim().toLowerCase());
                  if (match) {
                    node.noteId = match.id;
                    note = match;
                  }
                }
                if (!note) {
                  const t = (node.title && node.title.trim()) || 'Nova nota';
                  const raw = node.text || '';
                  const content = raw.startsWith('#')
                    ? raw
                    : (raw ? `# ${t}\n\n\`\`\`sql\n${raw}\n\`\`\`` : `# ${t}\n\n`);
                  const newNote = {
                    id: `n-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
                    title: t,
                    folderId: c.folderId || null,
                    canvasId: c.id,
                    content: content,
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                  };
                  parsed.notes.push(newNote);
                  node.noteId = newNote.id;
                  node.title = t;
                  note = newNote;
                }
                if (note) {
                  note.canvasId = c.id;
                  if (c.folderId && !note.folderId) note.folderId = c.folderId;
                  node.title = note.title;
                  const sqlMatch = (note.content || '').match(/```(?:sql)?\s*[\r\n]+([\s\S]*?)[\r\n]+```/i);
                  if (sqlMatch && sqlMatch[1] && sqlMatch[1].trim()) {
                    node.text = sqlMatch[1].trim();
                  }
                }
                // Normalize card dimensions to standard uniform size
                node.width = DEFAULT_CARD_WIDTH;
                node.height = DEFAULT_CARD_HEIGHT;
                delete node._tempEditWidth;
                delete node._tempEditHeight;
              });
            }
          });
          ensureDocumentationCanvasExists(parsed);
          if (!parsed.openTabs || parsed.openTabs.length === 0) {
            parsed.openTabs = [DOCS_CANVAS_ID];
          }
          if (!parsed.activeTabId || (!parsed.canvases.some(c => c.id === parsed.activeTabId) && !parsed.notes.some(n => n.id === parsed.activeTabId))) {
            parsed.activeTabId = parsed.openTabs[0] || DOCS_CANVAS_ID;
          }
          if (!parsed.activeCanvasId || !parsed.canvases.some(c => c.id === parsed.activeCanvasId)) {
            parsed.activeCanvasId = DOCS_CANVAS_ID;
          }
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Erro ao carregar dados do LocalStorage, usando padrão:', e);
    }
    return JSON.parse(JSON.stringify(DEFAULT_VAULT));
  }

  function saveVault() {
    try {
      if (state && state.canvases && Array.isArray(state.canvases)) {
        state.canvases.forEach(c => {
          if (c && Array.isArray(c.nodes)) {
            c.nodes.forEach(n => {
              n.width = DEFAULT_CARD_WIDTH;
              n.height = DEFAULT_CARD_HEIGHT;
              delete n._tempEditWidth;
              delete n._tempEditHeight;
            });
          }
        });
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      showSaveIndicator();
    } catch (e) {
      console.error('Erro ao salvar cofre:', e);
    }
  }

  let saveTimer = null;
  function triggerAutoSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveVault();
      updateBacklinks();
      renderGraph();
    }, 400);
  }

  function showSaveIndicator() {
    const el = document.getElementById('save-status');
    const cEl = document.getElementById('canvas-save-status');
    [el, cEl].forEach(indicator => {
      if (indicator) {
        indicator.textContent = 'Salvo';
        indicator.style.color = '#4ade80';
        setTimeout(() => {
          indicator.style.color = '';
        }, 1500);
      }
    });
  }

  // ==========================================================================
  // DOM ELEMENTS
  // ==========================================================================
  const DOM = {
    // Layout
    sidebarLeft: document.getElementById('sidebar-left'),
    sidebarRight: document.getElementById('sidebar-right'),
    toggleLeftSidebar: document.getElementById('toggle-left-sidebar'),
    toggleRightSidebar: document.getElementById('toggle-right-sidebar'),
    paneContainer: document.getElementById('pane-container'),
    viewModeToggle: document.getElementById('view-mode-toggle'),
    layoutSplitToggle: document.getElementById('layout-split-toggle'),
    tabsContainer: document.getElementById('tabs-container'),
    editorWorkspace: document.getElementById('editor-workspace'),
    graphWorkspace: document.getElementById('graph-workspace'),
    canvasWorkspace: document.getElementById('canvas-workspace'),
    
    // Editor & Preview
    noteTitleInput: document.getElementById('note-title-input'),
    markdownInput: document.getElementById('markdown-input'),
    previewContent: document.getElementById('preview-content'),
    currentNoteTitle: document.getElementById('current-note-title'),
    noteBreadcrumbs: document.getElementById('note-breadcrumbs'),
    btnDeleteNote: document.getElementById('btn-delete-note'),
    
    // File Explorer & Left Tabs
    leftTabFiles: document.getElementById('left-tab-files'),
    leftTabLake: document.getElementById('left-tab-lake'),
    paneFiles: document.getElementById('pane-files'),
    paneLake: document.getElementById('pane-lake'),
    ribbonLake: document.getElementById('ribbon-lake'),
    btnRefreshLake: document.getElementById('btn-refresh-lake'),
    btnNewLakeFolder: document.getElementById('btn-new-lake-folder'),
    btnUploadLakeData: document.getElementById('btn-upload-lake-data'),
    btnSaveLakeView: document.getElementById('btn-save-lake-view'),

    // Lake Modals
    modalNewLakeFolder: document.getElementById('modal-new-lake-folder'),
    btnCloseNewFolderModal: document.getElementById('btn-close-new-folder-modal'),
    btnCancelNewFolder: document.getElementById('btn-cancel-new-folder'),
    btnSubmitNewFolder: document.getElementById('btn-submit-new-folder'),
    inputNewFolderName: document.getElementById('input-new-folder-name'),

    modalUploadLakeData: document.getElementById('modal-upload-lake-data'),
    btnCloseUploadModal: document.getElementById('btn-close-upload-modal'),
    btnCancelUpload: document.getElementById('btn-cancel-upload'),
    btnSubmitUpload: document.getElementById('btn-submit-upload'),
    lakeUploadDropzone: document.getElementById('lake-upload-dropzone'),
    lakeFileInput: document.getElementById('lake-file-input'),
    selectUploadFolder: document.getElementById('select-upload-folder'),
    inputUploadTableName: document.getElementById('input-upload-table-name'),
    checkCompressParquet: document.getElementById('check-compress-parquet'),
    lakeUploadProgressWrap: document.getElementById('lake-upload-progress-wrap'),
    lakeUploadStatusText: document.getElementById('lake-upload-status-text'),
    lakeUploadProgressFill: document.getElementById('lake-upload-progress-fill'),
    lakeSelectedFileInfo: document.getElementById('lake-selected-file-info'),
    lakeFileNameDisplay: document.getElementById('lake-file-name-display'),
    lakeFileSizeDisplay: document.getElementById('lake-file-size-display'),

    modalSaveResultLake: document.getElementById('modal-save-result-lake'),
    btnCloseSaveResultModal: document.getElementById('btn-close-save-result-modal'),
    btnCancelSaveResult: document.getElementById('btn-cancel-save-result'),
    btnSubmitSaveResult: document.getElementById('btn-submit-save-result'),
    btnSaveJobOnly: document.getElementById('btn-save-job-only'),
    selectSaveResultFolder: document.getElementById('select-save-result-folder'),
    inputSaveJobName: document.getElementById('input-save-job-name'),
    inputSaveResultName: document.getElementById('input-save-result-name'),
    groupJobMergeKey: document.getElementById('group-job-merge-key'),
    inputJobMergeKey: document.getElementById('input-job-merge-key'),
    lakeSaveStatsPreview: document.getElementById('lake-save-stats-preview'),
    lakeSavePreviewText: document.getElementById('lake-save-preview-text'),
    modalJobHeading: document.getElementById('modal-job-heading'),

    // AI Pipeline Assistant (Text-to-Pipeline)
    modalAiPipeline: document.getElementById('modal-ai-pipeline'),
    btnOpenAiPipeline: document.getElementById('btn-open-ai-pipeline'),
    btnFloatingRobot: document.getElementById('btn-floating-robot'),
    btnBarAiRobot: document.getElementById('btn-bar-ai-robot'),
    btnCloseAiModal: document.getElementById('btn-close-ai-modal'),
    btnCancelAi: document.getElementById('btn-cancel-ai'),
    btnToggleAiSettings: document.getElementById('btn-toggle-ai-settings'),
    aiSettingsPanel: document.getElementById('ai-settings-panel'),
    aiConfigProvider: document.getElementById('ai-config-provider'),
    aiConfigModel: document.getElementById('ai-config-model'),
    aiConfigKey: document.getElementById('ai-config-key'),
    btnToggleKeyVisibility: document.getElementById('btn-toggle-key-visibility'),
    aiConfigBaseurl: document.getElementById('ai-config-baseurl'),
    aiGroupBaseurl: document.getElementById('ai-group-baseurl'),
    btnSaveAiSettings: document.getElementById('btn-save-ai-settings'),
    aiSettingsSaveFeedback: document.getElementById('ai-settings-save-feedback'),
    aiSelectFolder: document.getElementById('ai-select-folder'),
    aiFolderTablesList: document.getElementById('ai-folder-tables-list'),
    aiInputPrompt: document.getElementById('ai-input-prompt'),
    btnSwitchPasteSql: document.getElementById('btn-switch-paste-sql'),
    aiGenerationStatus: document.getElementById('ai-generation-status'),
    aiStatusText: document.getElementById('ai-status-text'),
    btnRunAiGenerate: document.getElementById('btn-run-ai-generate'),
    aiStepPromptContainer: document.getElementById('ai-step-prompt-container'),
    aiStepPreviewContainer: document.getElementById('ai-step-preview-container'),
    aiFooterPrompt: document.getElementById('ai-footer-prompt'),
    aiFooterPreview: document.getElementById('ai-footer-preview'),
    aiSqlPreview: document.getElementById('ai-sql-preview'),
    btnAiBackPrompt: document.getElementById('btn-ai-back-prompt'),
    btnAiConfirmCards: document.getElementById('btn-ai-confirm-cards'),

    lakeSearchInput: document.getElementById('lake-search-input'),
    lakeTree: document.getElementById('lake-tree'),
    fileTree: document.getElementById('file-tree'),
    fileSearchInput: document.getElementById('file-search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    btnNewNote: document.getElementById('btn-new-note'),
    btnNewCanvas: document.getElementById('btn-new-canvas'),
    btnNewFolder: document.getElementById('btn-new-folder'),
    btnCollapseAll: document.getElementById('btn-collapse-all'),
    
    // Ribbon
    ribbonNewNote: document.getElementById('ribbon-new-note'),
    ribbonNewCanvas: document.getElementById('ribbon-new-canvas'),
    ribbonQuickSwitcher: document.getElementById('ribbon-quick-switcher'),
    ribbonGraphView: document.getElementById('ribbon-graph-view'),
    ribbonDailyNote: document.getElementById('ribbon-daily-note'),
    ribbonExportVault: document.getElementById('ribbon-export-vault'),
    ribbonSettings: document.getElementById('ribbon-settings'),
    btnOpenGraphTab: document.getElementById('btn-open-graph-tab'),
    btnCloseGraph: document.getElementById('btn-close-graph'),

    // Canvas Workspace Elements
    canvasCurrentTitle: document.getElementById('canvas-current-title'),
    canvasViewport: document.getElementById('canvas-viewport'),
    canvasStage: document.getElementById('canvas-stage'),
    canvasSvg: document.getElementById('canvas-svg'),
    canvasEdgesGroup: document.getElementById('canvas-edges-group'),
    canvasTempEdge: document.getElementById('canvas-temp-edge'),
    canvasCards: document.getElementById('canvas-cards'),
    btnCanvasBack: document.getElementById('btn-canvas-back'),
    btnCanvasForward: document.getElementById('btn-canvas-forward'),
    btnDeleteCanvas: document.getElementById('btn-delete-canvas'),

    // Canvas SQL View & Query Runner
    btnViewSql: document.getElementById('btn-view-sql'),
    btnRunSql: document.getElementById('btn-run-sql'),
    btnRunLoadJob: document.getElementById('btn-run-load-job'),
    btnCanvasDestinationBadge: document.getElementById('btn-canvas-destination-badge'),
    canvasDestLabel: document.getElementById('canvas-dest-label'),
    sqlViewModal: document.getElementById('sql-view-modal'),
    sqlViewCode: document.getElementById('sql-view-code'),
    sqlTargetStepTag: document.getElementById('sql-target-step-tag'),
    sqlStepsCountTag: document.getElementById('sql-steps-count-tag'),
    btnCloseSqlModal: document.getElementById('btn-close-sql-modal'),
    btnModalCancel: document.getElementById('btn-modal-cancel'),
    btnCopySql: document.getElementById('btn-copy-sql'),
    copySqlText: document.getElementById('copy-sql-text'),
    btnModalRunSql: document.getElementById('btn-modal-run-sql'),

    // Canvas Data Results Drawer
    canvasDataDrawer: document.getElementById('canvas-data-drawer'),
    drawerTitleText: document.getElementById('drawer-title-text'),
    drawerStats: document.getElementById('drawer-stats'),
    drawerTime: document.getElementById('drawer-time'),
    drawerJobPrompt: document.getElementById('drawer-job-prompt'),
    btnDrawerConfigureJob: document.getElementById('btn-drawer-configure-job'),
    btnDismissJobPrompt: document.getElementById('btn-dismiss-job-prompt'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnToggleDrawerSize: document.getElementById('btn-toggle-drawer-size'),
    btnCloseDrawer: document.getElementById('btn-close-drawer'),
    drawerLoader: document.getElementById('drawer-loader'),
    drawerError: document.getElementById('drawer-error'),
    drawerErrorText: document.getElementById('drawer-error-text'),
    drawerTableWrapper: document.getElementById('drawer-table-wrapper'),
    drawerTable: document.getElementById('drawer-table'),
    dataTableHead: document.getElementById('data-table-head'),
    dataTableBody: document.getElementById('data-table-body'),
    drawerEmpty: document.getElementById('drawer-empty'),
    btnFirstPage: document.getElementById('btn-first-page'),
    btnPrevPage: document.getElementById('btn-prev-page'),
    btnNextPage: document.getElementById('btn-next-page'),
    btnLastPage: document.getElementById('btn-last-page'),
    drawerPageInfo: document.getElementById('drawer-page-info'),
    
    // Canvas Bottom Bar
    btnAddTextCard: document.getElementById('btn-add-text-card'),
    btnAddNoteCard: document.getElementById('btn-add-note-card'),
    btnAddMediaCard: document.getElementById('btn-add-media-card'),

    // Canvas Right Controls
    btnCanvasZoomIn: document.getElementById('btn-canvas-zoom-in'),
    btnCanvasZoomReset: document.getElementById('btn-canvas-zoom-reset'),
    btnCanvasZoomOut: document.getElementById('btn-canvas-zoom-out'),
    btnCanvasUndo: document.getElementById('btn-canvas-undo'),
    btnCanvasFit: document.getElementById('btn-canvas-fit'),

    // Modals
    selectNoteModal: document.getElementById('select-note-modal'),
    selectNoteInput: document.getElementById('select-note-input'),
    selectNoteResults: document.getElementById('select-note-results'),
    closeSelectNoteModal: document.getElementById('close-select-note-modal'),

    // Context Menu & Move Modal
    contextMenu: document.getElementById('obsidian-context-menu'),
    moveFileModal: document.getElementById('move-file-modal'),
    moveFileInput: document.getElementById('move-file-input'),
    moveFileResults: document.getElementById('move-file-results'),
    closeMoveFileModal: document.getElementById('close-move-file-modal'),

    // Graph
    graphCanvas: document.getElementById('graph-canvas'),
    graphCanvasContainer: document.getElementById('graph-canvas-container'),
    graphTooltip: document.getElementById('graph-tooltip'),
    graphSearch: document.getElementById('graph-search'),
    btnResetZoom: document.getElementById('btn-reset-zoom'),
    btnToggleParticles: document.getElementById('btn-toggle-particles'),
    graphFilterTabs: document.getElementById('graph-filter-tabs'),
    graphNodeCount: document.getElementById('graph-node-count'),

    // Status bar
    statusWordCount: document.getElementById('status-word-count'),
    statusCharCount: document.getElementById('status-char-count'),
    statusLinkCount: document.getElementById('status-link-count'),
    statusModeLabel: document.getElementById('status-mode-label'),

    // Right Sidebar (Jobs, dbt & Table Management)
    jobsCount: document.getElementById('jobs-count'),
    dbtJobsList: document.getElementById('dbt-jobs-list'),
    inputSearchJobs: document.getElementById('input-search-jobs'),
    btnQuickNewJob: document.getElementById('btn-quick-new-job'),
    changesCount: document.getElementById('changes-count'),
    dbtChangesList: document.getElementById('dbt-changes-list'),
    inputSearchChanges: document.getElementById('input-search-changes'),
    btnClearChangelog: document.getElementById('btn-clear-changelog'),
    selectAuditTable: document.getElementById('select-audit-table'),
    btnRefreshVersions: document.getElementById('btn-refresh-versions'),
    dbtVersionOverview: document.getElementById('dbt-version-overview'),
    dbtDiffSection: document.getElementById('dbt-diff-section'),
    dbtDiffStatusBadge: document.getElementById('dbt-diff-status-badge'),
    dbtDiffContent: document.getElementById('dbt-diff-content'),
    dbtVersionsList: document.getElementById('dbt-versions-list'),
    selectDbtModel: document.getElementById('select-dbt-model'),
    dbtModelCard: document.getElementById('dbt-model-card'),
    dbtModelTitle: document.getElementById('dbt-model-title'),
    dbtModelStats: document.getElementById('dbt-model-stats'),
    dbtColumnsTbody: document.getElementById('dbt-columns-tbody'),
    btnCopyDbtYaml: document.getElementById('btn-copy-dbt-yaml'),
    dbtYamlCode: document.getElementById('dbt-yaml-code'),
    dbtModelEmpty: document.getElementById('dbt-model-empty'),

    // Modal Export Job
    modalExportJob: document.getElementById('modal-export-job'),
    btnCloseExportModal: document.getElementById('btn-close-export-modal'),
    btnCloseExportJob: document.getElementById('btn-close-export-job'),
    exportModalTitle: document.getElementById('export-modal-title'),
    codeExportWindows: document.getElementById('code-export-windows'),
    codeExportLinux: document.getElementById('code-export-linux'),
    codeExportLambda: document.getElementById('code-export-lambda'),
    codeExportStep: document.getElementById('code-export-step'),
    btnDownloadBat: document.getElementById('btn-download-bat'),
    btnDownloadSql: document.getElementById('btn-download-sql'),
    btnDownloadSh: document.getElementById('btn-download-sh'),
    btnDownloadPy: document.getElementById('btn-download-py'),
    btnCopyWindows: document.getElementById('btn-copy-windows'),
    btnCopyLinux: document.getElementById('btn-copy-linux'),
    btnCopyLambda: document.getElementById('btn-copy-lambda'),
    btnCopyStep: document.getElementById('btn-copy-step'),

    // Modal Job Scheduler
    modalJobScheduler: document.getElementById('modal-job-scheduler'),
    btnCloseSchedulerModal: document.getElementById('btn-close-scheduler-modal'),
    btnCloseSchedulerFooter: document.getElementById('btn-close-scheduler-footer'),
    selectSchedulerJob: document.getElementById('select-scheduler-job'),
    schedInfoName: document.getElementById('sched-info-name'),
    schedInfoDetail: document.getElementById('sched-info-detail'),
    selectSchedulerFrequency: document.getElementById('select-scheduler-frequency'),
    schedulerTimeRow: document.getElementById('scheduler-time-row'),
    inputSchedulerTime: document.getElementById('input-scheduler-time'),
    schedulerDayWrap: document.getElementById('scheduler-day-wrap'),
    selectSchedulerDay: document.getElementById('select-scheduler-day'),
    schedulerCustomCronWrap: document.getElementById('scheduler-custom-cron-wrap'),
    inputSchedulerCustomCron: document.getElementById('input-scheduler-custom-cron'),
    schedulerCronSummaryText: document.getElementById('scheduler-cron-summary-text'),
    btnSubmitCreateSchedule: document.getElementById('btn-submit-create-schedule'),
    schedulesCount: document.getElementById('schedules-count'),
    scheduledJobsList: document.getElementById('scheduled-jobs-list'),
    btnOpenJobsFolder: document.getElementById('btn-open-jobs-folder'),

    // Quick Switcher & Settings
    quickSwitcherModal: document.getElementById('quick-switcher-modal'),
    switcherInput: document.getElementById('switcher-input'),
    switcherResults: document.getElementById('switcher-results'),
    quickSwitcherBtn: document.getElementById('quick-switcher-btn'),
    settingsModal: document.getElementById('settings-modal'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnResetVault: document.getElementById('btn-reset-vault')
  };

  // ==========================================================================
  // HELPERS & UTILITIES
  // ==========================================================================
  function generateId(prefix = 'id') {
    return prefix + '-' + Math.random().toString(36).substring(2, 9);
  }

  function getActiveNote() {
    return state.notes.find(n => n.id === state.activeNoteId) || state.notes[0];
  }

  function getActiveCanvas() {
    return (state.canvases && state.canvases.find(c => c.id === state.activeCanvasId)) || (state.canvases && state.canvases[0]);
  }

  function getNoteByTitle(title) {
    if (!title) return null;
    const cleanTitle = title.trim().toLowerCase();
    return state.notes.find(n => {
      const nTitle = n.title.trim().toLowerCase();
      if (nTitle === cleanTitle) return true;
      if (cleanTitle.includes('/')) {
        const parts = cleanTitle.split('/');
        const namePart = parts[parts.length - 1];
        return nTitle === namePart;
      }
      return false;
    });
  }

  function getFolderById(id) {
    return state.folders.find(f => f.id === id);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // ==========================================================================
  // MARKDOWN ENGINE (Custom High-Fidelity Parser with [[Wikilinks]] & Tags)
  // ==========================================================================
  function renderMarkdown(md) {
    if (!md) return '<p class="empty-hint">Nota vazia. Comece a escrever...</p>';

    let lines = md.split('\n');
    let html = '';
    let inCodeBlock = false;
    let codeLanguage = '';
    let codeContent = '';
    let inTable = false;
    let tableHtml = '';

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];

      // Code blocks (```lang)
      if (line.startsWith('```')) {
        if (!inCodeBlock) {
          inCodeBlock = true;
          codeLanguage = line.slice(3).trim();
          codeContent = '';
          continue;
        } else {
          inCodeBlock = false;
          html += `<pre><code class="lang-${escapeHtml(codeLanguage)}">${escapeHtml(codeContent.trim())}</code></pre>`;
          continue;
        }
      }

      if (inCodeBlock) {
        codeContent += line + '\n';
        continue;
      }

      // Horizontal Rules
      if (/^(\*\*\*|---|___)$/.test(line.trim())) {
        html += '<hr style="border:none;border-top:1px solid var(--border-color);margin:1.5em 0;" />';
        continue;
      }

      // Checklists: - [ ] or - [x]
      const taskMatch = line.match(/^(\s*)-\s\[([ xX])\]\s(.*)$/);
      if (taskMatch) {
        const isChecked = taskMatch[2].toLowerCase() === 'x';
        const taskText = parseInlineMarkdown(taskMatch[3]);
        html += `<li class="task-item" data-line-index="${i}">
          <input type="checkbox" class="task-checkbox" ${isChecked ? 'checked' : ''} data-line-num="${i}">
          <span class="${isChecked ? 'task-done' : ''}">${taskText}</span>
        </li>`;
        continue;
      }

      // Headings
      if (line.startsWith('# ')) {
        html += `<h1>${parseInlineMarkdown(line.slice(2))}</h1>`;
        continue;
      } else if (line.startsWith('## ')) {
        html += `<h2>${parseInlineMarkdown(line.slice(3))}</h2>`;
        continue;
      } else if (line.startsWith('### ')) {
        html += `<h3>${parseInlineMarkdown(line.slice(4))}</h3>`;
        continue;
      } else if (line.startsWith('#### ')) {
        html += `<h4>${parseInlineMarkdown(line.slice(5))}</h4>`;
        continue;
      }

      // Blockquotes
      if (line.startsWith('> ')) {
        html += `<blockquote>${parseInlineMarkdown(line.slice(2))}</blockquote>`;
        continue;
      }

      // Tables
      if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
        if (!inTable) {
          inTable = true;
          tableHtml = '<table>';
          const cells = line.split('|').slice(1, -1);
          tableHtml += '<thead><tr>' + cells.map(c => `<th>${parseInlineMarkdown(c.trim())}</th>`).join('') + '</tr></thead><tbody>';
          if (lines[i + 1] && lines[i + 1].includes('---')) {
            i++;
          }
          continue;
        } else {
          const cells = line.split('|').slice(1, -1);
          tableHtml += '<tr>' + cells.map(c => `<td>${parseInlineMarkdown(c.trim())}</td>`).join('') + '</tr>';
          continue;
        }
      } else if (inTable) {
        inTable = false;
        tableHtml += '</tbody></table>';
        html += tableHtml;
      }

      // Bullet lists
      if (line.match(/^(\s*)[-*+]\s(.*)$/)) {
        html += `<ul><li>${parseInlineMarkdown(line.replace(/^(\s*)[-*+]\s/, ''))}</li></ul>`;
        continue;
      }

      // Numbered lists
      if (line.match(/^(\s*)\d+\.\s(.*)$/)) {
        html += `<ol><li>${parseInlineMarkdown(line.replace(/^(\s*)\d+\.\s/, ''))}</li></ol>`;
        continue;
      }

      if (line.trim() === '') continue;

      html += `<p>${parseInlineMarkdown(line)}</p>`;
    }

    if (inTable) {
      tableHtml += '</tbody></table>';
      html += tableHtml;
    }

    return html;
  }

  function parseInlineMarkdown(text) {
    if (!text) return '';
    let parsed = escapeHtml(text);
    parsed = parsed.replace(/`([^`]+)`/g, '<code>$1</code>');
    parsed = parsed.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    parsed = parsed.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    parsed = parsed.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    parsed = parsed.replace(/_([^_]+)_/g, '<em>$1</em>');
    parsed = parsed.replace(/~~([^~]+)~~/g, '<del>$1</del>');

    // [[Wikilinks]] -> note navigation or canvas
    parsed = parsed.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (match, target, alias) => {
      const displayText = alias ? alias.trim() : target.trim();
      const targetNote = target.trim();
      return `<span class="wikilink" data-target="${escapeHtml(targetNote)}">${displayText}</span>`;
    });

    // #tags
    parsed = parsed.replace(/(^|\s)#([a-zA-Z0-9_\-\u00C0-\u017F]+)/g, (match, prefix, tag) => {
      return `${prefix}<span class="tag-badge" data-tag="${escapeHtml(tag)}">#${tag}</span>`;
    });

    parsed = parsed.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:var(--accent);text-decoration:underline;">$1</a>');

    return parsed;
  }

  function extractWikilinks(content) {
    if (!content) return [];
    const regex = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
    const links = [];
    let match;
    while ((match = regex.exec(content)) !== null) {
      const link = match[1].trim();
      if (link && !links.includes(link)) {
        links.push(link);
      }
    }
    return links;
  }

  function extractTags(content) {
    if (!content) return [];
    const regex = /(?:^|\s)#([a-zA-Z0-9_\-\u00C0-\u017F]+)/g;
    const tags = [];
    let match;
    while ((match = regex.exec(content)) !== null) {
      const tag = match[1].trim();
      if (tag && !tags.includes(tag)) {
        tags.push(tag);
      }
    }
    return tags;
  }

  // ==========================================================================
  // NOTE & TAB MANAGEMENT
  // ==========================================================================
  function openNote(noteId) {
    if (activeEditingCardNodeId) {
      collapseExpandedCard(false);
    }
    const note = state.notes.find(n => n.id === noteId);
    if (!note) return;

    state.activeNoteId = note.id;
    state.activeTabId = note.id;

    if (!state.openTabs.includes(note.id)) {
      state.openTabs.push(note.id);
    }

    // Show Editor, Hide Canvas & Graph
    DOM.graphWorkspace.classList.add('hidden');
    DOM.canvasWorkspace.classList.add('hidden');
    DOM.editorWorkspace.classList.remove('hidden');

    loadNoteToEditor(note);
    renderTabs();
    renderFileTree();
    updateBacklinks();
    updateStatusBar();
    saveVault();
  }

  function loadNoteToEditor(note) {
    DOM.noteTitleInput.value = note.title;
    DOM.markdownInput.value = note.content;
    DOM.currentNoteTitle.textContent = note.title;
    updateBreadcrumbs(note);
    DOM.previewContent.innerHTML = renderMarkdown(note.content);
  }

  function updateBreadcrumbs(note) {
    let folderPath = 'Meu Cofre';
    if (note.folderId) {
      const folder = getFolderById(note.folderId);
      if (folder) folderPath += ' / ' + folder.name;
    }
    DOM.noteBreadcrumbs.innerHTML = `
      <span class="crumb">${folderPath}</span>
      <span class="crumb-separator">/</span>
      <span class="crumb active">${escapeHtml(note.title)}</span>
    `;
  }

  function closeTab(tabId, e) {
    if (e) e.stopPropagation();
    const idx = state.openTabs.indexOf(tabId);
    if (idx === -1) return;

    // If closing the documentation canvas when it's the only tab open, keep it open
    if (tabId === DOCS_CANVAS_ID && state.openTabs.length === 1) {
      showToast('📖 Guia de Uso fixado como documentação padrão.');
      return;
    }

    state.openTabs.splice(idx, 1);

    if (state.openTabs.length === 0) {
      // All user tabs were closed! Always fall back to the Documentation Canvas
      ensureDocumentationCanvasExists();
      openCanvas(DOCS_CANVAS_ID);
      return;
    }

    if (state.activeTabId === tabId) {
      const nextId = state.openTabs[Math.max(0, idx - 1)];
      switchToTab(nextId);
    } else {
      renderTabs();
      saveVault();
    }
  }

  function switchToTab(id) {
    const isCanvas = state.canvases && state.canvases.some(c => c.id === id);
    if (isCanvas) {
      openCanvas(id);
    } else {
      openNote(id);
    }
  }

  function createNewNote(folderId = null, title = null) {
    let baseTitle = title || 'Sem título';
    let count = 1;
    let finalTitle = baseTitle;

    while (state.notes.some(n => n.title.toLowerCase() === finalTitle.toLowerCase())) {
      finalTitle = `${baseTitle} ${count++}`;
    }

    const newNote = {
      id: generateId('note'),
      title: finalTitle,
      folderId: folderId,
      content: `# ${finalTitle}\n\n`,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    state.notes.push(newNote);
    openNote(newNote.id);
  }

  async function createNewFolder() {
    const name = await showPromptDialog({
      title: 'Novo Projeto',
      message: 'Informe o nome do novo projeto para organizar seus scripts e fluxos:',
      placeholder: 'Ex: vendas_comercial',
      confirmText: 'Criar Projeto',
      icon: 'folder'
    });
    if (!name || !name.trim()) return;

    const newFolder = {
      id: generateId('folder'),
      name: name.trim(),
      parentId: null
    };

    state.folders.push(newFolder);
    renderFileTree();
    saveVault();
  }

  async function deleteCurrentNote() {
    const note = getActiveNote();
    if (!note) return;

    const ok = await showConfirmDialog({
      title: 'Excluir Nota',
      message: `Tem certeza que deseja excluir a nota "${note.title}"?`,
      confirmText: 'Excluir Nota',
      cancelText: 'Cancelar',
      danger: true,
      icon: 'trash'
    });

    if (ok) {
      state.notes = state.notes.filter(n => n.id !== note.id);
      state.openTabs = state.openTabs.filter(id => id !== note.id);

      if (state.notes.length === 0) {
        ensureDocumentationCanvasExists();
        openCanvas(DOCS_CANVAS_ID);
      } else {
        openNote(state.notes[0].id);
      }
      saveVault();
      renderTabs();
      renderFileTree();
    }
  }

  // ==========================================================================
  // OBSIDIAN CANVAS MANAGEMENT (.canvas)
  // ==========================================================================
  let canvasTransform = { x: 80, y: 80, k: 1 };
  let isCanvasPanning = false;
  let canvasPanStart = { x: 0, y: 0 };
  let activeDraggingNode = null;
  let dragNodeOffset = { x: 0, y: 0 };
  let activeResizingNode = null;
  let resizeStart = { x: 0, y: 0, w: 0, h: 0 };
  let connectingState = null; // { fromNodeId, fromSide, startX, startY }
  let selectedCanvasEdgeId = null;
  let selectedCanvasNodeId = null;
  let activeColorPopoverNodeId = null;
  let activeEditingCardNodeId = null;

  // Synchronize canvas nodes with vault notes, creating notes if missing
  function ensureCanvasNodesHaveNotes(canvas) {
    if (!canvas || !Array.isArray(canvas.nodes)) return false;
    let modified = false;

    canvas.nodes.forEach(node => {
      let linkedNote = null;
      if (node.noteId) {
        linkedNote = state.notes.find(n => n.id === node.noteId);
      }

      if (!linkedNote && node.title && node.title.trim()) {
        const trimmed = node.title.trim().toLowerCase();
        linkedNote = state.notes.find(n => n.title.trim().toLowerCase() === trimmed);
        if (linkedNote) {
          node.noteId = linkedNote.id;
          linkedNote.canvasId = canvas.id;
          if (canvas.folderId && !linkedNote.folderId) linkedNote.folderId = canvas.folderId;
          modified = true;
        }
      }

      if (!linkedNote) {
        const title = (node.title && node.title.trim()) || 'Nova nota';
        const rawText = node.text || '';
        let content = '';
        if (rawText.startsWith('#')) {
          content = rawText;
        } else if (rawText) {
          content = `# ${title}\n\n\`\`\`sql\n${rawText}\n\`\`\``;
        } else {
          content = `# ${title}\n\n`;
        }

        const newNote = {
          id: generateId('note'),
          title: title,
          folderId: canvas.folderId || null,
          canvasId: canvas.id,
          content: content,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };

        state.notes.push(newNote);
        node.noteId = newNote.id;
        node.title = title;
        linkedNote = newNote;
        modified = true;
      }

      if (linkedNote) {
        if (!linkedNote.canvasId) {
          linkedNote.canvasId = canvas.id;
          modified = true;
        }
        if (canvas.folderId && !linkedNote.folderId) {
          linkedNote.folderId = canvas.folderId;
          modified = true;
        }
      }
    });

    if (modified) {
      saveVault();
    }
    return modified;
  }

  function focusCanvasNode(canvasId, nodeId) {
    if (state.activeCanvasId !== canvasId || DOM.canvasWorkspace.classList.contains('hidden')) {
      openCanvas(canvasId);
    }
    const canvas = getActiveCanvas();
    if (!canvas || !Array.isArray(canvas.nodes)) return;

    const node = canvas.nodes.find(n => n.id === nodeId || n.noteId === nodeId);
    if (!node) return;

    selectedCanvasNodeId = node.id;
    activeColorPopoverNodeId = null;
    selectedCanvasEdgeId = null;

    const rect = DOM.canvasViewport.getBoundingClientRect();
    if (rect.width && rect.height) {
      const zoom = Math.max(canvasTransform.k || 1, 0.9);
      canvasTransform.k = zoom;
      canvasTransform.x = (rect.width / 2) - (node.x + (node.width || 250) / 2) * zoom;
      canvasTransform.y = (rect.height / 2) - (node.y + (node.height || 100) / 2) * zoom;
      applyCanvasTransform();
    }

    renderCanvasContent();
    renderFileTree();

    setTimeout(() => {
      const cardEl = document.getElementById(`card-${node.id}`);
      if (cardEl) {
        cardEl.classList.remove('pulse-focus');
        void cardEl.offsetWidth;
        cardEl.classList.add('pulse-focus');
      }
    }, 40);
  }

  function addCardToCanvas(canvasId, title = null, text = '') {
    if (!canvasId) {
      const active = getActiveCanvas();
      if (active) canvasId = active.id;
      else return;
    }
    if (state.activeCanvasId !== canvasId || DOM.canvasWorkspace.classList.contains('hidden')) {
      openCanvas(canvasId);
    }

    const canvas = getActiveCanvas();
    if (!canvas) return;

    const rect = DOM.canvasViewport.getBoundingClientRect();
    const centerX = (-canvasTransform.x + rect.width / 2) / canvasTransform.k;
    const centerY = (-canvasTransform.y + rect.height / 2) / canvasTransform.k;

    let baseTitle = title || 'Nova nota';
    let count = 1;
    let finalTitle = baseTitle;
    while (
      state.notes.some(n => n.title.toLowerCase() === finalTitle.toLowerCase()) ||
      (canvas.nodes || []).some(n => (n.title || '').toLowerCase() === finalTitle.toLowerCase())
    ) {
      finalTitle = `${baseTitle} ${count++}`;
    }

    const newNote = {
      id: generateId('note'),
      title: finalTitle,
      folderId: canvas.folderId || null,
      canvasId: canvas.id,
      content: text ? `# ${finalTitle}\n\n\`\`\`sql\n${text}\n\`\`\`` : `# ${finalTitle}\n\n`,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    state.notes.push(newNote);

    const newNode = {
      id: generateId('cnode'),
      x: Math.round(centerX - 125),
      y: Math.round(centerY - 50),
      width: 250,
      height: 100,
      noteId: newNote.id,
      title: finalTitle,
      text: text,
      color: 'default'
    };

    if (!canvas.nodes) canvas.nodes = [];
    canvas.nodes.push(newNode);
    selectedCanvasNodeId = newNode.id;
    activeColorPopoverNodeId = null;

    renderCanvasContent();
    renderFileTree();
    saveVault();
    return newNode;
  }

  function createNewCanvas(title = null, folderId = null) {
    let baseName = title || 'Sem título';
    let count = 1;
    let finalName = baseName;

    if (!state.canvases) state.canvases = [];
    while (state.canvases.some(c => c.name.toLowerCase() === finalName.toLowerCase())) {
      finalName = `${baseName} ${count++}`;
    }

    const newCanvasId = generateId('canvas');
    const initialNote = {
      id: generateId('note'),
      title: finalName,
      folderId: folderId || null,
      canvasId: newCanvasId,
      content: `# ${finalName}\n\nComece adicionando nós e conexões.`,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    state.notes.push(initialNote);

    const newCanvas = {
      id: newCanvasId,
      name: finalName,
      type: 'canvas',
      folderId: folderId || null,
      nodes: [
        {
          id: generateId('cnode'),
          x: 200,
          y: 150,
          width: 250,
          height: 100,
          noteId: initialNote.id,
          title: finalName,
          text: 'Comece adicionando nós e conexões.',
          color: 'default'
        }
      ],
      edges: []
    };

    state.canvases.push(newCanvas);
    openCanvas(newCanvas.id);
    saveVault();
  }

  function openCanvas(canvasId) {
    if (activeEditingCardNodeId) {
      collapseExpandedCard(false);
    }
    if (!state.canvases) state.canvases = [];
    let canvas = state.canvases.find(c => c.id === canvasId);
    if (!canvas) {
      ensureDocumentationCanvasExists();
      canvas = state.canvases.find(c => c.id === DOCS_CANVAS_ID) || state.canvases[0];
    }

    ensureCanvasNodesHaveNotes(canvas);

    state.activeCanvasId = canvas.id;
    state.activeTabId = canvas.id;

    if (!state.openTabs.includes(canvas.id)) {
      state.openTabs.push(canvas.id);
    }

    // Show Canvas workspace, Hide Editor & Graph
    DOM.editorWorkspace.classList.add('hidden');
    DOM.graphWorkspace.classList.add('hidden');
    DOM.canvasWorkspace.classList.remove('hidden');

    DOM.canvasCurrentTitle.textContent = canvas.name;

    renderTabs();
    renderFileTree();
    renderCanvasContent();
    updateCanvasDestinationBadge();
    saveVault();
  }

  async function deleteCurrentCanvas() {
    const canvas = getActiveCanvas();
    if (!canvas) return;

    if (canvas.id === DOCS_CANVAS_ID) {
      showToast('O canvas de Documentação é protegido e não pode ser excluído.', 'warning');
      return;
    }

    const ok = await showConfirmDialog({
      title: 'Excluir Canvas',
      message: `Tem certeza que deseja excluir o canvas "${canvas.name}"?`,
      confirmText: 'Excluir Canvas',
      cancelText: 'Cancelar',
      danger: true,
      icon: 'trash'
    });

    if (ok) {
      state.canvases = state.canvases.filter(c => c.id !== canvas.id);
      state.openTabs = state.openTabs.filter(id => id !== canvas.id);

      const nextCanvas = state.canvases.find(c => c.id !== DOCS_CANVAS_ID) || state.canvases.find(c => c.id === DOCS_CANVAS_ID);
      if (nextCanvas) {
        openCanvas(nextCanvas.id);
      } else {
        ensureDocumentationCanvasExists();
        openCanvas(DOCS_CANVAS_ID);
      }
      saveVault();
      renderTabs();
      renderFileTree();
    }
  }

  // ==========================================================================
  // SQL & DATA LAKE AUTOCOMPLETE FOR CANVAS CARDS
  // ==========================================================================
  const SQL_KEYWORDS = [
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL JOIN',
    'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'UNION ALL',
    'AS', 'ON', 'DISTINCT', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX',
    'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'AND', 'OR', 'NOT', 'IN',
    'IS NULL', 'IS NOT NULL', 'LIKE', 'ILIKE', 'BETWEEN', 'DESC', 'ASC',
    'WITH', 'OVER', 'PARTITION BY', 'CAST', 'COALESCE', 'ROUND', 'DATE_TRUNC'
  ];

  let autocompleteEl = null;
  let autocompleteState = {
    isOpen: false,
    items: [],
    selectedIndex: 0,
    targetEl: null,
    targetNode: null,
    textNode: null,
    caretOffset: 0,
    prefix: ''
  };

  function getAutocompleteDropdown() {
    if (!autocompleteEl) {
      autocompleteEl = document.createElement('div');
      autocompleteEl.className = 'sql-autocomplete-dropdown hidden';
      document.body.appendChild(autocompleteEl);

      autocompleteEl.addEventListener('mousedown', (e) => {
        e.preventDefault();
      });
    }
    return autocompleteEl;
  }

  function getAutocompleteSuggestions(query, activeCanvas) {
    if (!query || !query.trim()) return [];
    const q = query.toLowerCase().trim();
    const suggestions = [];

    // 1. Data Lake Tables
    const tablesSeen = new Set();
    if (lakeData && Array.isArray(lakeData.folders)) {
      lakeData.folders.forEach(f => {
        if (Array.isArray(f.tables)) {
          f.tables.forEach(t => {
            if (t.name && !tablesSeen.has(t.name.toLowerCase())) {
              tablesSeen.add(t.name.toLowerCase());
              if (t.name.toLowerCase().includes(q)) {
                suggestions.push({
                  label: t.name,
                  insertText: t.name,
                  type: 'table',
                  badge: t.isS3 ? 's3' : 'tabela',
                  score: t.name.toLowerCase().startsWith(q) ? 100 : 50
                });
              }
            }
            if (t.fullName && t.fullName !== t.name && !tablesSeen.has(t.fullName.toLowerCase())) {
              tablesSeen.add(t.fullName.toLowerCase());
              if (t.fullName.toLowerCase().includes(q)) {
                suggestions.push({
                  label: t.fullName,
                  insertText: t.fullName,
                  type: 'table',
                  badge: t.isS3 ? 's3' : 'tabela',
                  score: t.fullName.toLowerCase().startsWith(q) ? 100 : 50
                });
              }
            }
          });
        }
      });
    }

    // 2. Data Lake Columns
    const colsSeen = new Set();
    if (lakeData && Array.isArray(lakeData.folders)) {
      lakeData.folders.forEach(f => {
        if (Array.isArray(f.tables)) {
          f.tables.forEach(t => {
            if (Array.isArray(t.columns)) {
              t.columns.forEach(col => {
                if (col.name && !colsSeen.has(col.name.toLowerCase())) {
                  colsSeen.add(col.name.toLowerCase());
                  if (col.name.toLowerCase().includes(q)) {
                    suggestions.push({
                      label: col.name,
                      insertText: col.name,
                      type: 'column',
                      badge: 'coluna',
                      hint: col.type || t.name,
                      score: col.name.toLowerCase().startsWith(q) ? 90 : 40
                    });
                  }
                }
              });
            }
          });
        }
      });
    }

    // 3. Canvas Card Steps / Aliases
    if (activeCanvas && Array.isArray(activeCanvas.nodes)) {
      activeCanvas.nodes.forEach(n => {
        if (n.title && n.title.trim()) {
          const t = n.title.trim();
          if (!tablesSeen.has(t.toLowerCase()) && t.toLowerCase().includes(q)) {
            suggestions.push({
              label: t,
              insertText: t,
              type: 'step',
              badge: 'etapa',
              score: t.toLowerCase().startsWith(q) ? 80 : 35
            });
          }
        }
      });
    }

    // 4. SQL Keywords
    SQL_KEYWORDS.forEach(kw => {
      if (kw.toLowerCase().includes(q)) {
        suggestions.push({
          label: kw,
          insertText: kw,
          type: 'keyword',
          badge: 'SQL',
          score: kw.toLowerCase().startsWith(q) ? 70 : 30
        });
      }
    });

    suggestions.sort((a, b) => b.score - a.score || a.label.length - b.label.length);
    return suggestions.slice(0, 8);
  }

  function handleCardAutocompleteInput(e, bodyEl, node) {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) {
      closeAutocomplete();
      return;
    }

    const range = sel.getRangeAt(0);
    if (!range.collapsed) {
      closeAutocomplete();
      return;
    }

    const container = range.startContainer;
    if (container.nodeType !== Node.TEXT_NODE) {
      closeAutocomplete();
      return;
    }

    const textBefore = container.textContent.slice(0, range.startOffset);
    const match = textBefore.match(/([a-zA-Z0-9_]+)$/);
    if (!match || match[1].length < 1) {
      closeAutocomplete();
      return;
    }

    const prefix = match[1];
    const canvas = getActiveCanvas();
    const suggestions = getAutocompleteSuggestions(prefix, canvas);

    if (suggestions.length === 0) {
      closeAutocomplete();
      return;
    }

    autocompleteState = {
      isOpen: true,
      items: suggestions,
      selectedIndex: 0,
      targetEl: bodyEl,
      targetNode: node,
      textNode: container,
      caretOffset: range.startOffset,
      prefix: prefix
    };

    renderAutocompleteDropdown(range);
  }

  function renderAutocompleteDropdown(range) {
    const dropdown = getAutocompleteDropdown();
    dropdown.innerHTML = '';

    autocompleteState.items.forEach((item, index) => {
      const itemEl = document.createElement('div');
      itemEl.className = `sql-autocomplete-item ${index === autocompleteState.selectedIndex ? 'active' : ''}`;

      let iconSvg = '';
      if (item.type === 'table') {
        iconSvg = '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>';
      } else if (item.type === 'column') {
        iconSvg = '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>';
      } else if (item.type === 'step') {
        iconSvg = '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>';
      } else {
        iconSvg = '<svg viewBox="0 0 24 24"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>';
      }

      itemEl.innerHTML = `
        <span class="sql-autocomplete-icon">${iconSvg}</span>
        <span class="sql-autocomplete-label">${escapeHtml(item.label)}</span>
        <span class="sql-autocomplete-badge badge-${item.type}">${escapeHtml(item.badge)}</span>
      `;

      itemEl.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        applyAutocompleteSuggestion(item);
      });

      itemEl.addEventListener('mouseenter', () => {
        autocompleteState.selectedIndex = index;
        updateAutocompleteActiveItem();
      });

      dropdown.appendChild(itemEl);
    });

    const caretRect = range.getBoundingClientRect();
    let posX = caretRect.left;
    let posY = caretRect.bottom + 4;

    if (caretRect.width === 0 && caretRect.height === 0 && autocompleteState.targetEl) {
      const targetRect = autocompleteState.targetEl.getBoundingClientRect();
      posX = targetRect.left + 10;
      posY = targetRect.bottom + 4;
    }

    const dropdownWidth = 240;
    const dropdownHeight = Math.min(250, autocompleteState.items.length * 32 + 10);
    if (posX + dropdownWidth > window.innerWidth - 10) {
      posX = window.innerWidth - dropdownWidth - 10;
    }
    if (posY + dropdownHeight > window.innerHeight - 10) {
      posY = Math.max(10, caretRect.top - dropdownHeight - 4);
    }

    dropdown.style.left = `${Math.max(10, Math.round(posX))}px`;
    dropdown.style.top = `${Math.max(10, Math.round(posY))}px`;
    dropdown.classList.remove('hidden');
  }

  function updateAutocompleteActiveItem() {
    const dropdown = getAutocompleteDropdown();
    const items = dropdown.querySelectorAll('.sql-autocomplete-item');
    items.forEach((el, idx) => {
      el.classList.toggle('active', idx === autocompleteState.selectedIndex);
      if (idx === autocompleteState.selectedIndex) {
        el.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function closeAutocomplete() {
    autocompleteState.isOpen = false;
    autocompleteState.items = [];
    if (autocompleteEl) {
      autocompleteEl.classList.add('hidden');
    }
  }

  function applyAutocompleteSuggestion(item) {
    if (!item || !autocompleteState.textNode || !autocompleteState.targetEl) {
      closeAutocomplete();
      return;
    }

    const textNode = autocompleteState.textNode;
    const prefix = autocompleteState.prefix || '';
    const fullText = textNode.textContent || '';
    const offset = autocompleteState.caretOffset;

    const before = fullText.slice(0, offset - prefix.length);
    const after = fullText.slice(offset);
    const insertStr = item.insertText + ' ';

    textNode.textContent = before + insertStr + after;

    const sel = window.getSelection();
    const newRange = document.createRange();
    const newCaretPos = before.length + insertStr.length;

    try {
      newRange.setStart(textNode, Math.min(textNode.textContent.length, newCaretPos));
      newRange.setEnd(textNode, Math.min(textNode.textContent.length, newCaretPos));
      sel.removeAllRanges();
      sel.addRange(newRange);
    } catch (e) {}

    autocompleteState.targetEl.dispatchEvent(new Event('input', { bubbles: true }));
    closeAutocomplete();
  }

  function handleCardAutocompleteKeydown(e, bodyEl, node) {
    if (!autocompleteState.isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      autocompleteState.selectedIndex = (autocompleteState.selectedIndex + 1) % autocompleteState.items.length;
      updateAutocompleteActiveItem();
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      autocompleteState.selectedIndex = (autocompleteState.selectedIndex - 1 + autocompleteState.items.length) % autocompleteState.items.length;
      updateAutocompleteActiveItem();
      return;
    }

    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      const selected = autocompleteState.items[autocompleteState.selectedIndex];
      if (selected) {
        applyAutocompleteSuggestion(selected);
      } else {
        closeAutocomplete();
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeAutocomplete();
      return;
    }
  }

  function applyCanvasTransform() {
    DOM.canvasStage.style.transform = `translate(${canvasTransform.x}px, ${canvasTransform.y}px) scale(${canvasTransform.k})`;
  }

  function expandCardForEditing(nodeId) {
    if (activeEditingCardNodeId === nodeId) return;
    if (activeEditingCardNodeId && activeEditingCardNodeId !== nodeId) {
      collapseExpandedCard(false);
    }

    activeEditingCardNodeId = nodeId;
    const canvas = getActiveCanvas();
    const node = canvas && canvas.nodes.find(n => n.id === nodeId);
    const cardEl = document.getElementById(`card-${nodeId}`);
    if (cardEl) {
      cardEl.classList.add('editing-expanded');
      const w = (node && node._tempEditWidth) || EXPANDED_CARD_WIDTH;
      const h = (node && node._tempEditHeight) || EXPANDED_CARD_HEIGHT;
      cardEl.style.width = `${w}px`;
      cardEl.style.height = `${h}px`;
      cardEl.style.zIndex = '80';

      const toggleBtn = cardEl.querySelector('.btn-card-expand-toggle');
      if (toggleBtn) {
        toggleBtn.className = 'btn-card-expand-toggle btn-card-done';
        toggleBtn.title = 'Concluir edição e voltar ao tamanho padrão (Esc)';
        toggleBtn.innerHTML = '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg><span>Concluir</span>';
      }
      renderCanvasEdges();
    }
  }

  function collapseExpandedCard(shouldSave = true) {
    if (!activeEditingCardNodeId) return;
    const prevId = activeEditingCardNodeId;
    activeEditingCardNodeId = null;

    closeAutocomplete();

    const canvas = getActiveCanvas();
    const node = canvas && canvas.nodes.find(n => n.id === prevId);
    if (node) {
      delete node._tempEditWidth;
      delete node._tempEditHeight;
      node.width = DEFAULT_CARD_WIDTH;
      node.height = DEFAULT_CARD_HEIGHT;
    }

    const cardEl = document.getElementById(`card-${prevId}`);
    if (cardEl) {
      cardEl.classList.remove('editing-expanded');
      cardEl.style.width = `${DEFAULT_CARD_WIDTH}px`;
      cardEl.style.height = `${DEFAULT_CARD_HEIGHT}px`;
      cardEl.style.zIndex = '1';

      const toggleBtn = cardEl.querySelector('.btn-card-expand-toggle');
      if (toggleBtn) {
        toggleBtn.className = 'btn-card-expand-toggle';
        toggleBtn.title = 'Expandir para editar script';
        toggleBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
      }
    }

    renderCanvasEdges();
    if (shouldSave) saveVault();
  }

  function renderCanvasContent() {
    const canvas = getActiveCanvas();
    if (!canvas) return;

    applyCanvasTransform();

    // 1. Render Cards
    DOM.canvasCards.innerHTML = '';
    canvas.nodes.forEach(node => {
      // Normalize dimensions for visual uniformity
      if (!node.width || node.width !== DEFAULT_CARD_WIDTH) {
        node.width = DEFAULT_CARD_WIDTH;
      }
      if (!node.height || node.height !== DEFAULT_CARD_HEIGHT) {
        node.height = DEFAULT_CARD_HEIGHT;
      }

      const isSelected = node.id === selectedCanvasNodeId;
      const isExpanded = node.id === activeEditingCardNodeId;
      const colorClass = node.color && node.color !== 'default' ? `color-${node.color}` : '';
      const card = document.createElement('div');
      card.className = `canvas-node-card ${isSelected ? 'selected' : ''} ${isExpanded ? 'editing-expanded' : ''} ${colorClass}`;
      card.id = `card-${node.id}`;
      card.style.left = `${node.x}px`;
      card.style.top = `${node.y}px`;

      const w = isExpanded ? (node._tempEditWidth || EXPANDED_CARD_WIDTH) : DEFAULT_CARD_WIDTH;
      const h = isExpanded ? (node._tempEditHeight || EXPANDED_CARD_HEIGHT) : DEFAULT_CARD_HEIGHT;
      card.style.width = `${w}px`;
      card.style.height = `${h}px`;
      if (isExpanded) {
        card.style.zIndex = '80';
      }

      let toolbarHtml = '';
      if (isSelected) {
        toolbarHtml = `
          <!-- Floating Action Toolbar (Matches User Screenshot) -->
          <div class="canvas-card-toolbar" data-toolbar-node-id="${node.id}">
            <!-- 1. Trash / Delete -->
            <button class="card-toolbar-btn danger btn-trash" title="Excluir Cartão (Delete)">
              <svg viewBox="0 0 24 24"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
            </button>
            <!-- 2. Color Palette -->
            <button class="card-toolbar-btn btn-color" title="Alterar Cor">
              <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 9.99 10C17.5 22 22 17.5 22 12c0-5.52-4.48-10-10-10zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8c0 .55-.45 1-1 1h-2.5c-.83 0-1.5.67-1.5 1.5 0 .39.15.74.39 1.01.24.26.39.61.39 1 0 .83-.67 1.5-1.5 1.5H12z"/><circle cx="6.5" cy="11.5" r="1.5"/><circle cx="9.5" cy="7.5" r="1.5"/><circle cx="14.5" cy="7.5" r="1.5"/><circle cx="17.5" cy="11.5" r="1.5"/></svg>
            </button>
            <!-- 3. Zoom / Frame Card -->
            <button class="card-toolbar-btn btn-zoom-card" title="Ajustar Foco neste Cartão">
              <svg viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/><circle cx="12" cy="12" r="3"/><line x1="14.5" y1="14.5" x2="17" y2="17"/></svg>
            </button>
            <!-- 4. Edit (Pencil) -->
            <button class="card-toolbar-btn btn-edit-card" title="Editar Conteúdo (Expandir)">
              <svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            </button>
          </div>
        `;

        if (activeColorPopoverNodeId === node.id) {
          toolbarHtml += `
            <div class="canvas-color-popover">
              <div class="color-swatch swatch-default" data-color="default" title="Padrão"></div>
              <div class="color-swatch swatch-red" data-color="red" title="Vermelho"></div>
              <div class="color-swatch swatch-orange" data-color="orange" title="Laranja"></div>
              <div class="color-swatch swatch-yellow" data-color="yellow" title="Amarelo"></div>
              <div class="color-swatch swatch-green" data-color="green" title="Verde"></div>
              <div class="color-swatch swatch-cyan" data-color="cyan" title="Ciano"></div>
              <div class="color-swatch swatch-purple" data-color="purple" title="Roxo"></div>
            </div>
          `;
        }
      }

      let linkedNote = null;
      if (node.noteId) {
        linkedNote = state.notes.find(n => n.id === node.noteId);
        if (linkedNote) {
          node.title = linkedNote.title;
        }
      }

      let noteBadgeHtml = '';
      if (linkedNote) {
        noteBadgeHtml = `
          <span class="card-note-link-indicator" data-open-note-id="${linkedNote.id}" title="Nota do cofre vinculada: [[${escapeHtml(linkedNote.title)}]] (Clique para abrir)">
            <svg viewBox="0 0 24 24"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
          </span>
        `;
      }

      card.innerHTML = `
        ${toolbarHtml}
        <div class="canvas-card-header" data-node-id="${node.id}">
          <div class="canvas-card-header-left">
            ${noteBadgeHtml}
            <input type="text" class="canvas-card-title" value="${escapeHtml(node.title || '')}" placeholder="Nome do step (alias)..." />
          </div>
          <button class="btn-card-expand-toggle ${isExpanded ? 'btn-card-done' : ''}" data-node-id="${node.id}" title="${isExpanded ? 'Concluir edição e voltar ao tamanho padrão (Esc)' : 'Expandir para editar script'}">
            ${isExpanded 
              ? '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg><span>Concluir</span>' 
              : '<svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>'
            }
          </button>
        </div>
        <div class="canvas-card-body" contenteditable="true" data-node-id="${node.id}">${escapeHtml(node.text || '')}</div>
        
        <!-- 4 Connection Ports -->
        <div class="canvas-port port-top" data-side="top" data-node-id="${node.id}" title="Conectar"></div>
        <div class="canvas-port port-right" data-side="right" data-node-id="${node.id}" title="Conectar"></div>
        <div class="canvas-port port-bottom" data-side="bottom" data-node-id="${node.id}" title="Conectar"></div>
        <div class="canvas-port port-left" data-side="left" data-node-id="${node.id}" title="Conectar"></div>
        
        <!-- Resize handle -->
        <div class="canvas-resize-handle" data-node-id="${node.id}" title="Redimensionar durante edição"></div>
      `;

      // Expand/Collapse toggle button in header
      const expandToggleBtn = card.querySelector('.btn-card-expand-toggle');
      if (expandToggleBtn) {
        expandToggleBtn.addEventListener('mousedown', (e) => e.stopPropagation());
        expandToggleBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (activeEditingCardNodeId === node.id) {
            collapseExpandedCard();
          } else {
            expandCardForEditing(node.id);
            const b = card.querySelector('.canvas-card-body');
            if (b) b.focus();
          }
        });
      }

      // Event handlers for toolbar if selected:
      if (isSelected) {
        const toolbarEl = card.querySelector('.canvas-card-toolbar');
        if (toolbarEl) {
          toolbarEl.addEventListener('mousedown', (e) => e.stopPropagation());
          toolbarEl.addEventListener('click', (e) => e.stopPropagation());
        }

        const colorPopoverEl = card.querySelector('.canvas-color-popover');
        if (colorPopoverEl) {
          colorPopoverEl.addEventListener('mousedown', (e) => e.stopPropagation());
          colorPopoverEl.addEventListener('click', (e) => e.stopPropagation());
        }

        const btnTrash = card.querySelector('.btn-trash');
        if (btnTrash) {
          btnTrash.addEventListener('mousedown', (e) => e.stopPropagation());
          const deleteAction = async (e) => {
            e.stopPropagation();
            const cardTitle = node.title || 'este cartão';
            const ok = await showConfirmDialog({
              title: 'Excluir Cartão',
              message: `Deseja remover o cartão "${cardTitle}" do canvas?`,
              confirmText: 'Remover',
              cancelText: 'Cancelar',
              danger: true,
              icon: 'trash'
            });
            if (!ok) return;

            if (node.noteId) {
              const ln = state.notes.find(n => n.id === node.noteId);
              if (ln && ln.canvasId === canvas.id) {
                state.notes = state.notes.filter(n => n.id !== node.noteId);
              }
            }
            canvas.nodes = canvas.nodes.filter(n => n.id !== node.id);
            canvas.edges = canvas.edges.filter(ed => ed.fromNode !== node.id && ed.toNode !== node.id);
            if (activeEditingCardNodeId === node.id) activeEditingCardNodeId = null;
            selectedCanvasNodeId = null;
            activeColorPopoverNodeId = null;
            renderCanvasContent();
            renderFileTree();
            saveVault();
          };
          btnTrash.addEventListener('click', deleteAction);
        }

        const btnColor = card.querySelector('.btn-color');
        if (btnColor) {
          btnColor.addEventListener('mousedown', (e) => e.stopPropagation());
          const colorAction = (e) => {
            e.stopPropagation();
            activeColorPopoverNodeId = activeColorPopoverNodeId === node.id ? null : node.id;
            renderCanvasContent();
          };
          btnColor.addEventListener('click', colorAction);
        }

        const swatches = card.querySelectorAll('.color-swatch');
        swatches.forEach(swatch => {
          swatch.addEventListener('mousedown', (e) => e.stopPropagation());
          swatch.addEventListener('click', (e) => {
            e.stopPropagation();
            node.color = swatch.dataset.color;
            activeColorPopoverNodeId = null;
            renderCanvasContent();
            saveVault();
          });
        });

        const btnZoomCard = card.querySelector('.btn-zoom-card');
        if (btnZoomCard) {
          btnZoomCard.addEventListener('mousedown', (e) => e.stopPropagation());
          const zoomAction = (e) => {
            e.stopPropagation();
            const rect = DOM.canvasViewport.getBoundingClientRect();
            canvasTransform.k = 1.35;
            canvasTransform.x = (rect.width / 2) - (node.x + (node.width || DEFAULT_CARD_WIDTH) / 2) * canvasTransform.k;
            canvasTransform.y = (rect.height / 2) - (node.y + (node.height || DEFAULT_CARD_HEIGHT) / 2) * canvasTransform.k;
            applyCanvasTransform();
          };
          btnZoomCard.addEventListener('click', zoomAction);
        }

        const btnEditCard = card.querySelector('.btn-edit-card');
        if (btnEditCard) {
          btnEditCard.addEventListener('mousedown', (e) => e.stopPropagation());
          const editAction = (e) => {
            e.stopPropagation();
            expandCardForEditing(node.id);
            const body = card.querySelector('.canvas-card-body');
            if (body) {
              body.focus();
              const range = document.createRange();
              range.selectNodeContents(body);
              const sel = window.getSelection();
              sel.removeAllRanges();
              sel.addRange(range);
            }
          };
          btnEditCard.addEventListener('click', editAction);
        }
      }

      // Note indicator click: open linked note
      const noteIndicator = card.querySelector('.card-note-link-indicator');
      if (noteIndicator && node.noteId) {
        noteIndicator.addEventListener('click', (e) => {
          e.stopPropagation();
          if (activeEditingCardNodeId) collapseExpandedCard(false);
          openNote(node.noteId);
        });
      }

      // Title input
      const titleInput = card.querySelector('.canvas-card-title');
      titleInput.addEventListener('input', (e) => {
        node.title = e.target.value;
        if (node.noteId) {
          const ln = state.notes.find(n => n.id === node.noteId);
          if (ln) {
            ln.title = node.title || 'Sem título';
            ln.updatedAt = Date.now();
            if (state.activeNoteId === ln.id) {
              DOM.noteTitleInput.value = ln.title;
              DOM.currentNoteTitle.textContent = ln.title;
            }
            renderTabs();
          }
        } else {
          ensureCanvasNodesHaveNotes(canvas);
        }

        // Live update title in tree item if it exists in DOM
        const treeTitleEl = document.querySelector(`.tree-canvas-node[data-node-id="${node.id}"] .file-title`);
        if (treeTitleEl) {
          treeTitleEl.textContent = node.title || 'Sem título';
          treeTitleEl.title = node.title || 'Sem título';
        } else {
          renderFileTree();
        }
        triggerAutoSave();
      });

      // Body edit
      const bodyEl = card.querySelector('.canvas-card-body');
      bodyEl.addEventListener('focus', () => {
        if (activeEditingCardNodeId !== node.id) {
          expandCardForEditing(node.id);
        }
      });
      bodyEl.addEventListener('click', () => {
        if (activeEditingCardNodeId !== node.id) {
          expandCardForEditing(node.id);
        }
      });
      bodyEl.addEventListener('input', (e) => {
        node.text = e.target.innerText;
        if (node.noteId) {
          const ln = state.notes.find(n => n.id === node.noteId);
          if (ln) {
            if (/```(?:sql)?\s*[\r\n]+[\s\S]*?[\r\n]+```/i.test(ln.content)) {
              ln.content = ln.content.replace(/(```(?:sql)?\s*[\r\n]+)[\s\S]*?([\r\n]+```)/i, `$1${node.text}$2`);
            } else {
              ln.content = `# ${ln.title}\n\n\`\`\`sql\n${node.text}\n\`\`\``;
            }
            ln.updatedAt = Date.now();
            if (state.activeNoteId === ln.id) {
              DOM.markdownInput.value = ln.content;
              DOM.previewContent.innerHTML = renderMarkdown(ln.content);
            }
          }
        }
        triggerAutoSave();
        handleCardAutocompleteInput(e, bodyEl, node);
      });

      bodyEl.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !autocompleteState.isOpen) {
          e.preventDefault();
          e.stopPropagation();
          collapseExpandedCard();
          bodyEl.blur();
          return;
        }
        handleCardAutocompleteKeydown(e, bodyEl, node);
      });

      bodyEl.addEventListener('blur', () => {
        setTimeout(closeAutocomplete, 180);
      });

      // Selection on click / mousedown
      card.addEventListener('mousedown', (e) => {
        if (!e.target.classList.contains('canvas-port') && 
            !e.target.classList.contains('canvas-resize-handle') && 
            !e.target.closest('.canvas-card-toolbar') && 
            !e.target.closest('.canvas-color-popover') &&
            !e.target.closest('.btn-card-expand-toggle')) {
          
          if (activeEditingCardNodeId && activeEditingCardNodeId !== node.id) {
            collapseExpandedCard(false);
          }
          if (selectedCanvasNodeId !== node.id) {
            selectedCanvasNodeId = node.id;
            activeColorPopoverNodeId = null;
            selectedCanvasEdgeId = null;
            renderCanvasContent();
            // Sync selection highlight in sidebar file tree
            document.querySelectorAll('.tree-canvas-node').forEach(el => {
              el.classList.toggle('selected-node', el.dataset.nodeId === node.id);
            });
          }
        }
      });

      DOM.canvasCards.appendChild(card);
    });

    // 2. Render Edges (Connecting Bezier Lines)
    renderCanvasEdges();
  }

  function getNodePortCoords(node, side) {
    const cardEl = document.getElementById(`card-${node.id}`);
    const isExpanded = (activeEditingCardNodeId === node.id);
    const w = (cardEl && cardEl.offsetWidth) || (isExpanded ? (node._tempEditWidth || EXPANDED_CARD_WIDTH) : DEFAULT_CARD_WIDTH);
    const h = (cardEl && cardEl.offsetHeight) || (isExpanded ? (node._tempEditHeight || EXPANDED_CARD_HEIGHT) : DEFAULT_CARD_HEIGHT);

    if (side === 'right') return { x: node.x + w, y: node.y + h / 2 };
    if (side === 'left') return { x: node.x, y: node.y + h / 2 };
    if (side === 'top') return { x: node.x + w / 2, y: node.y };
    if (side === 'bottom') return { x: node.x + w / 2, y: node.y + h };
    return { x: node.x + w, y: node.y + h / 2 };
  }

  function getBezierPath(p1, p2, side1 = 'right', side2 = 'left') {
    const dx = Math.max(40, Math.abs(p2.x - p1.x) * 0.55);
    let cp1x = p1.x + (side1 === 'right' ? dx : side1 === 'left' ? -dx : 0);
    let cp1y = p1.y + (side1 === 'bottom' ? dx : side1 === 'top' ? -dx : 0);
    let cp2x = p2.x + (side2 === 'right' ? dx : side2 === 'left' ? -dx : 0);
    let cp2y = p2.y + (side2 === 'bottom' ? dx : side2 === 'top' ? -dx : 0);

    return `M ${p1.x} ${p1.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  function renderCanvasEdges() {
    const canvas = getActiveCanvas();
    if (!canvas) return;

    DOM.canvasEdgesGroup.innerHTML = '';

    canvas.edges.forEach(edge => {
      const fromNode = canvas.nodes.find(n => n.id === edge.fromNode);
      const toNode = canvas.nodes.find(n => n.id === edge.toNode);
      if (!fromNode || !toNode) return;

      const p1 = getNodePortCoords(fromNode, edge.fromSide || 'right');
      const p2 = getNodePortCoords(toNode, edge.toSide || 'left');
      const d = getBezierPath(p1, p2, edge.fromSide || 'right', edge.toSide || 'left');

      const isSelected = edge.id === selectedCanvasEdgeId;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', `canvas-edge-path ${isSelected ? 'selected' : ''}`);
      path.setAttribute('marker-end', isSelected ? 'url(#canvas-arrow-active)' : 'url(#canvas-arrow)');
      path.setAttribute('data-edge-id', edge.id);

      path.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedCanvasEdgeId = edge.id;
        selectedCanvasNodeId = null;
        updateCanvasSelectionStyles();
      });

      DOM.canvasEdgesGroup.appendChild(path);
    });
  }

  function updateCanvasSelectionStyles() {
    // Highlight selected card
    document.querySelectorAll('.canvas-node-card').forEach(c => {
      const isSelected = c.id === `card-${selectedCanvasNodeId}`;
      c.classList.toggle('selected', isSelected);
    });
    // Highlight selected edge
    document.querySelectorAll('.canvas-edge-path').forEach(p => {
      const isSelected = p.dataset.edgeId === selectedCanvasEdgeId;
      p.classList.toggle('selected', isSelected);
      p.setAttribute('marker-end', isSelected ? 'url(#canvas-arrow-active)' : 'url(#canvas-arrow)');
    });
  }

  // Setup Canvas Interactive Viewport: Pan, Zoom, Card Drag, Resizing, Wire Creation
  function setupCanvasInteractions() {
    const viewport = DOM.canvasViewport;

    function getCanvasCoords(clientX, clientY) {
      const rect = viewport.getBoundingClientRect();
      const screenX = clientX - rect.left;
      const screenY = clientY - rect.top;
      const graphX = (screenX - canvasTransform.x) / canvasTransform.k;
      const graphY = (screenY - canvasTransform.y) / canvasTransform.k;
      return { screenX, screenY, graphX, graphY };
    }

    viewport.addEventListener('mousedown', (e) => {
      // 0. Toolbar and Popover clicks: NEVER trigger panning or deselection
      if (e.target.closest('.canvas-card-toolbar') || e.target.closest('.canvas-color-popover')) {
        e.stopPropagation();
        return;
      }

      // 1. Connection Port mousedown
      if (e.target.classList.contains('canvas-port')) {
        e.stopPropagation();
        const side = e.target.dataset.side;
        const nodeId = e.target.dataset.nodeId;
        const canvas = getActiveCanvas();
        const node = canvas && canvas.nodes.find(n => n.id === nodeId);
        if (node) {
          const coords = getNodePortCoords(node, side);
          connectingState = { fromNodeId: nodeId, fromSide: side, startX: coords.x, startY: coords.y };
          DOM.canvasTempEdge.style.display = 'block';
        }
        return;
      }

      // 2. Resize Handle mousedown
      if (e.target.classList.contains('canvas-resize-handle')) {
        e.stopPropagation();
        const nodeId = e.target.dataset.nodeId;
        const canvas = getActiveCanvas();
        const node = canvas && canvas.nodes.find(n => n.id === nodeId);
        if (node) {
          if (activeEditingCardNodeId !== node.id) {
            expandCardForEditing(node.id);
          }
          activeResizingNode = node;
          const cardEl = document.getElementById(`card-${node.id}`);
          const currentW = (cardEl && cardEl.offsetWidth) || node._tempEditWidth || EXPANDED_CARD_WIDTH;
          const currentH = (cardEl && cardEl.offsetHeight) || node._tempEditHeight || EXPANDED_CARD_HEIGHT;
          resizeStart = { mouseX: e.clientX, mouseY: e.clientY, w: currentW, h: currentH };
        }
        return;
      }

      // 3. Card Drag mousedown
      const card = e.target.closest('.canvas-node-card');
      if (card && (e.target.closest('.canvas-card-header') || e.target === card)) {
        e.stopPropagation();
        const nodeId = card.id.replace('card-', '');
        const canvas = getActiveCanvas();
        const node = canvas && canvas.nodes.find(n => n.id === nodeId);
        if (node) {
          activeDraggingNode = node;
          const pos = getCanvasCoords(e.clientX, e.clientY);
          dragNodeOffset = { x: pos.graphX - node.x, y: pos.graphY - node.y };
        }
        return;
      }

      // 4. Background Panning mousedown (only on viewport background or canvas-svg)
      const isBackground = e.target === viewport || 
                           e.target === DOM.canvasStage || 
                           e.target === DOM.canvasSvg || 
                           e.target.id === 'canvas-svg';
      if (isBackground) {
        if (activeEditingCardNodeId) {
          collapseExpandedCard();
        }
        closeAutocomplete();
        isCanvasPanning = true;
        canvasPanStart = { x: e.clientX - canvasTransform.x, y: e.clientY - canvasTransform.y };
        if (selectedCanvasNodeId || selectedCanvasEdgeId || activeColorPopoverNodeId) {
          selectedCanvasEdgeId = null;
          selectedCanvasNodeId = null;
          activeColorPopoverNodeId = null;
          renderCanvasContent();
        }
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (DOM.canvasWorkspace.classList.contains('hidden')) return;

      // 1. Dragging connection wire
      if (connectingState) {
        const pos = getCanvasCoords(e.clientX, e.clientY);
        const p1 = { x: connectingState.startX, y: connectingState.startY };
        const p2 = { x: pos.graphX, y: pos.graphY };
        DOM.canvasTempEdge.setAttribute('d', getBezierPath(p1, p2, connectingState.fromSide, 'left'));
        return;
      }

      // 2. Resizing card
      if (activeResizingNode) {
        const dx = (e.clientX - resizeStart.mouseX) / canvasTransform.k;
        const dy = (e.clientY - resizeStart.mouseY) / canvasTransform.k;
        const newW = Math.max(DEFAULT_CARD_WIDTH, Math.round(resizeStart.w + dx));
        const newH = Math.max(DEFAULT_CARD_HEIGHT, Math.round(resizeStart.h + dy));
        activeResizingNode._tempEditWidth = newW;
        activeResizingNode._tempEditHeight = newH;
        
        const cardEl = document.getElementById(`card-${activeResizingNode.id}`);
        if (cardEl) {
          cardEl.style.width = `${newW}px`;
          cardEl.style.height = `${newH}px`;
        }
        renderCanvasEdges();
        return;
      }

      // 3. Moving card
      if (activeDraggingNode) {
        const pos = getCanvasCoords(e.clientX, e.clientY);
        activeDraggingNode.x = pos.graphX - dragNodeOffset.x;
        activeDraggingNode.y = pos.graphY - dragNodeOffset.y;

        const cardEl = document.getElementById(`card-${activeDraggingNode.id}`);
        if (cardEl) {
          cardEl.style.left = `${activeDraggingNode.x}px`;
          cardEl.style.top = `${activeDraggingNode.y}px`;
        }
        renderCanvasEdges();
        return;
      }

      // 4. Panning background
      if (isCanvasPanning) {
        canvasTransform.x = e.clientX - canvasPanStart.x;
        canvasTransform.y = e.clientY - canvasPanStart.y;
        applyCanvasTransform();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (connectingState) {
        DOM.canvasTempEdge.style.display = 'none';

        // Check if dropped on a port or card
        const targetPort = document.elementFromPoint(e.clientX, e.clientY)?.closest('.canvas-port');
        const targetCard = document.elementFromPoint(e.clientX, e.clientY)?.closest('.canvas-node-card');
        
        if (targetPort || targetCard) {
          const targetNodeId = targetPort ? targetPort.dataset.nodeId : targetCard.id.replace('card-', '');
          const targetSide = targetPort ? targetPort.dataset.side : 'left';

          if (targetNodeId && targetNodeId !== connectingState.fromNodeId) {
            const canvas = getActiveCanvas();
            if (canvas) {
              const edgeExists = canvas.edges.some(ed =>
                ed.fromNode === connectingState.fromNodeId && ed.toNode === targetNodeId
              );
              if (!edgeExists) {
                canvas.edges.push({
                  id: generateId('cedge'),
                  fromNode: connectingState.fromNodeId,
                  fromSide: connectingState.fromSide,
                  toNode: targetNodeId,
                  toSide: targetSide
                });
                renderCanvasEdges();
                saveVault();
              }
            }
          }
        }
        connectingState = null;
      }

      if (activeDraggingNode || activeResizingNode) {
        activeDraggingNode = null;
        activeResizingNode = null;
        saveVault();
      }

      isCanvasPanning = false;
    });

    // Zoom on wheel
    viewport.addEventListener('wheel', (e) => {
      closeAutocomplete();
      e.preventDefault();
      const pos = getCanvasCoords(e.clientX, e.clientY);
      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.88;
      const newScale = Math.max(0.15, Math.min(3.0, canvasTransform.k * zoomFactor));

      canvasTransform.x = pos.screenX - (pos.screenX - canvasTransform.x) * (newScale / canvasTransform.k);
      canvasTransform.y = pos.screenY - (pos.screenY - canvasTransform.y) * (newScale / canvasTransform.k);
      canvasTransform.k = newScale;
      applyCanvasTransform();
    });

    // Right Controls
    DOM.btnCanvasZoomIn.addEventListener('click', () => {
      const rect = viewport.getBoundingClientRect();
      const newScale = Math.min(3.0, canvasTransform.k * 1.25);
      canvasTransform.x = (rect.width / 2) - ((rect.width / 2) - canvasTransform.x) * (newScale / canvasTransform.k);
      canvasTransform.y = (rect.height / 2) - ((rect.height / 2) - canvasTransform.y) * (newScale / canvasTransform.k);
      canvasTransform.k = newScale;
      applyCanvasTransform();
    });

    DOM.btnCanvasZoomOut.addEventListener('click', () => {
      const rect = viewport.getBoundingClientRect();
      const newScale = Math.max(0.15, canvasTransform.k * 0.8);
      canvasTransform.x = (rect.width / 2) - ((rect.width / 2) - canvasTransform.x) * (newScale / canvasTransform.k);
      canvasTransform.y = (rect.height / 2) - ((rect.height / 2) - canvasTransform.y) * (newScale / canvasTransform.k);
      canvasTransform.k = newScale;
      applyCanvasTransform();
    });

    DOM.btnCanvasZoomReset.addEventListener('click', () => {
      canvasTransform = { x: 80, y: 80, k: 1 };
      applyCanvasTransform();
    });

    DOM.btnCanvasFit.addEventListener('click', () => {
      const canvas = getActiveCanvas();
      if (!canvas || canvas.nodes.length === 0) return;

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      canvas.nodes.forEach(n => {
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + n.width);
        maxY = Math.max(maxY, n.y + n.height);
      });

      const rect = viewport.getBoundingClientRect();
      const padding = 100;
      const scaleX = (rect.width - padding * 2) / (maxX - minX || 1);
      const scaleY = (rect.height - padding * 2) / (maxY - minY || 1);
      const k = Math.min(1.2, Math.max(0.3, Math.min(scaleX, scaleY)));

      canvasTransform.k = k;
      canvasTransform.x = (rect.width / 2) - ((minX + maxX) / 2) * k;
      canvasTransform.y = (rect.height / 2) - ((minY + maxY) / 2) * k;
      applyCanvasTransform();
    });

    // Delete edge on Delete key
    window.addEventListener('keydown', (e) => {
      if (DOM.canvasWorkspace.classList.contains('hidden')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const activeTag = document.activeElement?.tagName?.toLowerCase();
        if (activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.isContentEditable) {
          return;
        }

        const canvas = getActiveCanvas();
        if (!canvas) return;

        if (selectedCanvasEdgeId) {
          canvas.edges = canvas.edges.filter(ed => ed.id !== selectedCanvasEdgeId);
          selectedCanvasEdgeId = null;
          renderCanvasEdges();
          saveVault();
        } else if (selectedCanvasNodeId) {
          const nodeToDelete = canvas.nodes.find(n => n.id === selectedCanvasNodeId);
          if (nodeToDelete && nodeToDelete.noteId) {
            const ln = state.notes.find(n => n.id === nodeToDelete.noteId);
            if (ln && ln.canvasId === canvas.id) {
              state.notes = state.notes.filter(n => n.id !== nodeToDelete.noteId);
            }
          }
          canvas.nodes = canvas.nodes.filter(n => n.id !== selectedCanvasNodeId);
          canvas.edges = canvas.edges.filter(ed => ed.fromNode !== selectedCanvasNodeId && ed.toNode !== selectedCanvasNodeId);
          selectedCanvasNodeId = null;
          renderCanvasContent();
          renderFileTree();
          saveVault();
        }
      }
    });

    // Drag & Drop from Sidebar File Tree / Folders directly onto the Canvas
    viewport.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      viewport.classList.add('canvas-drag-over');
    });

    viewport.addEventListener('dragenter', (e) => {
      e.preventDefault();
      viewport.classList.add('canvas-drag-over');
    });

    viewport.addEventListener('dragleave', (e) => {
      if (!viewport.contains(e.relatedTarget)) {
        viewport.classList.remove('canvas-drag-over');
      }
    });

    viewport.addEventListener('drop', (e) => {
      e.preventDefault();
      viewport.classList.remove('canvas-drag-over');

      const canvas = getActiveCanvas();
      if (!canvas) return;

      let dragData = currentDraggingItem;
      if (!dragData) {
        try {
          dragData = JSON.parse(e.dataTransfer.getData('text/plain'));
        } catch (err) {}
      }
      if (!dragData || !dragData.id) return;

      const pos = getCanvasCoords(e.clientX, e.clientY);
      const cardWidth = 260;
      const cardHeight = 120;
      const dropX = Math.round(pos.graphX - cardWidth / 2);
      const dropY = Math.round(pos.graphY - cardHeight / 2);

      if (dragData.type === 'note') {
        const note = state.notes.find(n => n.id === dragData.id);
        if (!note) return;

        note.canvasId = canvas.id;
        if (canvas.folderId && !note.folderId) {
          note.folderId = canvas.folderId;
        }

        let cleanText = note.content || '';
        const sqlMatch = cleanText.match(/```(?:sql)?\s*[\r\n]+([\s\S]*?)[\r\n]+```/i);
        if (sqlMatch && sqlMatch[1] && sqlMatch[1].trim()) {
          cleanText = sqlMatch[1].trim();
        } else if (note.title) {
          const escapedTitle = note.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          cleanText = cleanText.replace(new RegExp(`^#\\s+${escapedTitle}\\s*\\n*`, 'i'), '').trim();
        }

        const newNode = {
          id: generateId('cnode'),
          x: dropX,
          y: dropY,
          width: cardWidth,
          height: cardHeight,
          noteId: note.id,
          title: note.title,
          text: cleanText,
          color: 'default'
        };

        canvas.nodes.push(newNode);
        selectedCanvasNodeId = newNode.id;
        activeColorPopoverNodeId = null;
        renderCanvasContent();
        renderFileTree();
        saveVault();
      } else if (dragData.type === 'canvas') {
        const otherCanvas = state.canvases && state.canvases.find(c => c.id === dragData.id);
        if (!otherCanvas || otherCanvas.id === canvas.id) return;

        const newNode = {
          id: generateId('cnode'),
          x: dropX,
          y: dropY,
          width: cardWidth,
          height: 100,
          title: otherCanvas.name,
          text: `Canvas: ${otherCanvas.nodes?.length || 0} cartões`,
          color: 'purple'
        };

        canvas.nodes.push(newNode);
        selectedCanvasNodeId = newNode.id;
        activeColorPopoverNodeId = null;
        renderCanvasContent();
        saveVault();
      } else if (dragData.type === 'folder') {
        const folder = getFolderById(dragData.id);
        if (!folder) return;

        const folderNotes = state.notes.filter(n => n.folderId === folder.id);
        if (folderNotes.length === 0) {
          const newNode = {
            id: generateId('cnode'),
            x: dropX,
            y: dropY,
            width: cardWidth,
            height: 90,
            title: `📁 ${folder.name}`,
            text: 'Pasta vazia',
            color: 'cyan'
          };
          canvas.nodes.push(newNode);
          selectedCanvasNodeId = newNode.id;
        } else {
          folderNotes.forEach((n, idx) => {
            const col = idx % 3;
            const row = Math.floor(idx / 3);

            let cleanText = n.content || '';
            if (n.title) {
              const escapedTitle = n.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              cleanText = cleanText.replace(new RegExp(`^#\\s+${escapedTitle}\\s*\\n*`, 'i'), '').trim();
            }

            canvas.nodes.push({
              id: generateId('cnode'),
              x: dropX + col * 280,
              y: dropY + row * 150,
              width: cardWidth,
              height: cardHeight,
              title: n.title,
              text: cleanText,
              color: 'default'
            });
          });
          selectedCanvasNodeId = null;
        }
        renderCanvasContent();
        saveVault();
      } else if (dragData.type === 'lake-table') {
        const tableName = dragData.tableName || dragData.name || 'tabela';
        let linkedNote = state.notes.find(n => n.title.toLowerCase() === tableName.toLowerCase());
        if (!linkedNote) {
          linkedNote = {
            id: generateId('note'),
            title: tableName,
            folderId: canvas.folderId || null,
            canvasId: canvas.id,
            content: `# ${tableName}\n\n\`\`\`sql\nselect * from ${tableName}\n\`\`\``,
            createdAt: Date.now(),
            updatedAt: Date.now()
          };
          state.notes.push(linkedNote);
        } else {
          linkedNote.canvasId = canvas.id;
          if (canvas.folderId && !linkedNote.folderId) linkedNote.folderId = canvas.folderId;
        }

        const newNode = {
          id: generateId('cnode'),
          x: dropX,
          y: dropY,
          width: cardWidth,
          height: cardHeight,
          noteId: linkedNote.id,
          title: tableName,
          text: `select * from ${tableName}`,
          color: 'default'
        };
        canvas.nodes.push(newNode);
        selectedCanvasNodeId = newNode.id;
        activeColorPopoverNodeId = null;
        renderCanvasContent();
        renderFileTree();
        saveVault();
        showToast(`Tabela "${tableName}" adicionada ao Canvas!`);
      } else if (dragData.type === 'lake-column') {
        const colName = dragData.columnName || dragData.name;
        const tableName = dragData.tableName || '';
        const cardTitle = colName;
        const sqlText = tableName ? `select ${colName} from ${tableName}` : `${colName}`;

        let linkedNote = state.notes.find(n => n.title.toLowerCase() === cardTitle.toLowerCase());
        if (!linkedNote) {
          linkedNote = {
            id: generateId('note'),
            title: cardTitle,
            folderId: canvas.folderId || null,
            canvasId: canvas.id,
            content: `# ${cardTitle}\n\n\`\`\`sql\n${sqlText}\n\`\`\``,
            createdAt: Date.now(),
            updatedAt: Date.now()
          };
          state.notes.push(linkedNote);
        } else {
          linkedNote.canvasId = canvas.id;
          if (canvas.folderId && !linkedNote.folderId) linkedNote.folderId = canvas.folderId;
        }

        const newNode = {
          id: generateId('cnode'),
          x: dropX,
          y: dropY,
          width: cardWidth,
          height: cardHeight,
          noteId: linkedNote.id,
          title: cardTitle,
          text: sqlText,
          color: 'default'
        };
        canvas.nodes.push(newNode);
        selectedCanvasNodeId = newNode.id;
        activeColorPopoverNodeId = null;
        renderCanvasContent();
        renderFileTree();
        saveVault();
      }
    });

    // Bottom Bar Buttons
    DOM.btnAddTextCard.addEventListener('click', () => {
      addCardToCanvas(getActiveCanvas()?.id);
    });

    DOM.btnAddNoteCard.addEventListener('click', () => {
      DOM.selectNoteModal.classList.remove('hidden');
      DOM.selectNoteInput.value = '';
      DOM.selectNoteInput.focus();
      renderSelectNoteModal('');
    });

    DOM.closeSelectNoteModal.addEventListener('click', () => {
      DOM.selectNoteModal.classList.add('hidden');
    });

    DOM.selectNoteModal.addEventListener('click', (e) => {
      if (e.target === DOM.selectNoteModal) DOM.selectNoteModal.classList.add('hidden');
    });

    DOM.btnAddMediaCard.addEventListener('click', async () => {
      const url = await showPromptDialog({
        title: 'Adicionar Mídia ao Fluxo',
        message: 'Insira a URL de uma imagem para o cartão:',
        placeholder: 'https://...',
        confirmText: 'Adicionar',
        icon: 'image'
      });
      if (!url || !url.trim()) return;
      const canvas = getActiveCanvas();
      if (!canvas) return;

      const rect = viewport.getBoundingClientRect();
      const centerX = (-canvasTransform.x + rect.width / 2) / canvasTransform.k;
      const centerY = (-canvasTransform.y + rect.height / 2) / canvasTransform.k;

      canvas.nodes.push({
        id: generateId('cnode'),
        x: Math.round(centerX - 150),
        y: Math.round(centerY - 100),
        width: 300,
        height: 200,
        title: 'Mídia',
        text: `<img src="${url}" style="width:100%;height:auto;border-radius:4px;" />`,
        color: 'default'
      });

      renderCanvasContent();
      saveVault();
    });

    DOM.btnDeleteCanvas.addEventListener('click', deleteCurrentCanvas);

    // Canvas SQL View & Query Events
    if (DOM.btnViewSql) {
      DOM.btnViewSql.addEventListener('click', showSqlViewModal);
    }
    if (DOM.btnRunSql) {
      DOM.btnRunSql.addEventListener('click', executeCanvasSQLView);
    }
    if (DOM.btnRunLoadJob) {
      DOM.btnRunLoadJob.addEventListener('click', executeCanvasLoadJob);
    }
    if (DOM.btnCanvasDestinationBadge) {
      DOM.btnCanvasDestinationBadge.addEventListener('click', () => openSaveResultModal());
    }
    if (DOM.btnDrawerConfigureJob) {
      DOM.btnDrawerConfigureJob.addEventListener('click', () => openSaveResultModal());
    }
    if (DOM.btnDismissJobPrompt) {
      DOM.btnDismissJobPrompt.addEventListener('click', () => {
        if (DOM.drawerJobPrompt) DOM.drawerJobPrompt.classList.add('hidden');
      });
    }
    if (DOM.btnCloseSqlModal) {
      DOM.btnCloseSqlModal.addEventListener('click', closeSqlViewModal);
    }
    if (DOM.btnModalCancel) {
      DOM.btnModalCancel.addEventListener('click', closeSqlViewModal);
    }
    if (DOM.sqlViewModal) {
      DOM.sqlViewModal.addEventListener('click', (e) => {
        if (e.target === DOM.sqlViewModal) closeSqlViewModal();
      });
    }
    if (DOM.btnCopySql) {
      DOM.btnCopySql.addEventListener('click', copySqlToClipboard);
    }
    if (DOM.btnModalRunSql) {
      DOM.btnModalRunSql.addEventListener('click', () => {
        closeSqlViewModal();
        executeCanvasSQLView();
      });
    }
    if (DOM.btnCloseDrawer) {
      DOM.btnCloseDrawer.addEventListener('click', () => {
        DOM.canvasDataDrawer.classList.add('hidden');
      });
    }
    if (DOM.btnToggleDrawerSize) {
      DOM.btnToggleDrawerSize.addEventListener('click', () => {
        DOM.canvasDataDrawer.classList.toggle('expanded');
      });
    }
    if (DOM.btnExportCsv) {
      DOM.btnExportCsv.addEventListener('click', exportResultToCSV);
    }
    if (DOM.btnFirstPage) {
      DOM.btnFirstPage.addEventListener('click', () => {
        queryResultData.page = 1;
        renderDataTable();
      });
    }
    if (DOM.btnPrevPage) {
      DOM.btnPrevPage.addEventListener('click', () => {
        if (queryResultData.page > 1) {
          queryResultData.page--;
          renderDataTable();
        }
      });
    }
    if (DOM.btnNextPage) {
      DOM.btnNextPage.addEventListener('click', () => {
        const totalPages = Math.max(1, Math.ceil(queryResultData.rowCount / queryResultData.pageSize));
        if (queryResultData.page < totalPages) {
          queryResultData.page++;
          renderDataTable();
        }
      });
    }
    if (DOM.btnLastPage) {
      DOM.btnLastPage.addEventListener('click', () => {
        const totalPages = Math.max(1, Math.ceil(queryResultData.rowCount / queryResultData.pageSize));
        queryResultData.page = totalPages;
        renderDataTable();
      });
    }
  }

  // ==========================================================================
  // CANVAS SQL VIEW (CTE PIPELINE) & DUCKDB QUERY RUNNER
  // ==========================================================================

  let queryResultData = {
    columns: [],
    rows: [],
    summary: [],
    rowCount: 0,
    executionTimeMs: 0,
    page: 1,
    pageSize: 50,
    sortColumn: null,
    sortDirection: 'asc'
  };

  function sanitizeSqlAlias(str) {
    if (!str) return '';
    return str
      .trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove acentos
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9_]/g, '')
      .toLowerCase();
  }

  function getCleanNodeAlias(node, fallbackIndex) {
    let raw = (node.title || '').trim();
    if (!raw) {
      // Check first line of body if it looks like a title/alias
      const lines = (node.text || '').trim().split('\n');
      if (lines.length > 1 && !lines[0].toLowerCase().startsWith('select') && !lines[0].toLowerCase().startsWith('with')) {
        raw = lines[0].replace(/^[#\s]+/, '').replace(/[:;-]+$/, '').trim();
      }
    }
    let clean = sanitizeSqlAlias(raw);
    if (!clean || clean === '_') {
      clean = `step_${fallbackIndex}`;
    }
    if (/^[0-9]/.test(clean)) {
      clean = `step_${clean}`;
    }
    return clean;
  }

  function extractCleanSQL(nodeText, nodeTitle) {
    if (!nodeText) return '';
    let text = nodeText.trim();
    
    // 1. If text contains a markdown ```sql ... ``` or ``` ... ``` block, extract the SQL inside it!
    const sqlBlockMatch = text.match(/```(?:sql)?\s*[\r\n]+([\s\S]*?)[\r\n]+```/i);
    if (sqlBlockMatch && sqlBlockMatch[1] && sqlBlockMatch[1].trim()) {
      text = sqlBlockMatch[1].trim();
    } else {
      if (nodeTitle) {
        const escaped = nodeTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        text = text.replace(new RegExp(`^#*\\s*${escaped}\\s*\\n*`, 'i'), '').trim();
      }
      // Remove any surrounding markdown backticks
      text = text.replace(/^```(?:sql)?\s*[\r\n]*/i, '').replace(/[\r\n]*```\s*$/i, '').trim();
    }
    // Remove trailing semicolons
    text = text.replace(/;+\s*$/, '').trim();
    return text;
  }

  function indentCode(codeStr, spaces = 2) {
    const pad = ' '.repeat(spaces);
    return codeStr.split('\n').map(line => line.length > 0 ? pad + line : '').join('\n');
  }

  function buildCanvasSQLView(canvas, targetNodeId = null) {
    if (!canvas || !Array.isArray(canvas.nodes) || canvas.nodes.length === 0) {
      return {
        success: false,
        error: 'O canvas atual não possui passos ou nós configurados.',
        sql: '',
        steps: []
      };
    }

    // Filter nodes with text or title
    const nodes = canvas.nodes.filter(n => {
      const hasText = (n.text || '').trim().length > 0;
      const hasTitle = (n.title || '').trim().length > 0;
      return hasText || hasTitle;
    });

    if (nodes.length === 0) {
      return {
        success: false,
        error: 'Nenhum cartão no canvas possui texto ou consulta SQL.',
        sql: '',
        steps: []
      };
    }

    const edges = Array.isArray(canvas.edges) ? canvas.edges : [];
    const nodeMap = new Map();

    nodes.forEach((n, idx) => {
      nodeMap.set(n.id, {
        id: n.id,
        x: n.x,
        y: n.y,
        title: n.title,
        text: n.text,
        alias: getCleanNodeAlias(n, idx + 1)
      });
    });

    // Deduplicate aliases if needed
    const aliasOccurrences = new Map();
    nodeMap.forEach(n => {
      const base = n.alias;
      if (aliasOccurrences.has(base)) {
        const count = aliasOccurrences.get(base) + 1;
        aliasOccurrences.set(base, count);
        n.alias = `${base}_${count}`;
      } else {
        aliasOccurrences.set(base, 1);
      }
    });

    // Build Graph for DAG Topological Sort
    const adj = new Map();
    const incoming = new Map();
    const inDegree = new Map();
    const outDegree = new Map();

    nodeMap.forEach(n => {
      adj.set(n.id, []);
      incoming.set(n.id, []);
      inDegree.set(n.id, 0);
      outDegree.set(n.id, 0);
    });

    edges.forEach(e => {
      if (nodeMap.has(e.fromNode) && nodeMap.has(e.toNode)) {
        adj.get(e.fromNode).push(e.toNode);
        incoming.get(e.toNode).push(e.fromNode);
        inDegree.set(e.toNode, (inDegree.get(e.toNode) || 0) + 1);
        outDegree.set(e.fromNode, (outDegree.get(e.fromNode) || 0) + 1);
      }
    });

    // Kahn's Algorithm
    const queue = nodes
      .filter(n => inDegree.get(n.id) === 0)
      .sort((a, b) => a.x - b.x || a.y - b.y)
      .map(n => n.id);

    const sortedIds = [];
    while (queue.length > 0) {
      const u = queue.shift();
      sortedIds.push(u);

      const neighbors = adj.get(u) || [];
      for (const v of neighbors) {
        inDegree.set(v, inDegree.get(v) - 1);
        if (inDegree.get(v) === 0) {
          queue.push(v);
        }
      }
    }

    // Include any nodes in cycle or unvisited
    nodes.forEach(n => {
      if (!sortedIds.includes(n.id)) {
        sortedIds.push(n.id);
      }
    });

    // Select final target step
    let finalNodeId = targetNodeId;
    if (!finalNodeId || !nodeMap.has(finalNodeId)) {
      const terminalNodes = sortedIds.filter(id => outDegree.get(id) === 0);
      if (terminalNodes.length > 0) {
        finalNodeId = terminalNodes[terminalNodes.length - 1];
      } else {
        finalNodeId = sortedIds[sortedIds.length - 1];
      }
    }

    const finalNode = nodeMap.get(finalNodeId);

    // If only 1 node in canvas:
    if (sortedIds.length === 1) {
      const single = nodeMap.get(sortedIds[0]);
      let rawSql = extractCleanSQL(single.text, single.title);
      if (!rawSql) rawSql = `SELECT * FROM ${single.alias}`;
      const sql = `WITH ${single.alias} AS (\n${indentCode(rawSql, 2)}\n)\nSELECT * FROM ${single.alias};`;
      return {
        success: true,
        sql,
        finalAlias: single.alias,
        stepsCount: 1,
        steps: [{ id: single.id, alias: single.alias, sql: rawSql }]
      };
    }

    // Multiple steps CTE
    const ctes = [];
    const stepsMeta = [];

    sortedIds.forEach(id => {
      const node = nodeMap.get(id);
      let rawSql = extractCleanSQL(node.text, node.title);

      // If user hasn't typed a full SELECT but connected from another step:
      if (!rawSql || (!rawSql.toLowerCase().startsWith('select') && !rawSql.toLowerCase().startsWith('with'))) {
        const parentIds = incoming.get(id) || [];
        if (parentIds.length === 1) {
          const parentNode = nodeMap.get(parentIds[0]);
          rawSql = `SELECT * FROM ${parentNode.alias}`;
        } else if (parentIds.length > 1) {
          const parentAliases = parentIds.map(pid => nodeMap.get(pid)?.alias).filter(Boolean);
          rawSql = `SELECT * FROM ${parentAliases[0]}`;
        } else {
          rawSql = `SELECT * FROM ${node.alias}`;
        }
      }

      ctes.push(`${node.alias} AS (\n${indentCode(rawSql, 2)}\n)`);
      stepsMeta.push({ id: node.id, alias: node.alias, sql: rawSql });
    });

    const targetAlias = finalNode ? finalNode.alias : nodeMap.get(sortedIds[sortedIds.length - 1]).alias;
    const sql = `WITH\n${ctes.join(',\n')}\nSELECT * FROM ${targetAlias};`;

    return {
      success: true,
      sql,
      finalAlias: targetAlias,
      stepsCount: sortedIds.length,
      steps: stepsMeta
    };
  }

  function showSqlViewModal() {
    const canvas = getActiveCanvas();
    if (!canvas) return;

    const viewResult = buildCanvasSQLView(canvas, selectedCanvasNodeId);
    if (!viewResult.success) {
      showAlertDialog({ title: 'Aviso de Validação', message: viewResult.error, type: 'warning' });
      return;
    }

    DOM.sqlViewCode.textContent = viewResult.sql;
    DOM.sqlTargetStepTag.textContent = `Saída: ${viewResult.finalAlias}`;
    DOM.sqlStepsCountTag.textContent = `${viewResult.stepsCount} ${viewResult.stepsCount === 1 ? 'passo' : 'passos'}`;
    DOM.copySqlText.textContent = 'Copiar SQL';
    DOM.sqlViewModal.classList.remove('hidden');
  }

  function closeSqlViewModal() {
    DOM.sqlViewModal.classList.add('hidden');
  }

  function copySqlToClipboard() {
    const sqlText = DOM.sqlViewCode.textContent;
    if (!sqlText) return;

    navigator.clipboard.writeText(sqlText).then(() => {
      DOM.copySqlText.textContent = 'Copiado!';
      setTimeout(() => {
        DOM.copySqlText.textContent = 'Copiar SQL';
      }, 2000);
    }).catch(err => {
      console.warn('Falha ao copiar:', err);
    });
  }

  let currentExecutedSql = '';

  async function runDuckDBQueryAndShowDrawer(sql, title = null, isFromCanvas = false) {
    currentExecutedSql = sql;
    if (DOM.drawerTitleText) {
      DOM.drawerTitleText.textContent = title || 'Resultados da Consulta';
    }

    // Open drawer and show loader
    DOM.canvasDataDrawer.classList.remove('hidden');
    DOM.drawerLoader.classList.remove('hidden');
    DOM.drawerError.classList.add('hidden');
    DOM.drawerEmpty.classList.add('hidden');
    DOM.drawerTableWrapper.classList.add('hidden');
    if (DOM.drawerJobPrompt) DOM.drawerJobPrompt.classList.add('hidden');
    DOM.drawerStats.textContent = 'Executando no DuckDB...';
    DOM.drawerTime.textContent = '';

    try {
      const response = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
      });

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (jsonErr) {
        DOM.drawerLoader.classList.add('hidden');
        DOM.drawerError.classList.remove('hidden');
        DOM.drawerErrorText.textContent = `Erro de resposta do servidor (${response.status} ${response.statusText}):\n${responseText.slice(0, 300) || 'Resposta vazia.'}\n\nDica: Certifique-se de iniciar o servidor pelo arquivo start.bat para carregar o backend Node.js com DuckDB.`;
        DOM.drawerStats.textContent = 'Erro HTTP';
        return;
      }

      DOM.drawerLoader.classList.add('hidden');

      if (!data.success) {
        DOM.drawerError.classList.remove('hidden');
        DOM.drawerErrorText.textContent = data.error || 'Erro desconhecido na execução DuckDB.';
        DOM.drawerStats.textContent = 'Erro';
        if (data.executionTimeMs) {
          DOM.drawerTime.textContent = `${data.executionTimeMs} ms`;
        }
        return;
      }

      queryResultData = {
        columns: data.columns || [],
        rows: data.rows || [],
        summary: data.summary || [],
        rowCount: data.rowCount || 0,
        executionTimeMs: data.executionTimeMs || 0,
        page: 1,
        pageSize: 50,
        sortColumn: null,
        sortDirection: 'asc'
      };

      DOM.drawerTableWrapper.classList.remove('hidden');
      renderDataTable();

      if (DOM.drawerJobPrompt) {
        const activeCanvas = getActiveCanvas();
        const hasJob = activeCanvas && state.savedJobs?.some(j => j.id === activeCanvas.outputJobId || j.canvasId === activeCanvas.id);
        if (isFromCanvas && !hasJob) {
          DOM.drawerJobPrompt.classList.remove('hidden');
        } else {
          DOM.drawerJobPrompt.classList.add('hidden');
        }
      }

    } catch (err) {
      DOM.drawerLoader.classList.add('hidden');
      DOM.drawerError.classList.remove('hidden');
      DOM.drawerErrorText.textContent = 'Falha de comunicação com o servidor DuckDB: ' + err.message;
      DOM.drawerStats.textContent = 'Erro de rede';
    }
  }

  async function executeCanvasSQLView() {
    const canvas = getActiveCanvas();
    if (!canvas) return;

    const viewResult = buildCanvasSQLView(canvas, selectedCanvasNodeId);
    if (!viewResult.success) {
      showAlertDialog({ title: 'Aviso de Validação', message: viewResult.error, type: 'warning' });
      return;
    }

    let title = `Pipeline View: ${canvas.name}`;
    if (selectedCanvasNodeId) {
      const selectedNode = canvas.nodes.find(n => n.id === selectedCanvasNodeId);
      if (selectedNode) title = `Step: ${selectedNode.title || 'Selecionado'}`;
    }

    runDuckDBQueryAndShowDrawer(viewResult.sql, title, true);
  }

  function formatKaggleNumber(num) {
    if (num === null || num === undefined || isNaN(num)) return '';
    const abs = Math.abs(num);
    if (abs >= 1000000) return (num / 1000000).toFixed(1).replace('.0', '') + ' mi';
    if (abs >= 1000) return (num / 1000).toFixed(1).replace('.0', '') + ' mil';
    if (Number.isInteger(num)) return num.toString();
    return Number(num.toFixed(2)).toString();
  }

  function computeColumnProfiles(columns, rows, summary = []) {
    const profiles = {};
    const totalRows = rows.length;

    columns.forEach(col => {
      const meta = (summary && summary.find(s => s.column_name === col)) || {};
      const rawType = (meta.column_type || '').toUpperCase();

      let isNumeric = ['INT', 'BIGINT', 'DOUBLE', 'FLOAT', 'DECIMAL', 'HUGEINT', 'TINYINT', 'SMALLINT', 'REAL', 'NUMERIC'].some(t => rawType.includes(t));
      let isDate = ['DATE', 'TIME', 'TIMESTAMP'].some(t => rawType.includes(t));
      let isBool = ['BOOL'].some(t => rawType.includes(t));

      // Infer if not provided by DuckDB metadata
      if (!isNumeric && !isDate && !isBool && !rawType) {
        for (let r = 0; r < Math.min(rows.length, 50); r++) {
          const v = rows[r][col];
          if (v !== null && v !== undefined && v !== '') {
            if (typeof v === 'number') isNumeric = true;
            else if (typeof v === 'boolean') isBool = true;
            else if (!isNaN(Date.parse(v)) && (String(v).includes('-') || String(v).includes('/'))) isDate = true;
            break;
          }
        }
      }

      let typeCategory = 'text';
      let typeLabel = rawType || 'VARCHAR';
      let typeIcon = 'Abc';

      if (isNumeric) {
        typeCategory = 'numeric';
        typeIcon = '#';
        if (!typeLabel) typeLabel = 'NUMERIC';
      } else if (isDate) {
        typeCategory = 'date';
        typeIcon = '📅';
        if (!typeLabel) typeLabel = 'TIMESTAMP';
      } else if (isBool) {
        typeCategory = 'bool';
        typeIcon = '✓';
        if (!typeLabel) typeLabel = 'BOOLEAN';
      }

      let nullCount = 0;
      const freqMap = new Map();
      const numVals = [];

      for (let i = 0; i < totalRows; i++) {
        const val = rows[i][col];
        if (val === null || val === undefined || val === '') {
          nullCount++;
        } else {
          const sVal = String(val);
          freqMap.set(sVal, (freqMap.get(sVal) || 0) + 1);
          if (isNumeric) {
            const nVal = Number(val);
            if (!isNaN(nVal)) numVals.push(nVal);
          }
        }
      }

      const nullPct = totalRows > 0 ? (nullCount / totalRows) * 100 : (parseFloat(meta.null_percentage) || 0);
      const uniqueCount = meta.approx_unique || freqMap.size;

      const profile = {
        col,
        typeCategory,
        typeLabel,
        typeIcon,
        nullPct: Math.round(nullPct * 10) / 10,
        uniqueCount,
        totalRows
      };

      if (isNumeric && numVals.length > 0) {
        const minVal = meta.min !== undefined && meta.min !== null ? Number(meta.min) : Math.min(...numVals);
        const maxVal = meta.max !== undefined && meta.max !== null ? Number(meta.max) : Math.max(...numVals);
        profile.min = isNaN(minVal) ? (numVals.length ? Math.min(...numVals) : 0) : minVal;
        profile.max = isNaN(maxVal) ? (numVals.length ? Math.max(...numVals) : 0) : maxVal;
        profile.avg = meta.avg || (numVals.reduce((a, b) => a + b, 0) / (numVals.length || 1)).toFixed(2);

        // 10 Histogram buckets
        const numBuckets = 10;
        const buckets = new Array(numBuckets).fill(0);
        const span = profile.max - profile.min;
        if (span === 0) {
          buckets[4] = numVals.length;
        } else {
          numVals.forEach(v => {
            let bIdx = Math.floor(((v - profile.min) / span) * numBuckets);
            if (bIdx >= numBuckets) bIdx = numBuckets - 1;
            if (bIdx < 0) bIdx = 0;
            buckets[bIdx]++;
          });
        }
        profile.buckets = buckets;
        profile.maxBucket = Math.max(...buckets, 1);
      } else {
        const sortedFreq = Array.from(freqMap.entries()).sort((a, b) => b[1] - a[1]);
        const isHighCardinality = uniqueCount > 20 && (uniqueCount / (totalRows || 1)) > 0.6;

        profile.isHighCardinality = isHighCardinality;
        if (!isHighCardinality) {
          const top2 = sortedFreq.slice(0, 2);
          const top2Count = top2.reduce((sum, item) => sum + item[1], 0);
          const othersCount = totalRows - nullCount - top2Count;

          profile.topItems = top2.map(([name, count]) => ({
            name,
            count,
            pct: Math.round((count / (totalRows || 1)) * 100)
          }));

          if (othersCount > 0) {
            profile.others = {
              count: othersCount,
              pct: Math.round((othersCount / (totalRows || 1)) * 100),
              remainingDistinct: sortedFreq.length - 2
            };
          }
        }
      }

      profiles[col] = profile;
    });

    return profiles;
  }

  function renderKaggleCard(prof) {
    const nullBadgeHtml = prof.nullPct > 0 
      ? `<span class="kaggle-null-badge" title="${prof.nullPct}% de valores nulos">[nulo] ${prof.nullPct}%</span>` 
      : '';

    if (prof.typeCategory === 'numeric' && prof.buckets) {
      const barsHtml = prof.buckets.map((bCount, idx) => {
        const heightPct = Math.max(8, Math.round((bCount / prof.maxBucket) * 100));
        return `<div class="kaggle-hist-bar" style="height:${heightPct}%;" title="Intervalo ${idx + 1}: ${bCount} itens"></div>`;
      }).join('');

      return `
        <div class="kaggle-card kaggle-card-hist">
          <div class="kaggle-card-top-info">${nullBadgeHtml}</div>
          <div class="kaggle-hist-container">${barsHtml}</div>
          <div class="kaggle-hist-labels">
            <span class="hist-label-min" title="Mínimo: ${prof.min}">${formatKaggleNumber(prof.min)}</span>
            <span class="hist-label-max" title="Máximo: ${prof.max}">${formatKaggleNumber(prof.max)}</span>
          </div>
        </div>
      `;
    }

    if (prof.isHighCardinality) {
      return `
        <div class="kaggle-card kaggle-card-unique">
          <div class="kaggle-card-top-info">${nullBadgeHtml}</div>
          <div class="kaggle-unique-number">${prof.uniqueCount.toLocaleString('pt-BR')}</div>
          <div class="kaggle-unique-label">valores únicos</div>
        </div>
      `;
    }

    let itemsHtml = '';
    if (prof.topItems && prof.topItems.length > 0) {
      itemsHtml += prof.topItems.map(item => `
        <div class="kaggle-cat-item">
          <div class="kaggle-cat-bar" style="width: ${Math.max(4, item.pct)}%;"></div>
          <span class="kaggle-cat-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name || '(vazio)')}</span>
          <span class="kaggle-cat-pct">${item.pct}%</span>
        </div>
      `).join('');
    }
    if (prof.others) {
      itemsHtml += `
        <div class="kaggle-cat-item is-others">
          <div class="kaggle-cat-bar" style="width: ${Math.max(4, prof.others.pct)}%;"></div>
          <span class="kaggle-cat-name">Outros (${prof.others.remainingDistinct > 0 ? prof.others.remainingDistinct : prof.others.count})</span>
          <span class="kaggle-cat-pct">${prof.others.pct}%</span>
        </div>
      `;
    }
    if (!itemsHtml) {
      itemsHtml = `<div class="kaggle-unique-label" style="margin-top:10px;">${prof.uniqueCount} valores únicos</div>`;
    }

    return `
      <div class="kaggle-card kaggle-card-cat">
        <div class="kaggle-card-top-info">${nullBadgeHtml}</div>
        <div class="kaggle-cat-list">${itemsHtml}</div>
      </div>
    `;
  }

  function renderDataTable() {
    const { columns, rows, rowCount, executionTimeMs, page, pageSize, summary } = queryResultData;

    DOM.drawerStats.textContent = `${rowCount.toLocaleString('pt-BR')} linhas • ${columns.length} colunas`;
    DOM.drawerTime.textContent = `${executionTimeMs} ms`;

    if (rowCount === 0) {
      DOM.drawerTableWrapper.classList.add('hidden');
      DOM.drawerEmpty.classList.remove('hidden');
      DOM.drawerPageInfo.textContent = 'Página 0 de 0';
      DOM.btnFirstPage.disabled = true;
      DOM.btnPrevPage.disabled = true;
      DOM.btnNextPage.disabled = true;
      DOM.btnLastPage.disabled = true;
      return;
    }

    DOM.drawerEmpty.classList.add('hidden');
    DOM.drawerTableWrapper.classList.remove('hidden');

    const totalPages = Math.max(1, Math.ceil(rowCount / pageSize));
    DOM.drawerPageInfo.textContent = `Página ${page} de ${totalPages}`;
    DOM.btnFirstPage.disabled = page === 1;
    DOM.btnPrevPage.disabled = page === 1;
    DOM.btnNextPage.disabled = page === totalPages;
    DOM.btnLastPage.disabled = page === totalPages;

    const profiles = computeColumnProfiles(columns, rows, summary);

    // Build Table Header (Row 1: Title, Row 2: Kaggle Profiling Cards)
    const titleColsHtml = columns.map(col => {
      const prof = profiles[col] || { typeCategory: 'text', typeIcon: 'Abc', typeLabel: 'VARCHAR' };
      const isSorted = queryResultData.sortColumn === col;
      const sortArrow = isSorted ? (queryResultData.sortDirection === 'asc' ? '▲' : '▼') : '↕';
      const sortClass = isSorted ? 'is-sorted' : '';

      return `
        <th class="kaggle-th-title ${sortClass}" data-col="${escapeHtml(col)}" title="Clique para ordenar por ${escapeHtml(col)}">
          <div class="kaggle-th-inner">
            <div class="kaggle-th-left">
              <span class="kaggle-type-icon badge-${prof.typeCategory}">${escapeHtml(prof.typeIcon)}</span>
              <span class="kaggle-col-name">${escapeHtml(col)}</span>
            </div>
            <div class="kaggle-th-right">
              <span class="kaggle-type-tag">${escapeHtml(prof.typeLabel)}</span>
              <span class="kaggle-sort-icon">${sortArrow}</span>
            </div>
          </div>
        </th>
      `;
    }).join('');

    const cardColsHtml = columns.map(col => {
      const prof = profiles[col];
      return `
        <th class="kaggle-th-card">
          ${renderKaggleCard(prof)}
        </th>
      `;
    }).join('');

    DOM.dataTableHead.innerHTML = `
      <tr class="kaggle-row-title">
        <th class="kaggle-col-index-th" style="width: 48px; text-align: center;">#</th>
        ${titleColsHtml}
      </tr>
      <tr class="kaggle-row-card">
        <th class="kaggle-col-index-th kaggle-index-card" style="width: 48px; text-align: center;">
          <span style="font-size: 10px; color: #71717a; text-transform: uppercase; font-weight: 700;">Resumo</span>
        </th>
        ${cardColsHtml}
      </tr>
    `;

    // Add sort listener on column title clicks
    DOM.dataTableHead.querySelectorAll('.kaggle-th-title').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.col;
        if (!col) return;
        if (queryResultData.sortColumn === col) {
          queryResultData.sortDirection = queryResultData.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
          queryResultData.sortColumn = col;
          queryResultData.sortDirection = 'asc';
        }

        const dir = queryResultData.sortDirection === 'asc' ? 1 : -1;
        queryResultData.rows.sort((a, b) => {
          const valA = a[col];
          const valB = b[col];
          if (valA === valB) return 0;
          if (valA === null || valA === undefined) return 1;
          if (valB === null || valB === undefined) return -1;
          if (typeof valA === 'number' && typeof valB === 'number') {
            return (valA - valB) * dir;
          }
          return String(valA).localeCompare(String(valB), undefined, { numeric: true }) * dir;
        });

        queryResultData.page = 1;
        renderDataTable();
      });
    });

    // Build Table Body for current page
    const startIdx = (page - 1) * pageSize;
    const endIdx = Math.min(rowCount, startIdx + pageSize);
    const pageRows = rows.slice(startIdx, endIdx);

    DOM.dataTableBody.innerHTML = pageRows.map((row, i) => {
      const rowNum = startIdx + i + 1;
      const cells = columns.map(col => {
        const val = row[col];
        const displayVal = val === null || val === undefined ? '<span style="color:#666;font-style:italic;">null</span>' : escapeHtml(String(val));
        const titleAttr = val !== null && val !== undefined ? `title="${escapeHtml(String(val))}"` : '';
        return `<td ${titleAttr}>${displayVal}</td>`;
      }).join('');

      return `<tr><td style="color:#71717a;text-align:center;font-weight:600;">${rowNum}</td>${cells}</tr>`;
    }).join('');
  }

  function exportResultToCSV() {
    const { columns, rows } = queryResultData;
    if (!rows || rows.length === 0) {
      showToast('Não há dados para exportar.');
      return;
    }

    const headerLine = columns.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';');
    const rowLines = rows.map(r => {
      return columns.map(c => {
        const v = r[c];
        if (v === null || v === undefined) return '""';
        return `"${String(v).replace(/"/g, '""')}"`;
      }).join(';');
    });

    const csvContent = '\uFEFF' + [headerLine, ...rowLines].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const canvasName = getActiveCanvas()?.name || 'view';
    link.setAttribute('href', url);
    link.setAttribute('download', `resultado_${canvasName}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function renderSelectNoteModal(query) {
    const q = query.toLowerCase().trim();
    DOM.selectNoteResults.innerHTML = '';

    const matchingNotes = state.notes.filter(n => !q || n.title.toLowerCase().includes(q));
    if (matchingNotes.length === 0) {
      DOM.selectNoteResults.innerHTML = '<div class="empty-hint" style="padding:16px;text-align:center;">Nenhuma nota encontrada.</div>';
      return;
    }

    matchingNotes.forEach(note => {
      const item = document.createElement('div');
      item.className = 'switcher-item';
      item.innerHTML = `
        <div class="switcher-item-left">
          <svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/></svg>
          <span>${escapeHtml(note.title)}</span>
        </div>
        <span class="switcher-folder-label">Inserir no Canvas</span>
      `;
      item.addEventListener('click', () => {
        DOM.selectNoteModal.classList.add('hidden');
        insertNoteToCanvas(note);
      });
      DOM.selectNoteResults.appendChild(item);
    });
  }

  DOM.selectNoteInput.addEventListener('input', (e) => {
    renderSelectNoteModal(e.target.value);
  });

  function insertNoteToCanvas(note) {
    const canvas = getActiveCanvas();
    if (!canvas) return;

    const rect = DOM.canvasViewport.getBoundingClientRect();
    const centerX = (-canvasTransform.x + rect.width / 2) / canvasTransform.k;
    const centerY = (-canvasTransform.y + rect.height / 2) / canvasTransform.k;

    let cardText = note.content || '';
    const sqlMatch = cardText.match(/```(?:sql)?\s*[\r\n]+([\s\S]*?)[\r\n]+```/i);
    if (sqlMatch && sqlMatch[1] && sqlMatch[1].trim()) {
      cardText = sqlMatch[1].trim();
    } else if (note.title) {
      const escapedTitle = note.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      cardText = cardText.replace(new RegExp(`^#\\s+${escapedTitle}\\s*\\n*`, 'i'), '').trim();
    }

    const newNode = {
      id: generateId('cnode'),
      x: Math.round(centerX - 130),
      y: Math.round(centerY - 60),
      width: 260,
      height: 120,
      noteId: note.id,
      title: note.title,
      text: cardText,
      color: 'default'
    };

    note.canvasId = canvas.id;
    if (canvas.folderId && !note.folderId) {
      note.folderId = canvas.folderId;
    }

    canvas.nodes.push(newNode);
    selectedCanvasNodeId = newNode.id;
    renderCanvasContent();
    renderFileTree();
    saveVault();
  }

  // Synchronize vault note changes directly to all linked canvas cards
  function syncNoteToCanvases(note) {
    if (!note || !state.canvases) return;
    let anyChanged = false;
    state.canvases.forEach(canvas => {
      if (!Array.isArray(canvas.nodes)) return;
      canvas.nodes.forEach(node => {
        if (node.noteId === note.id) {
          node.title = note.title;
          const sqlMatch = (note.content || '').match(/```(?:sql)?\s*[\r\n]+([\s\S]*?)[\r\n]+```/i);
          if (sqlMatch && sqlMatch[1] && sqlMatch[1].trim()) {
            node.text = sqlMatch[1].trim();
          } else {
            let clean = note.content || '';
            if (note.title) {
              const escapedTitle = note.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              clean = clean.replace(new RegExp(`^#\\s+${escapedTitle}\\s*\\n*`, 'i'), '').trim();
            }
            node.text = clean;
          }
          anyChanged = true;
        }
      });
    });

    if (anyChanged) {
      const activeCanvas = getActiveCanvas();
      if (activeCanvas && !DOM.canvasWorkspace.classList.contains('hidden')) {
        renderCanvasContent();
      }
    }
  }

  // Toast Notification
  let activeToastTimeout = null;
  function showToast(message, duration = 2500) {
    let toast = document.getElementById('obsidian-global-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'obsidian-global-toast';
      toast.className = 'obsidian-toast';
      document.body.appendChild(toast);
    }

    toast.innerHTML = `
      <svg viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      <span>${escapeHtml(message)}</span>
    `;

    toast.classList.add('show');
    if (activeToastTimeout) clearTimeout(activeToastTimeout);
    activeToastTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }

  // Add Table Card to Active Canvas
  function addTableCardToCanvas(tableName) {
    let currentCanvas = getActiveCanvas();
    if (!currentCanvas) {
      if (state.canvases && state.canvases.length > 0) {
        openCanvas(state.canvases[0].id);
        currentCanvas = getActiveCanvas();
      } else {
        createNewCanvas('fluxo');
        currentCanvas = getActiveCanvas();
      }
    }
    if (!currentCanvas) return;

    if (DOM.canvasWorkspace.classList.contains('hidden')) {
      openCanvas(currentCanvas.id);
    }

    const rect = DOM.canvasViewport.getBoundingClientRect();
    const centerX = (-canvasTransform.x + rect.width / 2) / canvasTransform.k;
    const centerY = (-canvasTransform.y + rect.height / 2) / canvasTransform.k;
    const offset = ((currentCanvas.nodes?.length || 0) % 6) * 30;

    const newNode = {
      id: generateId('cnode'),
      x: Math.round(centerX - 130 + offset),
      y: Math.round(centerY - 60 + offset),
      width: 260,
      height: 120,
      title: tableName,
      text: `select * from ${tableName}`,
      color: 'default'
    };

    currentCanvas.nodes.push(newNode);
    selectedCanvasNodeId = newNode.id;
    activeColorPopoverNodeId = null;
    renderCanvasContent();
    saveVault();
    showToast(`Tabela "${tableName}" adicionada ao Canvas!`);
  }

  // ==========================================================================
  // DATA LAKE EXPLORER (Conexões, Pastas, Tabelas e Drill-Down de Campos)
  // ==========================================================================
  let lakeData = { folders: [], tables: [] };
  let lakeExpandedFolders = new Set();
  let lakeExpandedTables = new Set();
  let lakeSearchTerm = '';
  let isLoadingLake = false;
  let availableLakeFolders = { localFolders: ['lake'], s3Folders: ['dvd_flow'], s3Bucket: '' };
  let selectedUploadFile = null;

  async function loadAvailableFolders() {
    try {
      const res = await fetch('/api/lake/folders');
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          availableLakeFolders = data;
        }
      }
    } catch (e) {
      console.warn('Erro ao carregar lista de pastas do lake:', e);
    }
  }

  function populateFolderSelect(selectElement, defaultFolder = '') {
    if (!selectElement) return;
    selectElement.innerHTML = '';
    
    // Optgroup S3
    const s3Group = document.createElement('optgroup');
    s3Group.label = 'AWS S3 (Nuvem)';
    const s3Folders = (availableLakeFolders && Array.isArray(availableLakeFolders.s3Folders) && availableLakeFolders.s3Folders.length > 0)
      ? availableLakeFolders.s3Folders
      : ['dvd_flow'];
    s3Folders.forEach(f => {
      const opt = document.createElement('option');
      opt.value = JSON.stringify({ folder: f, isS3: true });
      opt.textContent = `☁ ${f} (S3)`;
      if (f === defaultFolder) opt.selected = true;
      s3Group.appendChild(opt);
    });
    selectElement.appendChild(s3Group);

    // Optgroup Local
    const localGroup = document.createElement('optgroup');
    localGroup.label = 'Lake Local (Disco)';
    const localFolders = (availableLakeFolders && Array.isArray(availableLakeFolders.localFolders) && availableLakeFolders.localFolders.length > 0)
      ? availableLakeFolders.localFolders
      : ['lake'];
    localFolders.forEach(f => {
      const opt = document.createElement('option');
      opt.value = JSON.stringify({ folder: f, isS3: false });
      opt.textContent = `📁 ${f} (Local)`;
      if (f === defaultFolder) opt.selected = true;
      localGroup.appendChild(opt);
    });
    selectElement.appendChild(localGroup);
  }

  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // --- Modal 1: Nova Pasta ---
  function openNewLakeFolderModal() {
    if (!DOM.modalNewLakeFolder) return;
    DOM.modalNewLakeFolder.classList.remove('hidden');
    DOM.inputNewFolderName.value = '';
    setTimeout(() => DOM.inputNewFolderName && DOM.inputNewFolderName.focus(), 50);
  }

  function closeNewLakeFolderModal() {
    if (DOM.modalNewLakeFolder) DOM.modalNewLakeFolder.classList.add('hidden');
  }

  async function handleCreateNewLakeFolder() {
    const folderName = DOM.inputNewFolderName.value.trim();
    if (!folderName) {
      showToast('Por favor, informe um nome para a pasta.');
      return;
    }
    const destRadio = document.querySelector('input[name="folder-dest"]:checked');
    const isS3 = destRadio ? destRadio.value === 's3' : true;

    DOM.btnSubmitNewFolder.disabled = true;
    DOM.btnSubmitNewFolder.textContent = 'Criando...';

    try {
      const res = await fetch('/api/lake/create-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: folderName, isS3 })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Falha ao criar pasta');

      showToast(`Pasta "${folderName}" criada no ${isS3 ? 'S3' : 'Lake Local'}!`);
      closeNewLakeFolderModal();
      await loadAvailableFolders();
      await loadLakeData(true);
      lakeExpandedFolders.add(folderName);
    } catch (err) {
      showToast('Erro ao criar pasta: ' + err.message);
    } finally {
      DOM.btnSubmitNewFolder.disabled = false;
      DOM.btnSubmitNewFolder.innerHTML = `
        <svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
        <span>Criar Pasta</span>
      `;
    }
  }

  // --- Modal 2: Upload de Dados ---
  async function openUploadLakeModal(targetFolder = '') {
    if (!DOM.modalUploadLakeData) return;
    await loadAvailableFolders();
    populateFolderSelect(DOM.selectUploadFolder, targetFolder);
    selectedUploadFile = null;
    if (DOM.lakeFileInput) DOM.lakeFileInput.value = '';
    if (DOM.lakeSelectedFileInfo) DOM.lakeSelectedFileInfo.classList.add('hidden');
    if (DOM.lakeUploadProgressWrap) DOM.lakeUploadProgressWrap.classList.add('hidden');
    if (DOM.lakeUploadProgressFill) DOM.lakeUploadProgressFill.style.width = '0%';
    if (DOM.inputUploadTableName) DOM.inputUploadTableName.value = '';
    if (DOM.btnSubmitUpload) DOM.btnSubmitUpload.disabled = true;
    DOM.modalUploadLakeData.classList.remove('hidden');
  }

  function closeUploadLakeModal() {
    if (DOM.modalUploadLakeData) DOM.modalUploadLakeData.classList.add('hidden');
  }

  function handleFileSelected(file) {
    if (!file) return;
    selectedUploadFile = file;
    if (DOM.lakeFileNameDisplay) DOM.lakeFileNameDisplay.textContent = file.name;
    if (DOM.lakeFileSizeDisplay) DOM.lakeFileSizeDisplay.textContent = `(${formatBytes(file.size)})`;
    if (DOM.lakeSelectedFileInfo) DOM.lakeSelectedFileInfo.classList.remove('hidden');

    const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_]/g, '_');
    if (DOM.inputUploadTableName && !DOM.inputUploadTableName.value) {
      DOM.inputUploadTableName.value = baseName;
    }
    if (DOM.btnSubmitUpload) DOM.btnSubmitUpload.disabled = false;
  }

  async function handleStartUpload() {
    if (!selectedUploadFile) return;

    let targetInfo;
    try {
      targetInfo = JSON.parse(DOM.selectUploadFolder.value);
    } catch (e) {
      targetInfo = { folder: 'dvd_flow', isS3: true };
    }

    const folder = targetInfo.folder;
    const isS3 = targetInfo.isS3;
    const customTableName = (DOM.inputUploadTableName ? DOM.inputUploadTableName.value : '').trim();
    const compress = DOM.checkCompressParquet ? DOM.checkCompressParquet.checked : true;

    DOM.btnSubmitUpload.disabled = true;
    DOM.lakeUploadProgressWrap.classList.remove('hidden');
    DOM.lakeUploadStatusText.textContent = 'Iniciando upload...';
    DOM.lakeUploadProgressFill.style.width = '10%';

    try {
      if (isS3) {
        DOM.lakeUploadStatusText.textContent = 'Obtendo autorização segura do S3...';
        const presignedRes = await fetch('/api/lake/presigned-upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ folder, filename: selectedUploadFile.name })
        });
        const presignedData = await presignedRes.json();
        if (!presignedData.success) throw new Error(presignedData.error || 'Falha ao autorizar upload no S3');

        DOM.lakeUploadStatusText.textContent = 'Enviando arquivo diretamente para AWS S3...';
        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('PUT', presignedData.uploadUrl, true);
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const pct = Math.round((e.loaded / e.total) * 75) + 10;
              DOM.lakeUploadProgressFill.style.width = `${pct}%`;
              DOM.lakeUploadStatusText.textContent = `Enviando para S3: ${formatBytes(e.loaded)} de ${formatBytes(e.total)} (${Math.round((e.loaded / e.total) * 100)}%)`;
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else reject(new Error(`Erro no envio para o S3: HTTP ${xhr.status}`));
          };
          xhr.onerror = () => reject(new Error('Erro de rede ao enviar para o S3.'));
          xhr.send(selectedUploadFile);
        });

        if (compress) {
          DOM.lakeUploadStatusText.textContent = 'Otimizando dados: convertendo para Parquet comprimido (ZSTD)...';
          DOM.lakeUploadProgressFill.style.width = '90%';
          const convRes = await fetch('/api/lake/convert-file', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              source: presignedData.s3Uri,
              folder: folder,
              targetName: customTableName,
              isS3: true,
              compressToParquet: true,
              deleteSource: true
            })
          });
          const convData = await convRes.json();
          if (!convData.success) throw new Error(convData.error || 'Falha ao converter para Parquet');
        }
      } else {
        DOM.lakeUploadStatusText.textContent = 'Enviando para o Lake Local...';
        const url = `/api/lake/upload-local?folder=${encodeURIComponent(folder)}&filename=${encodeURIComponent(selectedUploadFile.name)}&compress=${compress ? '1' : '0'}`;
        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', url, true);
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const pct = Math.round((e.loaded / e.total) * 75) + 10;
              DOM.lakeUploadProgressFill.style.width = `${pct}%`;
              DOM.lakeUploadStatusText.textContent = `Enviando: ${formatBytes(e.loaded)} de ${formatBytes(e.total)} (${Math.round((e.loaded / e.total) * 100)}%)`;
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else reject(new Error(`Erro no envio local: HTTP ${xhr.status}`));
          };
          xhr.onerror = () => reject(new Error('Erro de rede no upload local.'));
          xhr.send(selectedUploadFile);
        });
      }

      DOM.lakeUploadProgressFill.style.width = '100%';
      DOM.lakeUploadStatusText.textContent = 'Concluído com sucesso!';
      showToast(`Arquivo "${selectedUploadFile.name}" adicionado ao Lake com sucesso!`);
      closeUploadLakeModal();
      await loadLakeData(true);
      lakeExpandedFolders.add(folder);
    } catch (err) {
      showToast('Erro no upload: ' + err.message);
      DOM.lakeUploadStatusText.textContent = 'Erro: ' + err.message;
    } finally {
      DOM.btnSubmitUpload.disabled = false;
    }
  }

  // --- Canvas Destination Badge & Load Jobs Management ---
  function updateCanvasDestinationBadge() {
    const canvas = getActiveCanvas();
    if (!canvas || !DOM.canvasDestLabel) return;

    let job = null;
    if (state.savedJobs && Array.isArray(state.savedJobs)) {
      if (canvas.outputJobId) {
        job = state.savedJobs.find(j => j.id === canvas.outputJobId);
      }
      if (!job) {
        job = state.savedJobs.find(j => j.canvasId === canvas.id);
      }
    }

    if (job) {
      const modeLabel = (job.writeMode || 'overwrite').toUpperCase();
      DOM.canvasDestLabel.textContent = `📦 ${job.folder}/${job.tableName} (${modeLabel})`;
      if (DOM.btnCanvasDestinationBadge) {
        DOM.btnCanvasDestinationBadge.classList.add('has-dest');
        DOM.btnCanvasDestinationBadge.title = `Saída configurada: ${job.name} -> ${job.folder}/${job.tableName}.${job.format} [${modeLabel}]. Clique para editar.`;
      }
    } else {
      DOM.canvasDestLabel.textContent = '+ Configurar Saída';
      if (DOM.btnCanvasDestinationBadge) {
        DOM.btnCanvasDestinationBadge.classList.remove('has-dest');
        DOM.btnCanvasDestinationBadge.title = 'Configurar destino e estratégia de carga no Lake';
      }
    }
  }

  // --- Modal: Configurar / Salvar Job de Carga no Lake ---
  async function openSaveResultModal(targetJobId = null) {
    if (!DOM.modalSaveResultLake) return;

    try {
      await loadAvailableFolders();
    } catch (e) {}

    const activeCanvas = getActiveCanvas();
    let job = null;
    if (targetJobId && state.savedJobs) {
      job = state.savedJobs.find(j => j.id === targetJobId);
    } else if (activeCanvas && state.savedJobs) {
      if (activeCanvas.outputJobId) {
        job = state.savedJobs.find(j => j.id === activeCanvas.outputJobId);
      }
      if (!job) {
        job = state.savedJobs.find(j => j.canvasId === activeCanvas.id);
      }
    }

    if (job) {
      // Editing existing job
      if (DOM.modalJobHeading) DOM.modalJobHeading.textContent = 'Editar Job de Carga no Data Lake';
      DOM.modalSaveResultLake.dataset.editingJobId = job.id;

      if (DOM.inputSaveJobName) DOM.inputSaveJobName.value = job.name || '';
      populateFolderSelect(DOM.selectSaveResultFolder, job.folder || 'lake/jobs');
      if (DOM.inputSaveResultName) DOM.inputSaveResultName.value = job.tableName || '';

      const modeRadio = document.querySelector(`input[name="job-write-mode"][value="${job.writeMode || 'overwrite'}"]`);
      if (modeRadio) modeRadio.checked = true;

      if (DOM.inputJobMergeKey) DOM.inputJobMergeKey.value = job.mergeKey || '';
      if (DOM.groupJobMergeKey) {
        if (job.writeMode === 'merge') DOM.groupJobMergeKey.classList.remove('hidden');
        else DOM.groupJobMergeKey.classList.add('hidden');
      }

      const fmtRadio = document.querySelector(`input[name="save-result-format"][value="${job.format || 'parquet'}"]`);
      if (fmtRadio) fmtRadio.checked = true;

    } else {
      // New job configuration
      if (DOM.modalJobHeading) DOM.modalJobHeading.textContent = 'Configurar Job de Carga no Data Lake';
      delete DOM.modalSaveResultLake.dataset.editingJobId;

      const canvasName = (activeCanvas && (activeCanvas.name || activeCanvas.title)) || 'Fluxo';
      if (DOM.inputSaveJobName) DOM.inputSaveJobName.value = `Carga ${canvasName}`;
      populateFolderSelect(DOM.selectSaveResultFolder, 'lake/jobs');

      const defaultTableName = String(canvasName).toLowerCase().replace(/[^a-z0-9_]/g, '_');
      if (DOM.inputSaveResultName) DOM.inputSaveResultName.value = defaultTableName || 'tabela_lake';

      const defaultModeRadio = document.querySelector('input[name="job-write-mode"][value="overwrite"]');
      if (defaultModeRadio) defaultModeRadio.checked = true;

      if (DOM.inputJobMergeKey) DOM.inputJobMergeKey.value = '';
      if (DOM.groupJobMergeKey) DOM.groupJobMergeKey.classList.add('hidden');

      const defaultFmtRadio = document.querySelector('input[name="save-result-format"][value="parquet"]');
      if (defaultFmtRadio) defaultFmtRadio.checked = true;
    }

    const rowCount = queryResultData?.rows?.length || 0;
    if (DOM.lakeSavePreviewText) {
      DOM.lakeSavePreviewText.innerHTML = `Este fluxo será vinculado ao Canvas e listado na aba <strong>Jobs</strong> para execuções e agendamentos futuros.`;
    }

    DOM.modalSaveResultLake.classList.remove('hidden');
    setTimeout(() => {
      if (DOM.inputSaveJobName) DOM.inputSaveJobName.focus();
    }, 50);
  }

  function closeSaveResultModal() {
    if (DOM.modalSaveResultLake) {
      DOM.modalSaveResultLake.classList.add('hidden');
      delete DOM.modalSaveResultLake.dataset.editingJobId;
    }
  }

  async function executeJobDirectly(jobId) {
    if (!state.savedJobs) state.savedJobs = [];
    const job = state.savedJobs.find(j => j.id === jobId);
    if (!job) {
      showToast('Job não encontrado.');
      return;
    }

    // Determine target SQL view
    let targetCanvas = null;
    if (job.canvasId) {
      targetCanvas = state.canvases?.find(c => c.id === job.canvasId);
    }
    if (!targetCanvas) {
      targetCanvas = getActiveCanvas();
    }

    let sqlToRun = '';
    if (targetCanvas) {
      const viewResult = buildCanvasSQLView(targetCanvas, null);
      if (viewResult && viewResult.success) {
        sqlToRun = viewResult.sql;
      } else {
        throw new Error(viewResult ? viewResult.error : 'Não foi possível gerar a SQL do canvas.');
      }
    } else if (currentExecutedSql) {
      sqlToRun = currentExecutedSql;
    } else {
      throw new Error('Nenhum fluxo Canvas ou consulta SQL disponível para executar.');
    }

    showToast(`⚡ Executando carga de "${job.name}" no Lake...`);

    const res = await fetch('/api/lake/save-query-result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sql: sqlToRun,
        folder: job.folder,
        tableName: job.tableName,
        format: job.format || 'parquet',
        isS3: job.isS3 || false,
        writeMode: job.writeMode || 'overwrite',
        mergeKey: job.mergeKey || ''
      })
    });

    const data = await res.json();
    if (!data.success) {
      job.lastStatus = 'error';
      saveVault();
      renderSavedJobsList();
      throw new Error(data.error || 'Falha ao executar job de carga.');
    }

    // Update job metadata
    job.lastRunAt = Date.now();
    job.lastRowCount = data.rowCount || 0;
    job.lastStatus = 'success';
    saveVault();

    // Log to table changelog
    logTableChange({
      type: 'loadjob',
      actionLabel: `Job: ${(job.writeMode || 'overwrite').toUpperCase()}`,
      tableName: `${job.tableName}.${job.format || 'parquet'}`,
      folder: job.folder,
      details: `Carga executada via DuckDB (${data.rowCount || 0} linhas, modo ${job.writeMode || 'overwrite'})`,
      rowCount: data.rowCount
    });

    await loadLakeData(true);
    updateRightSidebarDbt();
    updateCanvasDestinationBadge();
    renderSavedJobsList();

    showToast(`✅ Carga "${job.name}" concluída! ${data.rowCount} linhas gravadas em ${job.folder}/${job.tableName}.${job.format} [${(job.writeMode || 'overwrite').toUpperCase()}].`);
    return data;
  }

  async function handleSaveQueryResult(executeImmediately = false) {
    const jobName = (DOM.inputSaveJobName ? DOM.inputSaveJobName.value : '').trim() || 'Job de Carga';
    const tableName = (DOM.inputSaveResultName ? DOM.inputSaveResultName.value : '').trim();
    if (!tableName) {
      showToast('Informe um nome para a tabela de destino.');
      if (DOM.inputSaveResultName) DOM.inputSaveResultName.focus();
      return;
    }

    let targetInfo;
    try {
      targetInfo = JSON.parse(DOM.selectSaveResultFolder.value);
    } catch (e) {
      targetInfo = { folder: 'lake/jobs', isS3: false };
    }

    const modeRadio = document.querySelector('input[name="job-write-mode"]:checked');
    const writeMode = modeRadio ? modeRadio.value : 'overwrite';
    const mergeKey = (DOM.inputJobMergeKey ? DOM.inputJobMergeKey.value : '').trim();

    if (writeMode === 'merge' && !mergeKey) {
      showToast('Para o modo Atualizar / Merge, informe a Chave Primária (Primary Key).');
      if (DOM.inputJobMergeKey) DOM.inputJobMergeKey.focus();
      return;
    }

    const fmtRadio = document.querySelector('input[name="save-result-format"]:checked');
    const format = fmtRadio ? fmtRadio.value : 'parquet';

    if (!state.savedJobs) state.savedJobs = [];

    const editingJobId = DOM.modalSaveResultLake?.dataset.editingJobId;
    let job = editingJobId ? state.savedJobs.find(j => j.id === editingJobId) : null;

    const activeCanvas = getActiveCanvas();

    if (!job) {
      job = {
        id: generateId('job'),
        createdAt: Date.now()
      };
      state.savedJobs.push(job);
    }

    job.name = jobName;
    job.canvasId = activeCanvas ? activeCanvas.id : null;
    job.folder = targetInfo.folder;
    job.tableName = tableName;
    job.format = format;
    job.isS3 = targetInfo.isS3;
    job.writeMode = writeMode;
    job.mergeKey = mergeKey;

    if (activeCanvas) {
      activeCanvas.outputJobId = job.id;
    }

    saveVault();
    updateCanvasDestinationBadge();
    renderSavedJobsList();
    closeSaveResultModal();

    if (!executeImmediately) {
      showToast(`Job de Carga "${job.name}" configurado e salvo com sucesso!`);
    } else {
      try {
        if (DOM.btnSubmitSaveResult) {
          DOM.btnSubmitSaveResult.disabled = true;
          DOM.btnSubmitSaveResult.textContent = 'Executando Carga...';
        }
        await executeJobDirectly(job.id);
      } catch (err) {
        showAlertDialog({ title: 'Erro ao Executar Carga', message: err.message, type: 'danger' });
      } finally {
        if (DOM.btnSubmitSaveResult) {
          DOM.btnSubmitSaveResult.disabled = false;
          DOM.btnSubmitSaveResult.innerHTML = `
            <svg class="icon icon-sm" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            <span>Salvar e Executar Carga</span>
          `;
        }
      }
    }
  }

  async function executeCanvasLoadJob() {
    const activeCanvas = getActiveCanvas();
    if (!activeCanvas) return;

    if (!state.savedJobs) state.savedJobs = [];
    const job = state.savedJobs.find(j => j.id === activeCanvas.outputJobId || j.canvasId === activeCanvas.id);

    if (!job) {
      showToast('Este fluxo ainda não possui uma saída configurada no Lake.');
      openSaveResultModal();
      return;
    }

    try {
      if (DOM.btnRunLoadJob) {
        DOM.btnRunLoadJob.disabled = true;
        DOM.btnRunLoadJob.classList.add('loading');
      }
      await executeJobDirectly(job.id);
    } catch (err) {
      showAlertDialog({ title: 'Erro ao Executar Carga', message: err.message, type: 'danger' });
    } finally {
      if (DOM.btnRunLoadJob) {
        DOM.btnRunLoadJob.disabled = false;
        DOM.btnRunLoadJob.classList.remove('loading');
      }
    }
  }

  async function deleteSavedJob(jobId) {
    if (!state.savedJobs) return;
    const job = state.savedJobs.find(j => j.id === jobId);
    if (!job) return;

    const ok = await showConfirmDialog({
      title: 'Excluir Job de Carga',
      message: `Tem certeza que deseja excluir a configuração do job "${job.name}"? A tabela já salva no Lake não será apagada.`,
      confirmText: 'Excluir Job',
      cancelText: 'Cancelar',
      danger: true,
      icon: 'trash'
    });

    if (ok) {
      state.savedJobs = state.savedJobs.filter(j => j.id !== jobId);
      if (state.canvases) {
        state.canvases.forEach(c => {
          if (c.outputJobId === jobId) delete c.outputJobId;
        });
      }
      saveVault();
      updateCanvasDestinationBadge();
      renderSavedJobsList();
      showToast(`Job "${job.name}" removido.`);
    }
  }

  function renderSavedJobsList(filterTerm = '') {
    if (!DOM.dbtJobsList) return;
    if (!state.savedJobs) state.savedJobs = [];

    const q = (filterTerm || (DOM.inputSearchJobs ? DOM.inputSearchJobs.value : '')).toLowerCase().trim();
    const filtered = state.savedJobs.filter(job => {
      if (!q) return true;
      return (job.name && job.name.toLowerCase().includes(q)) ||
             (job.tableName && job.tableName.toLowerCase().includes(q)) ||
             (job.folder && job.folder.toLowerCase().includes(q)) ||
             (job.writeMode && job.writeMode.toLowerCase().includes(q));
    });

    if (DOM.jobsCount) {
      DOM.jobsCount.textContent = filtered.length;
    }

    if (filtered.length === 0) {
      DOM.dbtJobsList.innerHTML = `
        <div class="empty-hint" style="text-align:center; padding: 24px 12px;">
          <svg class="icon" style="width:32px; height:32px; stroke:#64748b; margin: 0 auto 8px;" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          <p style="font-size:12px; color:#cbd5e1; margin-bottom:4px; font-weight:600;">Nenhum Job de Carga Encontrado</p>
          <p style="font-size:11px; color:#64748b; margin-bottom:12px;">Configure uma saída no Canvas para salvar dados no Lake com estratégias Overwrite, Append, Truncate ou Merge.</p>
          <button id="btn-empty-new-job" class="btn-subtle btn-xs" style="margin: 0 auto;">⚡ Configurar Saída Atual</button>
        </div>
      `;
      const btnEmpty = DOM.dbtJobsList.querySelector('#btn-empty-new-job');
      if (btnEmpty) btnEmpty.addEventListener('click', () => openSaveResultModal());
      return;
    }

    DOM.dbtJobsList.innerHTML = filtered.map(job => {
      const mode = (job.writeMode || 'overwrite').toLowerCase();
      let modeBadgeHtml = '';
      if (mode === 'overwrite') {
        modeBadgeHtml = '<span class="mode-badge badge-overwrite">Sobrescrever</span>';
      } else if (mode === 'incremental' || mode === 'append') {
        modeBadgeHtml = '<span class="mode-badge badge-incremental">Incremental</span>';
      } else if (mode === 'truncate') {
        modeBadgeHtml = '<span class="mode-badge badge-truncate">Truncar</span>';
      } else if (mode === 'merge' || mode === 'update') {
        const pkStr = job.mergeKey ? `PK: ${escapeHtml(job.mergeKey)}` : 'Merge';
        modeBadgeHtml = `<span class="mode-badge badge-merge">Merge (${pkStr})</span>`;
      }

      const linkedCanvas = state.canvases?.find(c => c.id === job.canvasId);
      const canvasName = linkedCanvas ? linkedCanvas.name : (job.canvasId ? 'Canvas' : 'Manual');

      let lastRunText = 'Nunca executado';
      if (job.lastRunAt) {
        lastRunText = `Executado ${formatRelativeTime(job.lastRunAt)} (${job.lastRowCount || 0} linhas)`;
      }

      return `
        <div class="dbt-job-card" data-job-id="${escapeHtml(job.id)}">
          <div class="dbt-job-header">
            <div class="dbt-job-name">
              <svg class="icon icon-sm" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              <span>${escapeHtml(job.name)}</span>
            </div>
            <div>${modeBadgeHtml}</div>
          </div>
          <div class="dbt-job-dest" title="Destino no Lake">
            <svg class="icon icon-sm" viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
            <span>${escapeHtml(job.folder)}/${escapeHtml(job.tableName)}.${escapeHtml(job.format || 'parquet')}</span>
          </div>
          <div style="font-size:11px; color:#94a3b8; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
            <svg class="icon icon-sm" style="width:12px;height:12px;stroke:#64748b;" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/></svg>
            <span>Fluxo: <strong style="color:#c4b5fd; cursor:pointer;" class="btn-job-jump-canvas" data-canvas-id="${escapeHtml(job.canvasId || '')}">${escapeHtml(canvasName)}</strong></span>
          </div>
          <div class="dbt-job-meta">
            <span>${escapeHtml(lastRunText)}</span>
            <div class="dbt-job-actions">
              <button class="btn-job-action run-btn btn-run-single-job" data-job-id="${escapeHtml(job.id)}" title="Executar carga agora no Lake">
                <svg class="icon icon-sm" style="width:10px;height:10px;fill:currentColor;stroke:none;" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                <span>Executar</span>
              </button>
              <button class="btn-job-action btn-preview-job" data-job-id="${escapeHtml(job.id)}" title="Visualizar consulta sem gravar">
                <svg class="icon icon-sm" style="width:11px;height:11px;" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              </button>
              <button class="btn-job-action btn-export-job" data-job-id="${escapeHtml(job.id)}" title="Exportar Executável para Windows, Linux, VPS ou AWS Lambda">
                <svg class="icon icon-sm" style="width:11px;height:11px;" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                <span>Exportar</span>
              </button>
              <button class="btn-job-action btn-schedule-job" data-job-id="${escapeHtml(job.id)}" title="Agendar este Job no Agendador Automático">
                <svg class="icon icon-sm" style="width:11px;height:11px;" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>
                <span>Agendar</span>
              </button>
              <button class="btn-job-action btn-edit-job" data-job-id="${escapeHtml(job.id)}" title="Editar configurações do Job">
                <svg class="icon icon-sm" style="width:11px;height:11px;" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              </button>
              <button class="btn-job-action danger-btn btn-delete-job" data-job-id="${escapeHtml(job.id)}" title="Excluir Job">
                <svg class="icon icon-sm" style="width:11px;height:11px;" viewBox="0 0 24 24"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Bind item events
    DOM.dbtJobsList.querySelectorAll('.btn-run-single-job').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const jId = btn.dataset.jobId;
        try {
          btn.disabled = true;
          await executeJobDirectly(jId);
        } catch (err) {
          showAlertDialog({ title: 'Erro ao Executar Job', message: err.message, type: 'danger' });
        } finally {
          btn.disabled = false;
        }
      });
    });

    DOM.dbtJobsList.querySelectorAll('.btn-preview-job').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const jId = btn.dataset.jobId;
        const job = state.savedJobs.find(j => j.id === jId);
        if (!job) return;
        const canvas = state.canvases?.find(c => c.id === job.canvasId) || getActiveCanvas();
        if (canvas) {
          openCanvas(canvas.id);
          executeCanvasSQLView();
        }
      });
    });

    DOM.dbtJobsList.querySelectorAll('.btn-export-job').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openExportJobModal(btn.dataset.jobId);
      });
    });

    DOM.dbtJobsList.querySelectorAll('.btn-schedule-job').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openSchedulerModal(btn.dataset.jobId);
      });
    });

    DOM.dbtJobsList.querySelectorAll('.btn-edit-job').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openSaveResultModal(btn.dataset.jobId);
      });
    });

    DOM.dbtJobsList.querySelectorAll('.btn-delete-job').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteSavedJob(btn.dataset.jobId);
      });
    });

    DOM.dbtJobsList.querySelectorAll('.btn-job-jump-canvas').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cId = btn.dataset.canvasId;
        if (cId && state.canvases?.some(c => c.id === cId)) {
          openCanvas(cId);
        }
      });
    });
  }

  // ==========================================================================
  // EXPORT EXECUTABLE JOB ARTIFACTS (Local, VPS, Lambda, Step Functions)
  // ==========================================================================

  let currentExportData = null;

  function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  function openExportJobModal(jobId) {
    if (!state.savedJobs) state.savedJobs = [];
    const job = state.savedJobs.find(j => j.id === jobId);
    if (!job) return;

    let targetCanvas = (job.canvasId && state.canvases?.find(c => c.id === job.canvasId)) || getActiveCanvas();
    let sql = '';
    if (targetCanvas) {
      const viewResult = buildCanvasSQLView(targetCanvas, null);
      if (viewResult && viewResult.success) sql = viewResult.sql;
    }
    if (!sql) sql = currentExecutedSql || 'SELECT 1;';

    const safeName = (job.tableName || 'job').toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const outTarget = `${job.folder}/${job.tableName}.${job.format || 'parquet'}`;
    const mode = job.writeMode || 'overwrite';
    const key = job.mergeKey || 'id';

    // 1. Windows .bat script content
    const windowsBat = `@echo off
REM ==============================================================================
REM Executavel / Script Batch para Windows Task Scheduler (Agendador de Tarefas)
REM Job: ${job.name}
REM ==============================================================================
title Executando Job DuckDB - ${job.name}
cd /d "%~dp0"

echo [START] Executando Job: ${job.name}...
node flow_runner.js --file "lake/jobs/scripts/${safeName}.sql" --output "${outTarget}" --mode ${mode} --key "${key}"

if %ERRORLEVEL% EQU 0 (
    echo [SUCESSO] Job concluido com sucesso!
) else (
    echo [ERRO] Falha ao executar job.
)
pause
`;

    // 2. Linux / VPS crontab line & bash script
    const linuxSh = `#!/usr/bin/env bash
# ==============================================================================
# Script Linux / VPS para agendamento via Cron (crontab -e)
# Job: ${job.name}
# ==============================================================================
set -e
cd "$(dirname "$0")"

echo "[$(date -u +'%Y-%m-%d %H:%M:%SZ')] [START] Executando Job: ${job.name}..."

# Executa diretamente via Node.js ou dentro do Container Docker
node flow_runner.js \\
  --file "lake/jobs/scripts/${safeName}.sql" \\
  --output "${outTarget}" \\
  --mode ${mode} \\
  --key "${key}"

echo "[$(date -u +'%Y-%m-%d %H:%M:%SZ')] [SUCESSO] Job concluido com sucesso!"
`;

    const crontabExample = `# Roda todo dia as 06:00 UTC no Linux/VPS ou dentro do container Docker:
0 6 * * * cd /app && node flow_runner.js --file "lake/jobs/scripts/${safeName}.sql" --output "${outTarget}" --mode ${mode} >> /var/log/${safeName}.log 2>&1`;

    // 3. AWS Lambda Python standalone script
    const lambdaPython = `"""
AWS Lambda / Serverless DuckDB Job: ${job.name}
Adicione este handler em uma Lambda com a layer/container do DuckDB e agende via EventBridge.
"""
import duckdb
import os

def lambda_handler(event, context):
    print("Iniciando job serverless: ${job.name}")
    con = duckdb.connect(':memory:')
    con.execute("INSTALL httpfs; LOAD httpfs;")
    
    # Credenciais herdadas automaticamente da Role IAM na AWS
    region = os.environ.get('AWS_REGION', 'us-east-1')
    con.execute(f"SET s3_region='{region}';")

    sql = """${sql}"""
    output_target = "${outTarget.startsWith('s3://') ? outTarget : 's3://' + 'meu-bucket-lake' + '/' + outTarget}"
    mode = "${mode}"

    print(f"Executando carga [${mode.toUpperCase()}] em {output_target}...")
    con.execute(f"COPY ({sql}) TO '{output_target}' (FORMAT PARQUET, COMPRESSION ZSTD);")
    
    count = con.execute(f"SELECT count(*) FROM read_parquet('{output_target}')").fetchone()[0]
    print(f"Job concluido com sucesso! {count} linhas gravadas.")
    return {'statusCode': 200, 'rowCount': count, 'target': output_target}
`;

    // 4. Step Functions definition
    const stepFunctionsJson = `{
  "Comment": "Pipeline AWS Step Functions para o Job ${job.name}",
  "StartAt": "ExecutarJob",
  "States": {
    "ExecutarJob": {
      "Type": "Task",
      "Resource": "arn:aws:states:::lambda:invoke",
      "Parameters": {
        "FunctionName": "DuckDbJobRunner",
        "Payload": {
          "jobName": "${job.name}",
          "output": "${outTarget}",
          "mode": "${mode}",
          "key": "${key}"
        }
      },
      "End": true
    }
  }
}`;

    currentExportData = {
      job,
      sql,
      safeName,
      windowsBat,
      linuxSh,
      crontabExample,
      lambdaPython,
      stepFunctionsJson
    };

    if (DOM.exportModalTitle) DOM.exportModalTitle.textContent = `Exportar Executavel: ${job.name}`;
    if (DOM.codeExportWindows) DOM.codeExportWindows.textContent = windowsBat;
    if (DOM.codeExportLinux) DOM.codeExportLinux.textContent = crontabExample;
    if (DOM.codeExportLambda) DOM.codeExportLambda.textContent = lambdaPython;
    if (DOM.codeExportStep) DOM.codeExportStep.textContent = stepFunctionsJson;

    if (DOM.modalExportJob) DOM.modalExportJob.classList.remove('hidden');
  }

  function closeExportJobModal() {
    if (DOM.modalExportJob) DOM.modalExportJob.classList.add('hidden');
  }

  // ==========================================================================
  // JOB SCHEDULER & AUTOMATION (Cron, Windows Task Scheduler, AWS Serverless)
  // ==========================================================================

  function getCalculatedCron() {
    const freq = DOM.selectSchedulerFrequency ? DOM.selectSchedulerFrequency.value : 'daily';
    const timeVal = (DOM.inputSchedulerTime ? DOM.inputSchedulerTime.value : '06:00') || '06:00';
    const [hours, minutes] = timeVal.split(':').map(v => parseInt(v, 10) || 0);
    const dayOfWeek = DOM.selectSchedulerDay ? DOM.selectSchedulerDay.value : '1';

    let cronExpr = '0 6 * * *';
    let humanText = 'Todos os dias às 06:00';

    if (freq === 'hourly') {
      cronExpr = '0 * * * *';
      humanText = 'A cada hora (no minuto 0)';
    } else if (freq === 'min15') {
      cronExpr = '*/15 * * * *';
      humanText = 'A cada 15 minutos';
    } else if (freq === 'daily') {
      cronExpr = `${minutes} ${hours} * * *`;
      humanText = `Todos os dias às ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    } else if (freq === 'weekly') {
      cronExpr = `${minutes} ${hours} * * ${dayOfWeek}`;
      const dayNames = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
      humanText = `Toda ${dayNames[parseInt(dayOfWeek, 10)] || 'Semana'} às ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    } else if (freq === 'monthly') {
      cronExpr = `${minutes} ${hours} 1 * *`;
      humanText = `No dia 1 de cada mês às ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    } else if (freq === 'custom') {
      cronExpr = (DOM.inputSchedulerCustomCron ? DOM.inputSchedulerCustomCron.value.trim() : '') || '0 6 * * *';
      humanText = `Expressão personalizada: ${cronExpr}`;
    }

    return { cronExpr, humanText };
  }

  function updateScheduleCronSummary() {
    if (!DOM.schedulerCronSummaryText) return;
    const { cronExpr, humanText } = getCalculatedCron();
    DOM.schedulerCronSummaryText.innerHTML = `<strong>${escapeHtml(humanText)}</strong> <span style="opacity:0.75; font-family:monospace;">(${escapeHtml(cronExpr)})</span>`;
  }

  function updateSchedulerJobPreview() {
    if (!DOM.selectSchedulerJob) return;
    const jobId = DOM.selectSchedulerJob.value;
    const job = (state.savedJobs || []).find(j => j.id === jobId);

    if (job) {
      if (DOM.schedInfoName) DOM.schedInfoName.textContent = job.name || 'Job de Carga';
      if (DOM.schedInfoDetail) {
        const mode = (job.writeMode || 'overwrite').toUpperCase();
        DOM.schedInfoDetail.innerHTML = `Destino: <strong>${escapeHtml(job.folder)}/${escapeHtml(job.tableName)}.${escapeHtml(job.format || 'parquet')}</strong> | Modo: <strong>${mode}</strong>`;
      }
    } else {
      if (DOM.schedInfoName) DOM.schedInfoName.textContent = 'Nenhum job selecionado';
      if (DOM.schedInfoDetail) DOM.schedInfoDetail.textContent = 'Crie um job no Canvas antes de agendar.';
    }
  }

  async function openSchedulerModal(preselectedJobId = null) {
    if (!DOM.modalJobScheduler) return;

    if (!state.savedJobs) state.savedJobs = [];

    // Populate job select
    if (DOM.selectSchedulerJob) {
      DOM.selectSchedulerJob.innerHTML = '';
      if (state.savedJobs.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Nenhum job de carga salvo (crie um no Canvas primeiro)';
        DOM.selectSchedulerJob.appendChild(opt);
      } else {
        state.savedJobs.forEach(job => {
          const opt = document.createElement('option');
          opt.value = job.id;
          opt.textContent = `${job.name} (${job.folder}/${job.tableName}.${job.format || 'parquet'})`;
          if (preselectedJobId && job.id === preselectedJobId) opt.selected = true;
          DOM.selectSchedulerJob.appendChild(opt);
        });
      }
    }

    updateSchedulerJobPreview();
    updateScheduleCronSummary();

    // Fetch persisted schedules from backend
    try {
      const res = await fetch('/api/schedules');
      const data = await res.json();
      if (data.success && Array.isArray(data.schedules)) {
        state.schedules = data.schedules;
        saveVault();
      }
    } catch (_) {}

    renderScheduledJobsList();
    DOM.modalJobScheduler.classList.remove('hidden');
  }

  function closeSchedulerModal() {
    if (DOM.modalJobScheduler) DOM.modalJobScheduler.classList.add('hidden');
  }

  async function handleCreateSchedule() {
    if (!DOM.selectSchedulerJob || !DOM.selectSchedulerJob.value) {
      showToast('Selecione um job de carga válido para agendar.');
      return;
    }

    const jobId = DOM.selectSchedulerJob.value;
    const job = (state.savedJobs || []).find(j => j.id === jobId);
    if (!job) {
      showToast('Job não encontrado.');
      return;
    }

    const platformRadio = document.querySelector('input[name="scheduler-platform"]:checked');
    const platform = platformRadio ? platformRadio.value : 'windows';

    const { cronExpr, humanText } = getCalculatedCron();

    // Retrieve SQL for the job
    let targetCanvas = (job.canvasId && state.canvases?.find(c => c.id === job.canvasId)) || getActiveCanvas();
    let sql = '';
    if (targetCanvas) {
      const viewResult = buildCanvasSQLView(targetCanvas, null);
      if (viewResult && viewResult.success) sql = viewResult.sql;
    }
    if (!sql) sql = currentExecutedSql || 'SELECT 1;';

    const safeName = (job.tableName || 'job').toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const outTarget = `${job.folder}/${job.tableName}.${job.format || 'parquet'}`;
    const mode = job.writeMode || 'overwrite';
    const key = job.mergeKey || 'id';

    // Generate platform contents
    const windowsBat = `@echo off
REM ==============================================================================
REM Executavel / Script Batch para Windows Task Scheduler (Agendador de Tarefas)
REM Job: ${job.name} | Agendamento: ${humanText} (${cronExpr})
REM ==============================================================================
title Executando Job DuckDB - ${job.name}
cd /d "%~dp0\\..\\.."

echo [%DATE% %TIME%] [START] Executando Job: ${job.name}...
node flow_runner.js --file "lake/jobs/scripts/${safeName}.sql" --output "${outTarget}" --mode ${mode} --key "${key}"

if %ERRORLEVEL% EQU 0 (
    echo [%DATE% %TIME%] [SUCESSO] Job concluido com sucesso!
) else (
    echo [%DATE% %TIME%] [ERRO] Falha ao executar job.
)
`;

    const linuxSh = `#!/usr/bin/env bash
# ==============================================================================
# Script Linux / VPS para agendamento via Cron (crontab -e)
# Job: ${job.name} | Agendamento: ${humanText} (${cronExpr})
# ==============================================================================
set -e
DIR="$( cd "$( dirname "\${BASH_SOURCE[0]}" )/../.." >/dev/null 2>&1 && pwd )"
cd "$DIR"

echo "[$(date -u +'%Y-%m-%d %H:%M:%SZ')] [START] Executando Job: ${job.name}..."

node flow_runner.js \\
  --file "lake/jobs/scripts/${safeName}.sql" \\
  --output "${outTarget}" \\
  --mode ${mode} \\
  --key "${key}"

echo "[$(date -u +'%Y-%m-%d %H:%M:%SZ')] [SUCESSO] Job concluido com sucesso!"
`;

    const lambdaPython = `"""
AWS Lambda Serverless DuckDB Job: ${job.name}
Agendado via Amazon EventBridge: ${cronExpr}
"""
import duckdb
import os

def lambda_handler(event, context):
    print("Iniciando execucao serverless: ${job.name}")
    con = duckdb.connect(':memory:')
    con.execute("INSTALL httpfs; LOAD httpfs;")
    
    region = os.environ.get('AWS_REGION', 'us-east-1')
    con.execute(f"SET s3_region='{region}';")

    sql = """${sql}"""
    output_target = "${outTarget.startsWith('s3://') ? outTarget : 's3://' + 'meu-bucket-lake' + '/' + outTarget}"
    mode = "${mode}"

    print(f"Executando carga [${mode.toUpperCase()}] em {output_target}...")
    con.execute(f"COPY ({sql}) TO '{output_target}' (FORMAT PARQUET, COMPRESSION ZSTD);")
    
    count = con.execute(f"SELECT count(*) FROM read_parquet('{output_target}')").fetchone()[0]
    print(f"Sucesso! {count} linhas gravadas.")
    return {'statusCode': 200, 'rowCount': count, 'target': output_target}
`;

    let commandToRun = '';
    if (platform === 'windows') {
      commandToRun = `schtasks /create /tn "${safeName}_job" /tr "\"%CD%\\lake\\jobs\\scripts\\${safeName}.bat\"" /sc daily /st 06:00`;
    } else if (platform === 'linux') {
      commandToRun = `${cronExpr} cd /app && bash lake/jobs/scripts/${safeName}.sh >> /var/log/${safeName}.log 2>&1`;
    } else {
      commandToRun = `aws events put-rule --name "rule_${safeName}" --schedule-expression "cron(${cronExpr.replace(/ /g, ' ')} *)"`;
    }

    try {
      if (DOM.btnSubmitCreateSchedule) {
        DOM.btnSubmitCreateSchedule.disabled = true;
        DOM.btnSubmitCreateSchedule.textContent = 'Salvando arquivos e agendamento...';
      }

      const res = await fetch('/api/schedules/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: job.id,
          jobName: job.name,
          platform: platform,
          cronExpr: cronExpr,
          frequencyText: humanText,
          targetOutput: outTarget,
          sql: sql,
          batContent: windowsBat,
          shContent: linuxSh,
          pyContent: lambdaPython,
          commandToRun: commandToRun
        })
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Falha ao salvar agendamento.');

      if (!state.schedules) state.schedules = [];
      const existingIdx = state.schedules.findIndex(s => s.id === data.schedule.id || (s.jobId === job.id && s.platform === platform));
      if (existingIdx >= 0) {
        state.schedules[existingIdx] = data.schedule;
      } else {
        state.schedules.unshift(data.schedule);
      }
      saveVault();

      renderScheduledJobsList();
      showToast(`⚡ Agendamento para "${job.name}" salvo e arquivos gerados em lake/jobs/scripts/!`);

    } catch (err) {
      showAlertDialog({ title: 'Erro ao Criar Agendamento', message: err.message, type: 'danger' });
    } finally {
      if (DOM.btnSubmitCreateSchedule) {
        DOM.btnSubmitCreateSchedule.disabled = false;
        DOM.btnSubmitCreateSchedule.innerHTML = `
          <svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          <span>⚡ Criar Agendamento & Salvar Arquivos</span>
        `;
      }
    }
  }

  function renderScheduledJobsList() {
    if (!DOM.scheduledJobsList) return;
    if (!state.schedules) state.schedules = [];

    if (DOM.schedulesCount) DOM.schedulesCount.textContent = state.schedules.length;

    if (state.schedules.length === 0) {
      DOM.scheduledJobsList.innerHTML = `
        <div class="empty-hint" style="text-align:center; padding: 36px 14px;">
          <svg class="icon" style="width:34px; height:34px; stroke:#64748b; margin: 0 auto 8px;" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>
          <p style="font-size:12px; color:#cbd5e1; margin-bottom:4px; font-weight:600;">Nenhum Agendamento Configurado</p>
          <p style="font-size:11px; color:#64748b; margin-bottom:0;">Configure ao lado a frequência e o destino (Windows, VPS ou AWS) para gerar os scripts automáticos.</p>
        </div>
      `;
      return;
    }

    DOM.scheduledJobsList.innerHTML = state.schedules.map(sched => {
      let platformBadge = '';
      if (sched.platform === 'windows') {
        platformBadge = '<span class="mode-badge" style="background:rgba(59,130,246,0.18); color:#93c5fd; border:1px solid rgba(59,130,246,0.35);">🪟 Windows (.bat)</span>';
      } else if (sched.platform === 'linux') {
        platformBadge = '<span class="mode-badge" style="background:rgba(16,185,129,0.18); color:#6ee7b7; border:1px solid rgba(16,185,129,0.35);">🐧 Linux Cron (.sh)</span>';
      } else {
        platformBadge = '<span class="mode-badge badge-merge">☁️ AWS Lambda</span>';
      }

      return `
        <div class="schedule-item-card" data-sched-id="${escapeHtml(sched.id)}">
          <div class="schedule-item-header">
            <div class="schedule-item-name">
              <span>${escapeHtml(sched.jobName)}</span>
            </div>
            <div>${platformBadge}</div>
          </div>
          <div class="schedule-item-freq">
            <svg class="icon icon-sm" style="width:12px; height:12px; stroke:#fbbf24;" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>${escapeHtml(sched.frequencyText)} (<code>${escapeHtml(sched.cronExpr)}</code>)</span>
          </div>
          <div class="schedule-item-file" title="Arquivos gerados em lake/jobs/scripts">
            📁 ${escapeHtml((sched.savedFiles || []).join(' | ') || `lake/jobs/scripts/${sched.safeName}`)}
          </div>
          <div class="schedule-item-actions">
            <button class="btn-job-action btn-copy-sched-cmd" data-cmd="${escapeHtml(sched.commandToRun || '')}" title="Copiar comando de agendamento">
              📋 Copiar Comando
            </button>
            <button class="btn-job-action btn-run-sched-job" data-job-id="${escapeHtml(sched.jobId)}" title="Testar execução imediata">
              ⚡ Testar Agora
            </button>
            <button class="btn-job-action danger-btn btn-delete-sched" data-sched-id="${escapeHtml(sched.id)}" title="Excluir agendamento">
              🗑️
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Bind schedule items events
    DOM.scheduledJobsList.querySelectorAll('.btn-copy-sched-cmd').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cmd = btn.dataset.cmd;
        if (cmd && navigator.clipboard) {
          navigator.clipboard.writeText(cmd);
          showToast('Comando de agendamento copiado para a área de transferência!');
        }
      });
    });

    DOM.scheduledJobsList.querySelectorAll('.btn-run-sched-job').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const jId = btn.dataset.jobId;
        try {
          btn.disabled = true;
          await executeJobDirectly(jId);
        } catch (err) {
          showAlertDialog({ title: 'Erro ao Testar Job', message: err.message, type: 'danger' });
        } finally {
          btn.disabled = false;
        }
      });
    });

    DOM.scheduledJobsList.querySelectorAll('.btn-delete-sched').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const schedId = btn.dataset.schedId;
        const ok = await showConfirmDialog({
          title: 'Excluir Agendamento',
          message: 'Tem certeza que deseja remover este agendamento? Os arquivos em lake/jobs/scripts/ serão mantidos.',
          confirmText: 'Excluir',
          cancelText: 'Cancelar',
          danger: true,
          icon: 'trash'
        });
        if (ok) {
          try {
            await fetch(`/api/schedules/${schedId}`, { method: 'DELETE' });
            state.schedules = (state.schedules || []).filter(s => s.id !== schedId);
            saveVault();
            renderScheduledJobsList();
            showToast('Agendamento removido.');
          } catch (err) {
            showToast('Erro ao remover agendamento: ' + err.message);
          }
        }
      });
    });
  }

  // ==========================================================================
  // AI PIPELINE ASSISTANT (NLP -> CTE -> REVERSE CANVAS BUILDER)
  // ==========================================================================

  const AI_CONFIG_KEY = 'flowlake_ai_config';

  function getAiConfig() {
    let cfg = null;
    try {
      const raw = localStorage.getItem(AI_CONFIG_KEY);
      if (raw) cfg = JSON.parse(raw);
    } catch (e) {}
    if (!cfg) {
      cfg = {
        provider: 'deepseek',
        model: 'deepseek-chat',
        apiKey: '',
        baseUrl: ''
      };
    }
    // Auto-normalize if provider was left on gemini with an sk- key
    if (cfg.apiKey && cfg.apiKey.trim().startsWith('sk-') && cfg.provider === 'gemini') {
      if (cfg.apiKey.trim().startsWith('sk-or-')) {
        cfg.provider = 'openrouter';
        cfg.model = 'deepseek/deepseek-chat';
      } else {
        cfg.provider = 'deepseek';
        cfg.model = 'deepseek-chat';
      }
    }
    return cfg;
  }

  function saveAiConfig(cfg) {
    try {
      localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(cfg));
    } catch (e) {}
  }

  // Reverse Parser: SQL with CTEs -> Array of { alias, sql }
  function parseSqlCte(sql) {
    if (!sql || typeof sql !== 'string') return null;

    let cleanSql = sql.trim();
    // Remove comments
    cleanSql = cleanSql.replace(/\/\*[\s\S]*?\*\//g, '');
    cleanSql = cleanSql.replace(/--.*$/gm, '');
    cleanSql = cleanSql.trim();

    const withMatch = cleanSql.match(/^\s*WITH\s+(?:RECURSIVE\s+)?/i);
    if (!withMatch) {
      return {
        ctes: [{
          alias: 'consulta_principal',
          sql: cleanSql.replace(/;+$/, '').trim()
        }],
        finalQuery: null
      };
    }

    const startIdx = withMatch[0].length;
    let i = startIdx;
    const len = cleanSql.length;
    const ctes = [];

    while (i < len) {
      while (i < len && /\s/.test(cleanSql[i])) i++;
      if (i >= len) break;

      const remaining = cleanSql.slice(i);
      const mainQueryMatch = remaining.match(/^(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP)\b/i);
      if (mainQueryMatch && ctes.length > 0) {
        const finalSql = remaining.replace(/;+$/, '').trim();
        return { ctes, finalQuery: finalSql };
      }

      const aliasMatch = remaining.match(/^([a-zA-Z0-9_]+|"[^"]+"|`[^`]+`)\s+AS\s*\(/i);
      if (!aliasMatch) {
        if (cleanSql[i] === ',') {
          i++;
          continue;
        }
        break;
      }

      const rawAlias = aliasMatch[1].replace(/["`]/g, '');
      i += aliasMatch[0].length;

      let depth = 1;
      let bodyStart = i;
      let inString = null;

      while (i < len && depth > 0) {
        const ch = cleanSql[i];
        if (inString) {
          if (ch === inString) {
            if (i + 1 < len && cleanSql[i + 1] === inString) {
              i++;
            } else {
              inString = null;
            }
          }
        } else {
          if (ch === "'" || ch === '"') {
            inString = ch;
          } else if (ch === '(') {
            depth++;
          } else if (ch === ')') {
            depth--;
            if (depth === 0) break;
          }
        }
        i++;
      }

      const cteBody = cleanSql.slice(bodyStart, i).trim();
      ctes.push({
        alias: rawAlias,
        sql: cteBody
      });

      if (i < len && cleanSql[i] === ')') i++;

      while (i < len && /\s/.test(cleanSql[i])) i++;
      if (i < len && cleanSql[i] === ',') i++;
    }

    const remainingFinal = cleanSql.slice(i).replace(/;+$/, '').trim();
    return {
      ctes,
      finalQuery: remainingFinal || null
    };
  }

  // Build DAG Graph Layout: Assign Layer Depths, X/Y Positions & Bezier Edges
  function buildWorkflowFromCtes(parsed, canvasCenterX = 200, canvasCenterY = 150) {
    const { ctes, finalQuery } = parsed;
    if (!ctes || ctes.length === 0) return { nodes: [], edges: [] };

    // Dependency mapping
    const deps = ctes.map(() => []);

    ctes.forEach((c, i) => {
      const textLower = c.sql.toLowerCase();
      ctes.forEach((other, j) => {
        if (i === j) return;
        const pattern = new RegExp(`\\b${other.alias.toLowerCase()}\\b`, 'i');
        if (pattern.test(textLower)) {
          deps[i].push(j);
        }
      });
    });

    // Topological depth per node
    const depths = new Array(ctes.length).fill(0);
    for (let pass = 0; pass < ctes.length; pass++) {
      for (let i = 0; i < ctes.length; i++) {
        if (deps[i].length > 0) {
          const maxParentDepth = Math.max(...deps[i].map(pIdx => depths[pIdx]));
          depths[i] = Math.max(depths[i], maxParentDepth + 1);
        }
      }
    }

    // Group nodes by depth
    const layers = new Map();
    ctes.forEach((c, idx) => {
      const d = depths[idx];
      if (!layers.has(d)) layers.set(d, []);
      layers.get(d).push(idx);
    });

    const cardWidth = 320;
    const cardHeight = 160;
    const colSpacing = 440;
    const rowSpacing = 210;

    const nodePositions = new Array(ctes.length);
    layers.forEach((indices, depth) => {
      const totalInLayer = indices.length;
      const startY = canvasCenterY - ((totalInLayer - 1) * rowSpacing) / 2;
      indices.forEach((cIdx, pos) => {
        nodePositions[cIdx] = {
          x: Math.round(canvasCenterX + depth * colSpacing),
          y: Math.round(startY + pos * rowSpacing)
        };
      });
    });

    // Generate Canvas Nodes
    const nodes = ctes.map((c, idx) => {
      const pos = nodePositions[idx] || { x: canvasCenterX, y: canvasCenterY };
      return {
        id: generateId('cnode'),
        title: c.alias,
        text: c.sql,
        x: pos.x,
        y: pos.y,
        width: cardWidth,
        height: cardHeight,
        color: 'default'
      };
    });

    // Generate Bezier Edges
    const edges = [];
    ctes.forEach((c, i) => {
      deps[i].forEach(parentIdx => {
        edges.push({
          id: generateId('cedge'),
          fromNode: nodes[parentIdx].id,
          fromSide: 'right',
          toNode: nodes[i].id,
          toSide: 'left'
        });
      });
    });

    // Handle non-trivial final query
    if (finalQuery) {
      const lastAlias = ctes[ctes.length - 1].alias.toLowerCase();
      const cleanFinal = finalQuery.replace(/;+$/, '').trim().toLowerCase();
      const isSimpleSelectLast = cleanFinal === `select * from ${lastAlias}` || cleanFinal === `select * from "${lastAlias}"`;

      if (!isSimpleSelectLast) {
        const maxDepth = Math.max(...depths) + 1;
        const finalNode = {
          id: generateId('cnode'),
          title: 'saida_final',
          text: finalQuery,
          x: Math.round(canvasCenterX + maxDepth * colSpacing),
          y: Math.round(canvasCenterY),
          width: cardWidth,
          height: cardHeight,
          color: 'purple'
        };
        nodes.push(finalNode);

        let connectedToFinal = 0;
        ctes.forEach((c, idx) => {
          const pattern = new RegExp(`\\b${c.alias.toLowerCase()}\\b`, 'i');
          if (pattern.test(finalQuery)) {
            edges.push({
              id: generateId('cedge'),
              fromNode: nodes[idx].id,
              fromSide: 'right',
              toNode: finalNode.id,
              toSide: 'left'
            });
            connectedToFinal++;
          }
        });
        if (connectedToFinal === 0 && nodes.length > 1) {
          edges.push({
            id: generateId('cedge'),
            fromNode: nodes[nodes.length - 2].id,
            fromSide: 'right',
            toNode: finalNode.id,
            toSide: 'left'
          });
        }
      }
    }

    return { nodes, edges };
  }

  // Main converter: SQL Text -> Vault Notes & Canvas Nodes + Edges
  function convertSqlCteToCanvas(sqlText) {
    if (!sqlText || !sqlText.trim()) {
      showToast('O script SQL está vazio.');
      return false;
    }

    let canvas = getActiveCanvas();
    if (!canvas) {
      if (state.canvases && state.canvases.length > 0) {
        openCanvas(state.canvases[0].id);
        canvas = state.canvases[0];
      } else {
        createNewCanvas('Fluxo IA');
        canvas = getActiveCanvas();
      }
    }

    if (!canvas) {
      showToast('Nenhum canvas ativo encontrado.');
      return false;
    }

    const parsed = parseSqlCte(sqlText);
    if (!parsed || !parsed.ctes || parsed.ctes.length === 0) {
      showToast('Nenhuma cláusula CTE ou consulta válida detectada.');
      return false;
    }

    const rect = DOM.canvasViewport.getBoundingClientRect();
    let startX = Math.round((-canvasTransform.x + rect.width * 0.15) / canvasTransform.k);
    let startY = Math.round((-canvasTransform.y + rect.height * 0.25) / canvasTransform.k);

    if (Array.isArray(canvas.nodes) && canvas.nodes.length > 0) {
      const maxY = Math.max(...canvas.nodes.map(n => (n.y || 0) + (n.height || 120)));
      startY = Math.max(startY, maxY + 150);
    }

    const { nodes, edges } = buildWorkflowFromCtes(parsed, startX, startY);
    if (nodes.length === 0) {
      showToast('Nenhum passo pôde ser gerado a partir do SQL.');
      return false;
    }

    if (!Array.isArray(canvas.nodes)) canvas.nodes = [];
    if (!Array.isArray(canvas.edges)) canvas.edges = [];

    // Inject nodes and corresponding notes
    nodes.forEach(node => {
      let baseTitle = node.title || 'passo';
      let count = 1;
      let finalTitle = baseTitle;
      while (
        state.notes.some(n => n.title.toLowerCase() === finalTitle.toLowerCase()) ||
        canvas.nodes.some(n => (n.title || '').toLowerCase() === finalTitle.toLowerCase())
      ) {
        finalTitle = `${baseTitle}_${count++}`;
      }
      node.title = finalTitle;

      const newNote = {
        id: generateId('note'),
        title: finalTitle,
        folderId: canvas.folderId || null,
        canvasId: canvas.id,
        content: `# ${finalTitle}\n\n\`\`\`sql\n${node.text}\n\`\`\``,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      state.notes.push(newNote);
      node.noteId = newNote.id;

      canvas.nodes.push(node);
    });

    // Inject edges
    edges.forEach(ed => {
      canvas.edges.push(ed);
    });

    selectedCanvasNodeId = nodes[nodes.length - 1].id;
    activeColorPopoverNodeId = null;
    selectedCanvasEdgeId = null;

    renderCanvasContent();
    renderCanvasEdges();
    renderFileTree();
    saveVault();

    if (DOM.btnCanvasFit) {
      setTimeout(() => DOM.btnCanvasFit.click(), 60);
    }

    showToast(`✨ Fluxo gerado com sucesso: ${nodes.length} cartões e ${edges.length} conexões!`);
    return true;
  }

  async function openAiPipelineModal() {
    const modalEl = DOM.modalAiPipeline || document.getElementById('modal-ai-pipeline');
    if (!modalEl) return;

    // Reset view steps
    if (DOM.aiStepPromptContainer) DOM.aiStepPromptContainer.classList.remove('hidden');
    if (DOM.aiStepPreviewContainer) DOM.aiStepPreviewContainer.classList.add('hidden');
    if (DOM.aiFooterPrompt) DOM.aiFooterPrompt.classList.remove('hidden');
    if (DOM.aiFooterPreview) DOM.aiFooterPreview.classList.add('hidden');
    if (DOM.aiGenerationStatus) DOM.aiGenerationStatus.classList.add('hidden');
    if (DOM.aiSettingsPanel) DOM.aiSettingsPanel.classList.add('hidden');

    modalEl.classList.remove('hidden');
    setTimeout(() => {
      if (DOM.aiInputPrompt) DOM.aiInputPrompt.focus();
    }, 50);

    // Populate folders
    try {
      await loadAvailableFolders();
    } catch (e) {}

    populateFolderSelect(DOM.aiSelectFolder, 'dvd_flow');
    await updateAiFolderTablesPreview();

    // Load AI config
    const cfg = getAiConfig();
    if (DOM.aiConfigProvider) DOM.aiConfigProvider.value = cfg.provider || 'deepseek';
    if (DOM.aiConfigModel) DOM.aiConfigModel.value = cfg.model || (cfg.provider === 'deepseek' ? 'deepseek-chat' : 'gemini-3.8-flash');
    if (DOM.aiConfigKey) DOM.aiConfigKey.value = cfg.apiKey || '';
    if (DOM.aiConfigBaseurl) DOM.aiConfigBaseurl.value = cfg.baseUrl || '';

    handleAiProviderChange();
  }

  function closeAiPipelineModal() {
    if (DOM.modalAiPipeline) DOM.modalAiPipeline.classList.add('hidden');
    const modalEl = document.getElementById('modal-ai-pipeline');
    if (modalEl) modalEl.classList.add('hidden');
  }

  function toggleAiSettingsPanel() {
    if (DOM.aiSettingsPanel) {
      DOM.aiSettingsPanel.classList.toggle('hidden');
    }
  }

  function handleAiProviderChange() {
    const prov = (DOM.aiConfigProvider ? DOM.aiConfigProvider.value : 'deepseek').toLowerCase();
    if (DOM.aiGroupBaseurl) {
      if (prov === 'ollama' || prov === 'custom') {
        DOM.aiGroupBaseurl.classList.remove('hidden');
      } else {
        DOM.aiGroupBaseurl.classList.add('hidden');
      }
    }

    if (DOM.aiConfigKey) {
      if (prov === 'deepseek') DOM.aiConfigKey.placeholder = 'sk-... (Chave DeepSeek)';
      else if (prov === 'openrouter') DOM.aiConfigKey.placeholder = 'sk-or-v1-... (Chave OpenRouter)';
      else if (prov === 'openai') DOM.aiConfigKey.placeholder = 'sk-proj-... (Chave OpenAI)';
      else if (prov === 'groq') DOM.aiConfigKey.placeholder = 'gsk_... (Chave Groq)';
      else if (prov === 'claude') DOM.aiConfigKey.placeholder = 'sk-ant-... (Chave Anthropic Claude)';
      else if (prov === 'gemini') DOM.aiConfigKey.placeholder = 'AIzaSy... (Chave Google AI Studio)';
      else if (prov === 'ollama') DOM.aiConfigKey.placeholder = 'Opcional para Ollama local';
      else DOM.aiConfigKey.placeholder = 'Chave de API / Bearer Token';
    }

    const curModel = DOM.aiConfigModel ? DOM.aiConfigModel.value.trim().toLowerCase() : '';
    const isModelMismatched = !curModel ||
      (prov === 'deepseek' && (curModel.includes('gemini') || curModel.includes('gpt') || curModel.includes('claude'))) ||
      (prov === 'openrouter' && (curModel.includes('gemini') || curModel === 'gpt-4o-mini')) ||
      (prov === 'openai' && (curModel.includes('gemini') || curModel.includes('deepseek') || curModel.includes('claude'))) ||
      (prov === 'gemini' && (curModel.includes('deepseek') || curModel.includes('gpt') || curModel.includes('claude') || curModel === 'gemini-1.5-flash')) ||
      (prov === 'groq' && (curModel.includes('gemini') || curModel.includes('deepseek') || curModel.includes('gpt'))) ||
      (prov === 'claude' && (curModel.includes('gemini') || curModel.includes('deepseek') || curModel.includes('gpt')));

    if (DOM.aiConfigModel && (isModelMismatched || DOM.aiConfigModel.dataset.auto === 'true')) {
      if (prov === 'deepseek') DOM.aiConfigModel.value = 'deepseek-chat';
      else if (prov === 'openrouter') DOM.aiConfigModel.value = 'deepseek/deepseek-chat';
      else if (prov === 'gemini') DOM.aiConfigModel.value = 'gemini-3.8-flash';
      else if (prov === 'openai') DOM.aiConfigModel.value = 'gpt-4o-mini';
      else if (prov === 'groq') DOM.aiConfigModel.value = 'llama-3.3-70b-versatile';
      else if (prov === 'claude') DOM.aiConfigModel.value = 'claude-3-5-haiku-20241022';
      else if (prov === 'ollama') DOM.aiConfigModel.value = 'llama3.2';
      else if (prov === 'custom') DOM.aiConfigModel.value = '';
      DOM.aiConfigModel.dataset.auto = 'true';
    }
  }

  function handleAiKeyInput() {
    if (!DOM.aiConfigKey || !DOM.aiConfigProvider) return;
    const val = DOM.aiConfigKey.value.trim();
    if (!val) return;

    let detectedProv = null;
    if (val.startsWith('sk-proj-')) detectedProv = 'openai';
    else if (val.startsWith('sk-or-')) detectedProv = 'openrouter';
    else if (val.startsWith('sk-ant-')) detectedProv = 'claude';
    else if (val.startsWith('gsk_')) detectedProv = 'groq';
    else if (val.startsWith('AIzaSy')) detectedProv = 'gemini';
    else if (val.startsWith('sk-')) detectedProv = 'deepseek';

    if (detectedProv && detectedProv !== DOM.aiConfigProvider.value) {
      DOM.aiConfigProvider.value = detectedProv;
      handleAiProviderChange();
      const label = detectedProv.toUpperCase();
      showToast(`Provedor ajustado automaticamente para ${label}`);
    }
  }

  function toggleKeyVisibility() {
    if (!DOM.aiConfigKey) return;
    if (DOM.aiConfigKey.type === 'password') {
      DOM.aiConfigKey.type = 'text';
    } else {
      DOM.aiConfigKey.type = 'password';
    }
  }

  function handleSaveAiSettings() {
    const prov = DOM.aiConfigProvider ? DOM.aiConfigProvider.value : 'deepseek';
    let mod = DOM.aiConfigModel ? DOM.aiConfigModel.value.trim() : '';
    if (!mod) {
      if (prov === 'deepseek') mod = 'deepseek-chat';
      else if (prov === 'openrouter') mod = 'deepseek/deepseek-chat';
      else if (prov === 'gemini') mod = 'gemini-3.8-flash';
      else if (prov === 'openai') mod = 'gpt-4o-mini';
      else if (prov === 'groq') mod = 'llama-3.3-70b-versatile';
      else if (prov === 'claude') mod = 'claude-3-5-haiku-20241022';
      else if (prov === 'ollama') mod = 'llama3.2';
    }

    const cfg = {
      provider: prov,
      model: mod,
      apiKey: DOM.aiConfigKey ? DOM.aiConfigKey.value.trim() : '',
      baseUrl: DOM.aiConfigBaseurl ? DOM.aiConfigBaseurl.value.trim() : ''
    };
    saveAiConfig(cfg);

    if (DOM.aiSettingsSaveFeedback) {
      DOM.aiSettingsSaveFeedback.classList.remove('hidden');
      setTimeout(() => {
        if (DOM.aiSettingsSaveFeedback) DOM.aiSettingsSaveFeedback.classList.add('hidden');
      }, 2000);
    }
    showToast('Configurações de IA salvas com sucesso!');
  }

  async function updateAiFolderTablesPreview() {
    if (!DOM.aiFolderTablesList || !DOM.aiSelectFolder) return;
    let selectedFolder = 'dvd_flow';
    try {
      const parsed = JSON.parse(DOM.aiSelectFolder.value);
      selectedFolder = parsed.folder;
    } catch (e) {
      selectedFolder = DOM.aiSelectFolder.value;
    }

    if (!lakeData || !lakeData.folders || lakeData.folders.length === 0) {
      DOM.aiFolderTablesList.innerHTML = '<span style="font-size:11px; color:#888;"><span class="spinner" style="display:inline-block;width:11px;height:11px;border:2px solid #7c3aed;border-top-color:transparent;border-radius:50%;animation:spin 0.8s linear infinite;margin-right:6px;vertical-align:middle;"></span> Carregando tabelas do lake...</span>';
      try {
        const res = await fetch('/api/lake');
        const data = await res.json();
        if (data && data.success) {
          lakeData = data;
        }
      } catch (err) {
        console.error('Erro ao carregar tabelas do lake:', err);
      }
    }

    const folderObj = (lakeData.folders || []).find(f => f.name === selectedFolder);
    DOM.aiFolderTablesList.innerHTML = '';

    if (!folderObj || !Array.isArray(folderObj.tables) || folderObj.tables.length === 0) {
      DOM.aiFolderTablesList.innerHTML = '<span style="font-size:11px; color:#888;">Nenhuma tabela encontrada nesta pasta.</span>';
      return;
    }

    folderObj.tables.forEach(t => {
      const colCount = Array.isArray(t.columns) ? t.columns.length : 0;
      const pill = document.createElement('span');
      pill.className = 'ai-table-pill';
      pill.innerHTML = `<strong>${t.name}</strong> <span>(${colCount} col)</span>`;
      DOM.aiFolderTablesList.appendChild(pill);
    });
  }

  function handleSwitchPasteSql() {
    if (DOM.aiStepPromptContainer) DOM.aiStepPromptContainer.classList.add('hidden');
    if (DOM.aiStepPreviewContainer) DOM.aiStepPreviewContainer.classList.remove('hidden');
    if (DOM.aiFooterPrompt) DOM.aiFooterPrompt.classList.add('hidden');
    if (DOM.aiFooterPreview) DOM.aiFooterPreview.classList.remove('hidden');

    if (DOM.aiSqlPreview && !DOM.aiSqlPreview.value) {
      DOM.aiSqlPreview.value = `-- Cole aqui o seu script SQL com CTEs
WITH
  passo_1 AS (
    SELECT * FROM venda LIMIT 100
  ),
  passo_2 AS (
    SELECT * FROM passo_1
  )
SELECT * FROM passo_2;`;
    }
    setTimeout(() => {
      if (DOM.aiSqlPreview) DOM.aiSqlPreview.focus();
    }, 50);
  }

  function handleAiBackToPrompt() {
    if (DOM.aiStepPromptContainer) DOM.aiStepPromptContainer.classList.remove('hidden');
    if (DOM.aiStepPreviewContainer) DOM.aiStepPreviewContainer.classList.add('hidden');
    if (DOM.aiFooterPrompt) DOM.aiFooterPrompt.classList.remove('hidden');
    if (DOM.aiFooterPreview) DOM.aiFooterPreview.classList.add('hidden');
  }

  async function handleRunAiGenerate() {
    const promptText = (DOM.aiInputPrompt ? DOM.aiInputPrompt.value : '').trim();
    if (!promptText) {
      showToast('Por favor, informe a instrução para o assistente.');
      if (DOM.aiInputPrompt) DOM.aiInputPrompt.focus();
      return;
    }

    let selectedFolder = 'dvd_flow';
    try {
      const parsed = JSON.parse(DOM.aiSelectFolder.value);
      selectedFolder = parsed.folder;
    } catch (e) {
      selectedFolder = DOM.aiSelectFolder.value || 'dvd_flow';
    }

    const folderObj = (lakeData.folders || []).find(f => f.name === selectedFolder);
    const tables = folderObj ? folderObj.tables : [];

    const cfg = getAiConfig();

    if (DOM.aiGenerationStatus) {
      DOM.aiGenerationStatus.classList.remove('hidden');
      if (DOM.aiStatusText) DOM.aiStatusText.textContent = `O assistente está analisando o esquema da pasta "${selectedFolder}" e gerando as CTEs...`;
    }
    if (DOM.btnRunAiGenerate) {
      DOM.btnRunAiGenerate.disabled = true;
    }

    try {
      const res = await fetch('/api/ai/generate-cte', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: cfg.provider,
          apiKey: cfg.apiKey,
          model: cfg.model,
          baseUrl: cfg.baseUrl,
          prompt: promptText,
          folder: selectedFolder,
          tables: tables
        })
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Falha ao gerar CTE com IA');
      }

      if (DOM.aiSqlPreview) {
        DOM.aiSqlPreview.value = data.sql;
      }

      // Transition to preview step
      if (DOM.aiStepPromptContainer) DOM.aiStepPromptContainer.classList.add('hidden');
      if (DOM.aiStepPreviewContainer) DOM.aiStepPreviewContainer.classList.remove('hidden');
      if (DOM.aiFooterPrompt) DOM.aiFooterPrompt.classList.add('hidden');
      if (DOM.aiFooterPreview) DOM.aiFooterPreview.classList.remove('hidden');

      showToast('✨ Consulta CTE gerada com sucesso! Revise e confirme.');
    } catch (err) {
      showAlertDialog({ title: 'Assistente de IA', message: err.message, type: 'error' });
      if (err.message.includes('Chave de API') || err.message.includes('configurar sua chave')) {
        toggleAiSettingsPanel();
      }
    } finally {
      if (DOM.aiGenerationStatus) DOM.aiGenerationStatus.classList.add('hidden');
      if (DOM.btnRunAiGenerate) DOM.btnRunAiGenerate.disabled = false;
    }
  }

  function handleConfirmGenerateCards() {
    const sqlText = (DOM.aiSqlPreview ? DOM.aiSqlPreview.value : '').trim();
    if (!sqlText) {
      showToast('Nenhum SQL para converter em cartões.');
      return;
    }

    const ok = convertSqlCteToCanvas(sqlText);
    if (ok) {
      closeAiPipelineModal();
    }
  }

  function switchLeftTab(tabName) {
    if (tabName === 'lake') {
      DOM.leftTabFiles.classList.remove('active');
      DOM.leftTabLake.classList.add('active');
      DOM.paneFiles.classList.remove('active');
      DOM.paneFiles.classList.add('hidden');
      DOM.paneLake.classList.add('active');
      DOM.paneLake.classList.remove('hidden');
      if (!lakeData.folders || lakeData.folders.length === 0) {
        loadLakeData();
      }
    } else {
      DOM.leftTabLake.classList.remove('active');
      DOM.leftTabFiles.classList.add('active');
      DOM.paneLake.classList.remove('active');
      DOM.paneLake.classList.add('hidden');
      DOM.paneFiles.classList.add('active');
      DOM.paneFiles.classList.remove('hidden');
    }
  }

  async function loadLakeData(force = false) {
    if (isLoadingLake && !force) return;
    isLoadingLake = true;
    DOM.lakeTree.innerHTML = `
      <div style="padding: 24px 12px; text-align: center; color: var(--text-muted); font-size: 12px;">
        <div class="spinner" style="display:inline-block; width:18px; height:18px; border:2px solid #7c3aed; border-top-color:transparent; border-radius:50%; animation: spin 0.8s linear infinite; margin-bottom: 8px;"></div>
        <div>Conectando ao Data Lake DuckDB...</div>
      </div>
    `;

    try {
      const res = await fetch('/api/lake');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && data.success) {
        lakeData = data;
        // Folders and tables remain collapsed by default to keep the explorer clean
        renderLakeTree();
        updateRightSidebarDbt();
      } else {
        throw new Error(data.error || 'Falha ao carregar conexões');
      }
    } catch (err) {
      console.error('Erro ao carregar lake:', err);
      DOM.lakeTree.innerHTML = `
        <div style="padding: 20px 12px; color: #ef4444; font-size: 12px; text-align: center;">
          <p style="margin-bottom: 8px; font-weight:600;">Não foi possível carregar conexões</p>
          <p style="color: var(--text-muted); font-size: 11px; margin-bottom: 12px;">${escapeHtml(err.message)}</p>
          <button id="btn-retry-lake" style="background:#7c3aed; color:#fff; border:none; padding:5px 12px; border-radius:4px; cursor:pointer; font-size:11px;">Tentar novamente</button>
        </div>
      `;
      const retryBtn = document.getElementById('btn-retry-lake');
      if (retryBtn) retryBtn.addEventListener('click', () => loadLakeData(true));
    } finally {
      isLoadingLake = false;
    }
  }

  function getTypeBadge(colType) {
    const t = (colType || '').toUpperCase();
    if (t.includes('INT') || t.includes('FLOAT') || t.includes('DOUBLE') || t.includes('DECIMAL') || t.includes('NUMERIC') || t.includes('BIGINT')) {
      return { class: 'type-number', label: colType.toLowerCase() };
    }
    if (t.includes('DATE') || t.includes('TIME') || t.includes('TIMESTAMP')) {
      return { class: 'type-date', label: colType.toLowerCase() };
    }
    if (t.includes('VARCHAR') || t.includes('CHAR') || t.includes('TEXT') || t.includes('STRING')) {
      return { class: 'type-text', label: colType.toLowerCase() };
    }
    return { class: 'type-other', label: colType.toLowerCase() };
  }

  function renderLakeTree() {
    DOM.lakeTree.innerHTML = '';
    const q = lakeSearchTerm.toLowerCase().trim();

    if (!lakeData || !lakeData.folders || lakeData.folders.length === 0) {
      DOM.lakeTree.innerHTML = `
        <div style="padding: 24px 12px; text-align: center; color: var(--text-muted); font-size: 12px;">
          <svg style="width:32px; height:32px; stroke:#6b7280; margin:0 auto 8px; display:block;" viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
          <p>Nenhuma base CSV ou Parquet encontrada.</p>
          <p style="font-size:11px; margin-top:4px; color:#9ca3af;">Coloque arquivos .csv ou .parquet no projeto ou na pasta lake/.</p>
        </div>
      `;
      return;
    }

    let totalMatches = 0;

    lakeData.folders.forEach(folder => {
      const filteredTables = (folder.tables || []).filter(table => {
        if (!q) return true;
        if (folder.name.toLowerCase().includes(q)) return true;
        if (table.name.toLowerCase().includes(q) || table.fullName.toLowerCase().includes(q)) return true;
        if (table.columns && table.columns.some(c => c.name.toLowerCase().includes(q) || (c.type && c.type.toLowerCase().includes(q)))) {
          return true;
        }
        return false;
      });

      if (filteredTables.length === 0) return;
      totalMatches += filteredTables.length;

      const isS3Folder = folder.isS3 || folder.name.toLowerCase().includes('s3');
      const folderEl = document.createElement('div');
      folderEl.className = 'lake-folder';

      const isFolderExpanded = q ? true : lakeExpandedFolders.has(folder.name);

      const folderHeader = document.createElement('div');
      folderHeader.className = 'lake-folder-header';
      folderHeader.innerHTML = `
        <svg class="lake-chevron ${isFolderExpanded ? 'expanded' : ''}" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>
        ${isS3Folder ?
          '<svg class="lake-folder-icon" style="stroke:#38bdf8;" viewBox="0 0 24 24"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>' :
          '<svg class="lake-folder-icon" viewBox="0 0 24 24"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>'
        }
        <span>${escapeHtml(folder.name)}</span>
        ${isS3Folder ? '<span class="lake-badge-s3">☁ S3</span>' : ''}
        <span class="lake-badge">${filteredTables.length} ${filteredTables.length === 1 ? 'tabela' : 'tabelas'}</span>
        <button class="lake-btn-action btn-folder-upload" title="Adicionar dados a esta pasta (${escapeHtml(folder.name)})" style="margin-left:4px;">
          <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
        </button>
      `;

      const btnFolderUpload = folderHeader.querySelector('.btn-folder-upload');
      if (btnFolderUpload) {
        btnFolderUpload.addEventListener('click', (e) => {
          e.stopPropagation();
          openUploadLakeModal(folder.name);
        });
      }

      folderHeader.addEventListener('click', (e) => {
        if (e.target.closest('.lake-btn-action')) return;
        if (lakeExpandedFolders.has(folder.name)) {
          lakeExpandedFolders.delete(folder.name);
        } else {
          lakeExpandedFolders.add(folder.name);
        }
        renderLakeTree();
        updateRightSidebarDbt();
      });

      folderEl.appendChild(folderHeader);

      if (isFolderExpanded) {
        const tablesGroup = document.createElement('div');
        tablesGroup.className = 'lake-tables-group';

        filteredTables.forEach(table => {
          const tableEl = document.createElement('div');
          tableEl.className = 'lake-table';

          const targetQueryName = table.isS3 ? (table.fullName || table.name) : table.name;
          const isTableExpanded = q ? true : (lakeExpandedTables.has(table.fullName) || lakeExpandedTables.has(table.name));

          const tableHeader = document.createElement('div');
          tableHeader.className = 'lake-table-header';
          tableHeader.setAttribute('draggable', 'true');
          tableHeader.setAttribute('title', `Tabela ${table.isS3 ? 'S3' : 'Local'} ${targetQueryName} (${table.rowCount || 0} linhas) - Arraste para o Canvas ou use os botões ao passar o mouse`);

          tableHeader.innerHTML = `
            <svg class="lake-chevron ${isTableExpanded ? 'expanded' : ''}" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>
            <svg class="lake-table-icon" style="${table.isS3 ? 'stroke:#38bdf8;' : ''}" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
            <span class="lake-table-name">${escapeHtml(table.name)}</span>
            ${table.isS3 ? '<span class="lake-badge-s3" style="font-size:8px; padding:0 4px; margin-left:4px;">S3</span>' : ''}
            <span class="lake-badge lake-badge-table">${table.columns?.length || 0} cols</span>
            <div class="lake-table-actions">
              <button class="lake-btn-action btn-lake-preview" title="Prévia Kaggle da Tabela">
                <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button class="lake-btn-action btn-lake-add" title="Adicionar step desta tabela ao Canvas">
                <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
              </button>
              <button class="lake-btn-action btn-lake-copy" title="Copiar 'SELECT * FROM ${escapeHtml(targetQueryName)}'">
                <svg viewBox="0 0 24 24"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
              </button>
            </div>
          `;

          tableHeader.addEventListener('click', (e) => {
            if (e.target.closest('.lake-table-actions')) return;
            if (lakeExpandedTables.has(table.fullName) || lakeExpandedTables.has(table.name)) {
              lakeExpandedTables.delete(table.fullName);
              lakeExpandedTables.delete(table.name);
            } else {
              lakeExpandedTables.add(table.fullName);
              lakeExpandedTables.add(table.name);
            }
            renderLakeTree();
        updateRightSidebarDbt();
          });

          tableHeader.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            runDuckDBQueryAndShowDrawer(`select * from ${targetQueryName};`, `Tabela: ${targetQueryName}`);
          });

          const btnPreview = tableHeader.querySelector('.btn-lake-preview');
          if (btnPreview) {
            btnPreview.addEventListener('click', (e) => {
              e.stopPropagation();
              runDuckDBQueryAndShowDrawer(`select * from ${targetQueryName};`, `Tabela: ${targetQueryName}`);
            });
          }

          const btnAdd = tableHeader.querySelector('.btn-lake-add');
          if (btnAdd) {
            btnAdd.addEventListener('click', (e) => {
              e.stopPropagation();
              addTableCardToCanvas(targetQueryName);
            });
          }

          const btnCopy = tableHeader.querySelector('.btn-lake-copy');
          if (btnCopy) {
            btnCopy.addEventListener('click', (e) => {
              e.stopPropagation();
              const sql = `select * from ${targetQueryName}`;
              navigator.clipboard.writeText(sql).then(() => {
                showToast(`Copiado: "${sql}"`);
              }).catch(() => {
                showToast(`Copiado: "${sql}"`);
              });
            });
          }

          tableHeader.addEventListener('dragstart', (e) => {
            currentDraggingItem = {
              type: 'lake-table',
              id: 'lake-' + targetQueryName,
              name: targetQueryName,
              tableName: targetQueryName,
              fullName: table.fullName,
              isS3: !!table.isS3
            };
            e.dataTransfer.setData('text/plain', JSON.stringify(currentDraggingItem));
            e.dataTransfer.effectAllowed = 'copy';
          });
          tableHeader.addEventListener('dragend', () => {
            currentDraggingItem = null;
          });

          tableEl.appendChild(tableHeader);

          if (isTableExpanded && table.columns && table.columns.length > 0) {
            const colsList = document.createElement('div');
            colsList.className = 'lake-columns-list';

            const filteredCols = table.columns.filter(col => {
              if (!q) return true;
              return col.name.toLowerCase().includes(q) || (col.type && col.type.toLowerCase().includes(q));
            });

            filteredCols.forEach(col => {
              const colEl = document.createElement('div');
              colEl.className = 'lake-column-item';
              colEl.setAttribute('draggable', 'true');
              colEl.setAttribute('title', `Campo: ${col.name} (${col.type}) - Arraste para o canvas ou clique para copiar`);

              const badgeInfo = getTypeBadge(col.type);

              colEl.innerHTML = `
                <div class="lake-column-name">
                  <svg class="lake-column-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/></svg>
                  <span>${escapeHtml(col.name)}</span>
                </div>
                <span class="type-pill ${badgeInfo.class}">${escapeHtml(badgeInfo.label)}</span>
              `;

              colEl.addEventListener('click', () => {
                navigator.clipboard.writeText(col.name).then(() => {
                  showToast(`Campo "${col.name}" copiado!`);
                });
              });

              colEl.addEventListener('dragstart', (e) => {
                currentDraggingItem = {
                  type: 'lake-column',
                  id: 'col-' + col.name,
                  name: col.name,
                  columnName: col.name,
                  tableName: table.name
                };
                e.dataTransfer.setData('text/plain', JSON.stringify(currentDraggingItem));
                e.dataTransfer.effectAllowed = 'copy';
              });
              colEl.addEventListener('dragend', () => {
                currentDraggingItem = null;
              });

              colsList.appendChild(colEl);
            });

            tableEl.appendChild(colsList);
          }

          tablesGroup.appendChild(tableEl);
        });

        folderEl.appendChild(tablesGroup);
      }

      DOM.lakeTree.appendChild(folderEl);
    });

    if (totalMatches === 0 && q) {
      DOM.lakeTree.innerHTML = `
        <div style="padding: 24px 12px; text-align: center; color: var(--text-muted); font-size: 12px;">
          <p>Nenhuma tabela ou campo encontrado para "${escapeHtml(q)}".</p>
        </div>
      `;
    }
  }

  // ==========================================================================
  // RENDERING COMPONENTS
  // ==========================================================================

  // Multi-Tab Bar
  function renderTabs() {
    DOM.tabsContainer.innerHTML = '';
    state.openTabs.forEach(id => {
      const isCanvas = state.canvases && state.canvases.some(c => c.id === id);
      const isNote = state.notes.some(n => n.id === id);
      if (!isCanvas && !isNote) return;

      const title = isCanvas
        ? state.canvases.find(c => c.id === id).name
        : state.notes.find(n => n.id === id).title;

      const tab = document.createElement('div');
      const isActive = id === state.activeTabId;
      tab.className = `tab-item ${isActive ? 'active' : ''}`;

      const iconSvg = isCanvas
        ? `<svg class="icon icon-sm" viewBox="0 0 24 24"><rect width="8" height="8" x="3" y="3" rx="2"/><rect width="8" height="8" x="13" y="3" rx="2"/><rect width="8" height="8" x="3" y="13" rx="2"/><rect width="8" height="8" x="13" y="13" rx="2"/></svg>`
        : `<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/></svg>`;

      tab.innerHTML = `
        ${iconSvg}
        <span class="tab-title">${escapeHtml(title)}</span>
        <span class="tab-close" title="Fechar aba">&times;</span>
      `;

      tab.addEventListener('click', () => switchToTab(id));
      tab.querySelector('.tab-close').addEventListener('click', (e) => closeTab(id, e));
      DOM.tabsContainer.appendChild(tab);
    });
  }

  let currentDraggingItem = null;
  let movingItem = null;

  // File Tree Explorer
  function renderFileTree() {
    const filter = DOM.fileSearchInput.value.toLowerCase().trim();
    DOM.fileTree.innerHTML = '';

    // First ensure all canvases have their notes synced
    (state.canvases || []).forEach(c => ensureCanvasNodesHaveNotes(c));

    // Collect IDs of notes that are inside ANY canvas
    const canvasNoteIds = new Set();
    (state.canvases || []).forEach(c => {
      (c.nodes || []).forEach(n => {
        if (n.noteId) canvasNoteIds.add(n.noteId);
      });
    });

    // 1. Canvases in Root (Documentation canvas sorted first)
    const rootCanvases = (state.canvases || []).filter(c => !c.folderId && (!filter || c.name.toLowerCase().includes(filter) || (c.nodes || []).some(n => (n.title || '').toLowerCase().includes(filter))));
    rootCanvases.sort((a, b) => {
      if (a.id === DOCS_CANVAS_ID) return -1;
      if (b.id === DOCS_CANVAS_ID) return 1;
      return a.name.localeCompare(b.name);
    });
    rootCanvases.forEach(canvas => {
      DOM.fileTree.appendChild(createCanvasTreeGroup(canvas, filter));
    });

    // 2. Folders
    state.folders.forEach(folder => {
      const folderCanvases = (state.canvases || []).filter(c => c.folderId === folder.id && (!filter || c.name.toLowerCase().includes(filter) || (c.nodes || []).some(n => (n.title || '').toLowerCase().includes(filter))));
      const folderNotes = state.notes.filter(n => n.folderId === folder.id && !canvasNoteIds.has(n.id) && (!filter || n.title.toLowerCase().includes(filter)));
      if (filter && folderNotes.length === 0 && folderCanvases.length === 0) return;

      const folderEl = document.createElement('div');
      folderEl.className = 'tree-folder-group';

      folderEl.innerHTML = `
        <div class="tree-folder" data-folder-id="${folder.id}">
          <div class="folder-header">
            <span class="folder-toggle open">▶</span>
            <svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>
            <span class="folder-name">${escapeHtml(folder.name)}</span>
            <div class="folder-actions">
              <button class="btn-tree-more" title="Opções da pasta">
                <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="12" cy="19" r="2"/></svg>
              </button>
            </div>
          </div>
        </div>
        <div class="folder-children" id="folder-children-${folder.id}"></div>
      `;

      const childrenContainer = folderEl.querySelector(`#folder-children-${folder.id}`);
      folderCanvases.forEach(canvas => {
        childrenContainer.appendChild(createCanvasTreeGroup(canvas, filter));
      });
      folderNotes.forEach(note => {
        childrenContainer.appendChild(createFileTreeItem(note, 'note'));
      });

      const folderHeader = folderEl.querySelector('.folder-header');
      const folderToggle = folderEl.querySelector('.folder-toggle');
      const folderMoreBtn = folderEl.querySelector('.btn-tree-more');

      // Expand / Collapse on clicking header (except more button)
      folderHeader.addEventListener('click', (e) => {
        if (e.target.closest('.folder-actions')) return;
        const isCollapsed = childrenContainer.classList.toggle('collapsed');
        folderToggle.classList.toggle('open', !isCollapsed);
      });

      // Folder Three-Dots Options
      folderMoreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openFolderContextMenu(e, folder);
      });

      // Folder Right-Click Context Menu
      folderHeader.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openFolderContextMenu(e, folder);
      });

      // Drag and Drop over Folder
      const treeFolderEl = folderEl.querySelector('.tree-folder');

      // Make folder draggable onto Canvas
      treeFolderEl.setAttribute('draggable', 'true');
      treeFolderEl.addEventListener('dragstart', (e) => {
        if (e.target.closest('.btn-tree-more') || e.target.closest('.folder-toggle')) {
          e.preventDefault();
          return;
        }
        currentDraggingItem = { id: folder.id, type: 'folder' };
        e.dataTransfer.setData('text/plain', JSON.stringify({ id: folder.id, type: 'folder' }));
        e.dataTransfer.effectAllowed = 'copyMove';
        treeFolderEl.classList.add('is-dragging');
      });

      treeFolderEl.addEventListener('dragend', () => {
        treeFolderEl.classList.remove('is-dragging');
        currentDraggingItem = null;
        document.querySelectorAll('.drag-hover').forEach(el => el.classList.remove('drag-hover'));
        DOM.canvasViewport.classList.remove('canvas-drag-over');
      });

      folderEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        treeFolderEl.classList.add('drag-hover');
      });

      folderEl.addEventListener('dragenter', (e) => {
        e.preventDefault();
        e.stopPropagation();
        treeFolderEl.classList.add('drag-hover');
      });

      folderEl.addEventListener('dragleave', (e) => {
        if (!folderEl.contains(e.relatedTarget)) {
          treeFolderEl.classList.remove('drag-hover');
        }
      });

      folderEl.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        treeFolderEl.classList.remove('drag-hover');

        let dragData = currentDraggingItem;
        if (!dragData) {
          try {
            dragData = JSON.parse(e.dataTransfer.getData('text/plain'));
          } catch (err) {}
        }
        if (!dragData || !dragData.id) return;

        moveItemToFolder(dragData.id, dragData.type, folder.id);

        // Auto-expand folder
        childrenContainer.classList.remove('collapsed');
        folderToggle.classList.add('open');
      });

      DOM.fileTree.appendChild(folderEl);
    });

    // 3. Root Notes (only notes not inside any canvas)
    const rootNotes = state.notes.filter(n => !n.folderId && !canvasNoteIds.has(n.id) && (!filter || n.title.toLowerCase().includes(filter)));
    rootNotes.forEach(note => {
      DOM.fileTree.appendChild(createFileTreeItem(note, 'note'));
    });
  }

  function openCanvasNodeContextMenu(e, canvas, node) {
    const title = node.title || 'Sem título';
    const items = [
      {
        icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><line x1="14.5" y1="14.5" x2="17" y2="17"/></svg>',
        label: 'Focar no Canvas',
        action: () => focusCanvasNode(canvas.id, node.id)
      }
    ];

    if (node.noteId) {
      items.push({
        icon: '<svg viewBox="0 0 24 24"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>',
        label: 'Abrir no Editor',
        action: () => openNote(node.noteId)
      });
    }

    items.push({ divider: true });

    items.push({
      icon: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
      label: 'Renomear',
      action: async () => {
        const newTitle = await showPromptDialog({
          title: 'Renomear Cartão / Script',
          message: 'Digite o novo nome:',
          defaultValue: title,
          confirmText: 'Salvar Nome',
          icon: 'edit'
        });
        if (newTitle && newTitle.trim() && newTitle.trim() !== title) {
          node.title = newTitle.trim();
          if (node.noteId) {
            const ln = state.notes.find(n => n.id === node.noteId);
            if (ln) {
              ln.title = node.title;
              ln.updatedAt = Date.now();
            }
          }
          renderCanvasContent();
          renderFileTree();
          saveVault();
        }
      }
    });

    items.push({
      icon: '<svg viewBox="0 0 24 24"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>',
      label: 'Excluir do Canvas',
      danger: true,
      action: async () => {
        const ok = await showConfirmDialog({
          title: 'Excluir do Canvas',
          message: `Deseja remover o cartão "${title}" do canvas?`,
          confirmText: 'Remover',
          cancelText: 'Cancelar',
          danger: true,
          icon: 'trash'
        });
        if (ok) {
          canvas.nodes = canvas.nodes.filter(n => n.id !== node.id);
          canvas.edges = canvas.edges.filter(ed => ed.fromNode !== node.id && ed.toNode !== node.id);
          if (selectedCanvasNodeId === node.id) selectedCanvasNodeId = null;
          if (node.noteId) {
            const ln = state.notes.find(n => n.id === node.noteId);
            if (ln && ln.canvasId === canvas.id) {
              state.notes = state.notes.filter(n => n.id !== node.noteId);
            }
          }
          renderCanvasContent();
          renderFileTree();
          saveVault();
        }
      }
    });

    showContextMenu(e.clientX, e.clientY, items);
  }

  function createCanvasTreeGroup(canvas, filter = '') {
    ensureCanvasNodesHaveNotes(canvas);

    const groupEl = document.createElement('div');
    groupEl.className = 'tree-canvas-group';
    groupEl.dataset.canvasId = canvas.id;

    if (!state.collapsedCanvases) state.collapsedCanvases = {};
    const isCollapsed = !!state.collapsedCanvases[canvas.id];

    const isActive = canvas.id === state.activeCanvasId && !DOM.canvasWorkspace.classList.contains('hidden');

    const headerEl = document.createElement('div');
    headerEl.className = `tree-file tree-canvas-header ${isActive ? 'active' : ''}`;
    headerEl.setAttribute('draggable', 'true');
    headerEl.dataset.id = canvas.id;
    headerEl.dataset.type = 'canvas';

    const hasCards = Array.isArray(canvas.nodes) && canvas.nodes.length > 0;
    const toggleIcon = hasCards
      ? `<span class="canvas-tree-toggle ${isCollapsed ? '' : 'open'}" title="Expandir/recolher notas do canvas">▶</span>`
      : `<span class="canvas-tree-toggle-spacer"></span>`;

    const isDocCanvas = canvas.id === DOCS_CANVAS_ID;
    const canvasIcon = isDocCanvas
      ? `<svg class="icon icon-sm" style="stroke:#a78bfa;" viewBox="0 0 24 24"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10M6 10h10"/></svg>`
      : `<svg class="icon icon-sm" viewBox="0 0 24 24"><rect width="8" height="8" x="3" y="3" rx="2"/><rect width="8" height="8" x="13" y="3" rx="2"/><rect width="8" height="8" x="3" y="13" rx="2"/><rect width="8" height="8" x="13" y="13" rx="2"/></svg>`;

    headerEl.innerHTML = `
      ${toggleIcon}
      ${canvasIcon}
      <span class="file-title" title="${escapeHtml(canvas.name)}">${escapeHtml(canvas.name)}</span>
      <span class="canvas-badge ${isDocCanvas ? 'badge-doc-canvas' : ''}">${isDocCanvas ? 'GUIA' : 'CANVAS'}</span>
      <div class="file-actions">
        <button class="btn-tree-more" title="Opções do canvas">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="12" cy="19" r="2"/></svg>
        </button>
      </div>
    `;

    // Toggle click
    const toggleBtn = headerEl.querySelector('.canvas-tree-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.collapsedCanvases[canvas.id] = !state.collapsedCanvases[canvas.id];
        renderFileTree();
      });
    }

    // Header click -> open canvas
    headerEl.addEventListener('click', (e) => {
      if (e.target.closest('.file-actions') || e.target.closest('.canvas-tree-toggle')) return;
      openCanvas(canvas.id);
    });

    // Header context menu
    const moreBtn = headerEl.querySelector('.btn-tree-more');
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openFileContextMenu(e, canvas, 'canvas');
    });
    headerEl.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openFileContextMenu(e, canvas, 'canvas');
    });

    // Drag Canvas
    headerEl.addEventListener('dragstart', (e) => {
      currentDraggingItem = { id: canvas.id, type: 'canvas' };
      e.dataTransfer.setData('text/plain', JSON.stringify({ id: canvas.id, type: 'canvas' }));
      e.dataTransfer.effectAllowed = 'move';
      headerEl.classList.add('is-dragging');
    });
    headerEl.addEventListener('dragend', () => {
      headerEl.classList.remove('is-dragging');
      currentDraggingItem = null;
      document.querySelectorAll('.drag-hover').forEach(el => el.classList.remove('drag-hover'));
      DOM.canvasViewport.classList.remove('canvas-drag-over');
    });

    // Accept drops of notes into canvas header in tree
    headerEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'copy';
      headerEl.classList.add('drag-hover');
    });
    headerEl.addEventListener('dragleave', (e) => {
      if (!headerEl.contains(e.relatedTarget)) headerEl.classList.remove('drag-hover');
    });
    headerEl.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      headerEl.classList.remove('drag-hover');
      let dragData = currentDraggingItem;
      if (!dragData) {
        try { dragData = JSON.parse(e.dataTransfer.getData('text/plain')); } catch (err) {}
      }
      if (dragData && dragData.type === 'note') {
        const note = state.notes.find(n => n.id === dragData.id);
        if (note) {
          openCanvas(canvas.id);
          insertNoteToCanvas(note);
        }
      }
    });

    groupEl.appendChild(headerEl);

    // Children: Cards / Notes inside the Canvas
    const childrenContainer = document.createElement('div');
    childrenContainer.className = `canvas-children ${isCollapsed ? 'collapsed' : ''}`;
    childrenContainer.id = `canvas-children-${canvas.id}`;

    if (canvas.nodes && canvas.nodes.length > 0) {
      canvas.nodes.forEach(node => {
        const nodeTitle = node.title || 'Sem título';
        if (filter && !nodeTitle.toLowerCase().includes(filter)) return;

        const isNodeSelected = isActive && selectedCanvasNodeId === node.id;
        const nodeEl = document.createElement('div');
        nodeEl.className = `tree-file tree-canvas-node ${isNodeSelected ? 'selected-node active' : ''}`;
        nodeEl.dataset.nodeId = node.id;
        nodeEl.dataset.canvasId = canvas.id;
        if (node.noteId) nodeEl.dataset.noteId = node.noteId;

        nodeEl.innerHTML = `
          <svg class="icon icon-sm" viewBox="0 0 24 24">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
          <span class="file-title" title="${escapeHtml(nodeTitle)}">${escapeHtml(nodeTitle)}</span>
          <div class="file-actions">
            <button class="btn-tree-more" title="Opções do cartão">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="12" cy="19" r="2"/></svg>
            </button>
          </div>
        `;

        // Click: focus and center on this node in canvas
        nodeEl.addEventListener('click', (e) => {
          if (e.target.closest('.file-actions')) return;
          focusCanvasNode(canvas.id, node.id);
        });

        // Double click: open note in markdown editor
        nodeEl.addEventListener('dblclick', (e) => {
          if (e.target.closest('.file-actions')) return;
          if (node.noteId) openNote(node.noteId);
        });

        // More button & context menu
        const nodeMoreBtn = nodeEl.querySelector('.btn-tree-more');
        nodeMoreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openCanvasNodeContextMenu(e, canvas, node);
        });
        nodeEl.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openCanvasNodeContextMenu(e, canvas, node);
        });

        childrenContainer.appendChild(nodeEl);
      });
    }

    groupEl.appendChild(childrenContainer);
    return groupEl;
  }

  function createFileTreeItem(item, type) {
    const isCanvas = type === 'canvas';
    const fileEl = document.createElement('div');
    const isActive = isCanvas
      ? (item.id === state.activeCanvasId && !DOM.canvasWorkspace.classList.contains('hidden'))
      : (item.id === state.activeNoteId && !DOM.editorWorkspace.classList.contains('hidden'));

    fileEl.className = `tree-file ${isActive ? 'active' : ''}`;
    fileEl.setAttribute('draggable', 'true');
    fileEl.dataset.id = item.id;
    fileEl.dataset.type = type;

    const title = isCanvas ? item.name : item.title;
    const iconSvg = isCanvas
      ? '<rect width="8" height="8" x="3" y="3" rx="2"/><rect width="8" height="8" x="13" y="3" rx="2"/><rect width="8" height="8" x="3" y="13" rx="2"/><rect width="8" height="8" x="13" y="13" rx="2"/>'
      : '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/>';

    fileEl.innerHTML = `
      <svg class="icon icon-sm" viewBox="0 0 24 24">${iconSvg}</svg>
      <span class="file-title" title="${escapeHtml(title)}">${escapeHtml(title)}</span>
      ${isCanvas ? '<span class="canvas-badge">CANVAS</span>' : ''}
      <div class="file-actions">
        <button class="btn-tree-more" title="Opções do arquivo">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="12" cy="19" r="2"/></svg>
        </button>
      </div>
    `;

    // Click to Open
    fileEl.addEventListener('click', (e) => {
      if (e.target.closest('.file-actions')) return;
      if (isCanvas) openCanvas(item.id);
      else openNote(item.id);
    });

    // Three-Dots Menu Button
    const moreBtn = fileEl.querySelector('.btn-tree-more');
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openFileContextMenu(e, item, type);
    });

    // Right-Click Context Menu
    fileEl.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openFileContextMenu(e, item, type);
    });

    // Drag and Drop Events
    fileEl.addEventListener('dragstart', (e) => {
      currentDraggingItem = { id: item.id, type };
      e.dataTransfer.setData('text/plain', JSON.stringify({ id: item.id, type }));
      e.dataTransfer.effectAllowed = 'move';
      fileEl.classList.add('is-dragging');
    });

    fileEl.addEventListener('dragend', () => {
      fileEl.classList.remove('is-dragging');
      currentDraggingItem = null;
      document.querySelectorAll('.drag-hover').forEach(el => el.classList.remove('drag-hover'));
      DOM.fileTree.classList.remove('drag-hover-root');
      DOM.canvasViewport.classList.remove('canvas-drag-over');
    });

    return fileEl;
  }

  // Move Item (Note or Canvas) to Folder or Root
  function moveItemToFolder(id, type, targetFolderId) {
    if (type === 'canvas') {
      const canvas = state.canvases && state.canvases.find(c => c.id === id);
      if (canvas) {
        canvas.folderId = targetFolderId;
        if (canvas.nodes) {
          canvas.nodes.forEach(node => {
            if (node.noteId) {
              const ln = state.notes.find(n => n.id === node.noteId);
              if (ln && ln.canvasId === canvas.id) {
                ln.folderId = targetFolderId;
              }
            }
          });
        }
        saveVault();
        renderFileTree();
      }
    } else {
      const note = state.notes.find(n => n.id === id);
      if (note) {
        note.folderId = targetFolderId;
        note.updatedAt = Date.now();
        if (state.activeNoteId === note.id) {
          updateBreadcrumbs(note);
        }
        saveVault();
        renderFileTree();
      }
    }
  }

  // Context Menu Helpers
  function showContextMenu(x, y, items) {
    const menu = DOM.contextMenu;
    if (!menu) return;

    menu.innerHTML = '';
    items.forEach(item => {
      if (item.divider) {
        const div = document.createElement('div');
        div.className = 'context-menu-divider';
        menu.appendChild(div);
      } else {
        const itemEl = document.createElement('div');
        itemEl.className = `context-menu-item ${item.danger ? 'danger' : ''}`;
        itemEl.innerHTML = `
          ${item.icon || ''}
          <span>${escapeHtml(item.label)}</span>
        `;
        itemEl.addEventListener('click', (e) => {
          e.stopPropagation();
          hideContextMenu();
          if (item.action) item.action();
        });
        menu.appendChild(itemEl);
      }
    });

    menu.classList.remove('hidden');

    const rect = menu.getBoundingClientRect();
    const winWidth = window.innerWidth;
    const winHeight = window.innerHeight;

    let posX = x;
    let posY = y;
    if (posX + rect.width > winWidth - 10) posX = winWidth - rect.width - 10;
    if (posY + rect.height > winHeight - 10) posY = winHeight - rect.height - 10;

    menu.style.left = `${Math.max(10, posX)}px`;
    menu.style.top = `${Math.max(10, posY)}px`;
  }

  function hideContextMenu() {
    if (DOM.contextMenu) {
      DOM.contextMenu.classList.add('hidden');
    }
  }

  function openFileContextMenu(e, item, type) {
    const isCanvas = type === 'canvas';
    const title = isCanvas ? item.name : item.title;

    const items = [];

    if (isCanvas) {
      items.push({
        icon: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
        label: 'Novo Script neste Fluxo',
        action: () => addCardToCanvas(item.id)
      });
      items.push({ divider: true });
    }

    items.push({
      icon: '<svg viewBox="0 0 24 24"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>',
      label: 'Mover para projeto...',
      action: () => openMoveFileModal(item, type)
    });

    if (item.folderId) {
      items.push({
        icon: '<svg viewBox="0 0 24 24"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
        label: 'Mover para a Raiz',
        action: () => moveItemToFolder(item.id, type, null)
      });
    }

    items.push({ divider: true });

    items.push({
      icon: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
      label: 'Renomear',
      action: async () => {
        const newName = await showPromptDialog({
          title: isCanvas ? 'Renomear Fluxo' : 'Renomear Script',
          message: 'Informe o novo nome:',
          defaultValue: title,
          confirmText: 'Renomear',
          icon: 'edit'
        });
        if (newName && newName.trim() && newName.trim() !== title) {
          if (isCanvas) {
            item.name = newName.trim();
          } else {
            item.title = newName.trim();
            item.updatedAt = Date.now();
            if (state.activeNoteId === item.id) {
              DOM.currentNoteTitle.textContent = item.title;
              DOM.noteTitleInput.value = item.title;
              updateBreadcrumbs(item);
            }
          }
          saveVault();
          renderTabs();
          renderFileTree();
        }
      }
    });

    if (isCanvas && item.id === DOCS_CANVAS_ID) {
      items.push({
        icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
        label: 'Guia de Uso (Canvas Fixo)',
        action: () => openCanvas(DOCS_CANVAS_ID)
      });
    } else {
      items.push({
        icon: '<svg viewBox="0 0 24 24"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>',
        label: 'Excluir',
        danger: true,
        action: async () => {
          const itemType = isCanvas ? 'o canvas' : (item.isTable || title.includes('.') ? 'a tabela' : 'a nota');
          const ok = await showConfirmDialog({
            title: isCanvas ? 'Excluir Canvas' : (item.isTable || title.includes('.') ? 'Excluir Tabela' : 'Excluir Nota'),
            message: `Tem certeza que deseja excluir ${itemType} "${title}"?`,
            confirmText: 'Excluir',
            cancelText: 'Cancelar',
            danger: true,
            icon: 'trash'
          });
          if (ok) {
            if (isCanvas) {
              state.canvases = state.canvases.filter(c => c.id !== item.id);
              state.openTabs = state.openTabs.filter(id => id !== item.id);
              if (state.activeCanvasId === item.id) {
                const nextC = state.canvases.find(c => c.id !== item.id && c.id !== DOCS_CANVAS_ID);
                if (nextC) openCanvas(nextC.id);
                else {
                  ensureDocumentationCanvasExists();
                  openCanvas(DOCS_CANVAS_ID);
                }
              }
            } else {
              state.notes = state.notes.filter(n => n.id !== item.id);
              state.openTabs = state.openTabs.filter(id => id !== item.id);
              if (state.activeNoteId === item.id) {
                if (state.notes.length > 0) openNote(state.notes[0].id);
                else {
                  ensureDocumentationCanvasExists();
                  openCanvas(DOCS_CANVAS_ID);
                }
              }
            }
            saveVault();
            renderTabs();
            renderFileTree();
          }
        }
      });
    }

    showContextMenu(e.clientX, e.clientY, items);
  }

  function openFolderContextMenu(e, folder) {
    const items = [
      {
        icon: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
        label: 'Novo Script neste projeto',
        action: () => createNewNote(folder.id)
      },
      {
        icon: '<svg viewBox="0 0 24 24"><rect width="8" height="8" x="3" y="3" rx="2"/><rect width="8" height="8" x="13" y="3" rx="2"/><rect width="8" height="8" x="3" y="13" rx="2"/><rect width="8" height="8" x="13" y="13" rx="2"/></svg>',
        label: 'Novo Fluxo neste projeto',
        action: () => createNewCanvas(null, folder.id)
      },
      { divider: true },
      {
        icon: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
        label: 'Renomear Projeto',
        action: async () => {
          const newName = await showPromptDialog({
            title: 'Renomear Projeto',
            message: 'Informe o novo nome do projeto:',
            defaultValue: folder.name,
            confirmText: 'Renomear',
            icon: 'edit'
          });
          if (newName && newName.trim() && newName.trim() !== folder.name) {
            folder.name = newName.trim();
            saveVault();
            renderFileTree();
            const activeNote = getActiveNote();
            if (activeNote && activeNote.folderId === folder.id) {
              updateBreadcrumbs(activeNote);
            }
          }
        }
      },
      {
        icon: '<svg viewBox="0 0 24 24"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
        label: 'Excluir Projeto',
        danger: true,
        action: async () => {
          const ok = await showConfirmDialog({
            title: 'Excluir Pasta',
            message: `Tem certeza que deseja excluir a pasta "${folder.name}"? Os arquivos dentro dela serão movidos para a raiz.`,
            confirmText: 'Excluir Pasta',
            cancelText: 'Cancelar',
            danger: true,
            icon: 'trash'
          });
          if (ok) {
            state.notes.forEach(n => { if (n.folderId === folder.id) n.folderId = null; });
            if (state.canvases) state.canvases.forEach(c => { if (c.folderId === folder.id) c.folderId = null; });
            state.folders = state.folders.filter(f => f.id !== folder.id);
            saveVault();
            renderFileTree();
            const activeNote = getActiveNote();
            if (activeNote) updateBreadcrumbs(activeNote);
          }
        }
      }
    ];

    showContextMenu(e.clientX, e.clientY, items);
  }

  // Move File Modal
  function openMoveFileModal(item, type) {
    movingItem = { item, type };
    const title = type === 'canvas' ? item.name : item.title;
    DOM.moveFileInput.value = '';
    DOM.moveFileInput.placeholder = `Mover "${title}" para...`;
    DOM.moveFileModal.classList.remove('hidden');
    DOM.moveFileInput.focus();
    renderMoveDestinations('');
  }

  function closeMoveFileModal() {
    DOM.moveFileModal.classList.add('hidden');
    movingItem = null;
  }

  function renderMoveDestinations(query = '') {
    const filter = query.toLowerCase().trim();
    DOM.moveFileResults.innerHTML = '';
    if (!movingItem) return;

    const { item, type } = movingItem;
    const currentFolderId = item.folderId || null;

    // 1. Root Vault Option
    if (!filter || 'raiz do cofre raiz meu cofre sem pasta'.includes(filter)) {
      const isCurrent = currentFolderId === null;
      const rootEl = document.createElement('div');
      rootEl.className = `move-dest-item ${isCurrent ? 'current' : ''}`;
      rootEl.innerHTML = `
        <div class="move-dest-left">
          <svg viewBox="0 0 24 24"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span>Raiz do Cofre (Sem pasta)</span>
        </div>
        ${isCurrent ? '<span class="move-dest-badge">Atual</span>' : ''}
      `;
      rootEl.addEventListener('click', () => {
        moveItemToFolder(item.id, type, null);
        closeMoveFileModal();
      });
      DOM.moveFileResults.appendChild(rootEl);
    }

    // 2. Existing Folders
    const matchingFolders = state.folders.filter(f => !filter || f.name.toLowerCase().includes(filter));
    matchingFolders.forEach(folder => {
      const isCurrent = currentFolderId === folder.id;
      const folderEl = document.createElement('div');
      folderEl.className = `move-dest-item ${isCurrent ? 'current' : ''}`;
      folderEl.innerHTML = `
        <div class="move-dest-left">
          <svg viewBox="0 0 24 24"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>
          <span>${escapeHtml(folder.name)}</span>
        </div>
        ${isCurrent ? '<span class="move-dest-badge">Atual</span>' : ''}
      `;
      folderEl.addEventListener('click', () => {
        moveItemToFolder(item.id, type, folder.id);
        closeMoveFileModal();
      });
      DOM.moveFileResults.appendChild(folderEl);
    });

    // 3. Option to create a new folder and move there
    const createNewEl = document.createElement('div');
    createNewEl.className = 'move-dest-item';
    createNewEl.innerHTML = `
      <div class="move-dest-left" style="color: var(--accent);">
        <svg viewBox="0 0 24 24"><line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/></svg>
        <span><strong>Criar Novo Projeto...</strong> ${filter ? `("${escapeHtml(filter)}")` : ''}</span>
      </div>
    `;
    createNewEl.addEventListener('click', async () => {
      const newFolderName = filter || await showPromptDialog({
        title: 'Novo Projeto',
        message: 'Informe o nome do novo projeto:',
        placeholder: 'Ex: vendas_comercial',
        confirmText: 'Criar Projeto',
        icon: 'folder'
      });
      if (newFolderName && newFolderName.trim()) {
        const newFolder = {
          id: generateId('folder'),
          name: newFolderName.trim(),
          parentId: null
        };
        state.folders.push(newFolder);
        moveItemToFolder(item.id, type, newFolder.id);
        closeMoveFileModal();
      }
    });
    DOM.moveFileResults.appendChild(createNewEl);
  }

  // ==========================================================================
  // RIGHT SIDEBAR: dbt, LAKE TABLE MANAGEMENT, CHANGELOG & VERSION AUDITING
  // ==========================================================================
  const CHANGELOG_KEY = 'flowlake_table_changelog';
  const VERSIONS_KEY = 'flowlake_table_versions';

  function getTableChangelog() {
    try {
      const raw = localStorage.getItem(CHANGELOG_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}

    // Initial seed from active Lakehouse tables
    const initial = [];
    if (lakeData && Array.isArray(lakeData.folders)) {
      lakeData.folders.forEach((folder, fIdx) => {
        (folder.tables || []).forEach((table, tIdx) => {
          initial.push({
            id: 'chg_' + (Date.now() - (fIdx * 3600000 + tIdx * 600000)),
            timestamp: Date.now() - (fIdx * 3600000 + tIdx * 600000),
            type: table.isS3 || folder.isS3 ? 'savelake' : 'upload',
            actionLabel: table.isS3 || folder.isS3 ? 'Sincronizado S3' : 'Tabela Lakehouse',
            tableName: table.name,
            folder: folder.name,
            details: `${(table.columns || []).length} colunas • ${table.sizeFormatted || 'Parquet'} • ${folder.name}`,
            rowCount: table.rowCount || 0
          });
        });
      });
    }

    if (initial.length === 0) {
      initial.push(
        {
          id: 'chg_1',
          timestamp: Date.now() - 3600000 * 2,
          type: 'upload',
          actionLabel: 'Upload de Arquivo',
          tableName: 'venda.parquet',
          folder: 'dvd_flow',
          details: 'Tabela de vendas carregada no Lakehouse (14 colunas • 15.4 KB)',
          rowCount: 1000
        },
        {
          id: 'chg_2',
          timestamp: Date.now() - 3600000,
          type: 'upload',
          actionLabel: 'Upload de Arquivo',
          tableName: 'estoque.parquet',
          folder: 'dvd_flow',
          details: 'Tabela de estoque carregada (8 colunas)',
          rowCount: 540
        },
        {
          id: 'chg_3',
          timestamp: Date.now() - 1800000,
          type: 'savelake',
          actionLabel: 'Salvar no Lake',
          tableName: 'teste1_iia',
          folder: 'teste_envio',
          details: 'Resultado de consulta salvo com sucesso no Lakehouse S3',
          rowCount: 120
        }
      );
    }

    saveTableChangelog(initial);
    return initial;
  }

  function saveTableChangelog(list) {
    try {
      localStorage.setItem(CHANGELOG_KEY, JSON.stringify(list.slice(0, 100)));
    } catch (e) {}
  }

  function logTableChange(change) {
    const list = getTableChangelog();
    const item = {
      id: 'chg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      timestamp: Date.now(),
      type: change.type || 'upload',
      actionLabel: change.actionLabel || 'Alteração',
      tableName: change.tableName || 'tabela',
      folder: change.folder || 'lake',
      details: change.details || '',
      rowCount: change.rowCount || null
    };
    list.unshift(item);
    saveTableChangelog(list);
    renderTableChangelog();
  }

  function renderTableChangelog(filterText = '') {
    if (!DOM.dbtChangesList) return;
    const list = getTableChangelog();
    const q = (filterText || (DOM.inputSearchChanges ? DOM.inputSearchChanges.value : '')).toLowerCase().trim();

    const filtered = list.filter(item => {
      if (!q) return true;
      return item.tableName.toLowerCase().includes(q) ||
        (item.folder && item.folder.toLowerCase().includes(q)) ||
        (item.actionLabel && item.actionLabel.toLowerCase().includes(q)) ||
        (item.details && item.details.toLowerCase().includes(q));
    });

    if (DOM.changesCount) {
      DOM.changesCount.textContent = filtered.length;
    }

    if (filtered.length === 0) {
      DOM.dbtChangesList.innerHTML = `
        <div class="empty-hint" style="text-align:center; padding:20px 8px;">
          <svg class="icon icon-sm" viewBox="0 0 24 24" style="stroke:#6b7280; margin:0 auto 6px; display:block;"><polyline points="12 8 12 12 14 14"/><path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5"/></svg>
          ${q ? 'Nenhuma alteração encontrada para a busca.' : 'Nenhuma alteração registrada ainda.'}
        </div>
      `;
      return;
    }

    DOM.dbtChangesList.innerHTML = filtered.map(item => {
      const timeStr = formatRelativeTime(item.timestamp);
      return `
        <div class="dbt-change-card ${item.type}">
          <div class="dbt-change-header">
            <span class="dbt-badge ${item.type}">${escapeHtml(item.actionLabel)}</span>
            <span class="dbt-time">${escapeHtml(timeStr)}</span>
          </div>
          <div class="dbt-change-title">
            <svg class="icon icon-sm" viewBox="0 0 24 24" style="width:13px; height:13px; stroke:#38bdf8;"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
            <span>${escapeHtml(item.tableName)}</span>
          </div>
          <div class="dbt-change-details">${escapeHtml(item.details)}</div>
          <div class="dbt-change-actions">
            <button class="dbt-btn-action btn-change-preview" data-table="${escapeHtml(item.tableName)}" title="Consultar no DuckDB">
              <svg class="icon icon-sm" viewBox="0 0 24 24" style="width:11px; height:11px;"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              <span>Ver Dados</span>
            </button>
            <button class="dbt-btn-action btn-change-copy-sql" data-table="${escapeHtml(item.tableName)}" title="Copiar SQL">
              <span>Copiar SQL</span>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Attach actions
    DOM.dbtChangesList.querySelectorAll('.btn-change-preview').forEach(btn => {
      btn.addEventListener('click', () => {
        const tName = btn.dataset.table;
        if (tName) {
          runDuckDBQueryAndShowDrawer(`select * from ${tName};`, `Tabela: ${tName}`);
        }
      });
    });

    DOM.dbtChangesList.querySelectorAll('.btn-change-copy-sql').forEach(btn => {
      btn.addEventListener('click', () => {
        const tName = btn.dataset.table;
        if (tName) {
          navigator.clipboard.writeText(`select * from ${tName}`).then(() => {
            showToast(`SQL 'select * from ${tName}' copiado!`);
          });
        }
      });
    });
  }

  function formatRelativeTime(ts) {
    if (!ts) return '';
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Agora mesmo';
    if (mins < 60) return `há ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `há ${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `há ${days}d`;
    return new Date(ts).toLocaleDateString('pt-BR');
  }

  // Table Versions & Snapshots
  function getTableVersionRegistry() {
    try {
      const raw = localStorage.getItem(VERSIONS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {};
  }

  function saveTableVersionRegistry(reg) {
    try {
      localStorage.setItem(VERSIONS_KEY, JSON.stringify(reg));
    } catch (e) {}
  }

  function syncTableSnapshots() {
    if (!lakeData || !Array.isArray(lakeData.folders)) return;
    const reg = getTableVersionRegistry();
    let hasUpdates = false;

    lakeData.folders.forEach(folder => {
      (folder.tables || []).forEach(table => {
        const key = `${folder.name}/${table.name}`.toLowerCase();
        const existingList = reg[key] || [];

        const colsList = (table.columns || []).map(c =>
          typeof c === 'string' ? { name: c, type: 'VARCHAR' } : { name: c.name, type: c.type || 'VARCHAR' }
        );

        if (existingList.length === 0) {
          // Initial version
          existingList.push({
            version: 1,
            timestamp: Date.now() - 3600000,
            tableName: table.name,
            folder: folder.name,
            columns: colsList,
            rowCount: table.rowCount || 0,
            size: table.sizeFormatted || 'Parquet'
          });
          reg[key] = existingList;
          hasUpdates = true;
        } else {
          // Check if current differs from latest snapshot
          const latest = existingList[0];
          const colsMatch = latest.columns.length === colsList.length &&
            latest.columns.every((c, i) => c.name === colsList[i]?.name && c.type === colsList[i]?.type);
          const rowsMatch = latest.rowCount === (table.rowCount || 0);

          if (!colsMatch || !rowsMatch) {
            existingList.unshift({
              version: latest.version + 1,
              timestamp: Date.now(),
              tableName: table.name,
              folder: folder.name,
              columns: colsList,
              rowCount: table.rowCount || 0,
              size: table.sizeFormatted || 'Parquet'
            });
            reg[key] = existingList;
            hasUpdates = true;

            // Log schema change event
            logTableChange({
              type: 'schema',
              actionLabel: 'Alteração de Schema',
              tableName: table.name,
              folder: folder.name,
              details: `Nova versão v${latest.version + 1} registrada (${colsList.length} cols, ${table.rowCount || 0} linhas)`,
              rowCount: table.rowCount
            });
          }
        }
      });
    });

    if (hasUpdates) {
      saveTableVersionRegistry(reg);
    }
  }

  function populateAuditTableSelect() {
    if (!DOM.selectAuditTable && !DOM.selectDbtModel) return;

    const options = ['<option value="">Selecione uma tabela...</option>'];
    if (lakeData && Array.isArray(lakeData.folders)) {
      lakeData.folders.forEach(folder => {
        (folder.tables || []).forEach(table => {
          const val = `${folder.name}/${table.name}`;
          const isS3 = table.isS3 || folder.isS3;
          options.push(`<option value="${escapeHtml(val)}">${escapeHtml(folder.name)} / ${escapeHtml(table.name)} ${isS3 ? '(S3)' : ''}</option>`);
        });
      });
    }

    const html = options.join('');
    if (DOM.selectAuditTable) {
      const cur = DOM.selectAuditTable.value;
      DOM.selectAuditTable.innerHTML = html;
      if (cur) DOM.selectAuditTable.value = cur;
    }
    if (DOM.selectDbtModel) {
      const cur = DOM.selectDbtModel.value;
      DOM.selectDbtModel.innerHTML = html;
      if (cur) DOM.selectDbtModel.value = cur;
    }
  }

  function renderTableAudit(key) {
    if (!key) {
      if (DOM.dbtVersionOverview) DOM.dbtVersionOverview.classList.add('hidden');
      if (DOM.dbtDiffSection) DOM.dbtDiffSection.classList.add('hidden');
      if (DOM.dbtVersionsList) DOM.dbtVersionsList.innerHTML = '<div class="empty-hint">Selecione uma tabela acima para ver suas versões e verificar alterações.</div>';
      return;
    }

    const reg = getTableVersionRegistry();
    const versions = reg[key.toLowerCase()] || [];

    let currentTable = null;
    let currentFolder = null;
    (lakeData.folders || []).forEach(f => {
      (f.tables || []).forEach(t => {
        if (`${f.name}/${t.name}`.toLowerCase() === key.toLowerCase() || t.name.toLowerCase() === key.toLowerCase()) {
          currentTable = t;
          currentFolder = f;
        }
      });
    });

    const rawName = currentTable ? currentTable.name : (versions[0]?.tableName || key.split('/').pop());
    const folderName = currentFolder ? currentFolder.name : (versions[0]?.folder || 'lake');
    const cols = currentTable ? (currentTable.columns || []) : (versions[0]?.columns || []);
    const rowCount = currentTable ? (currentTable.rowCount || 0) : (versions[0]?.rowCount || 0);

    // 1. Overview Card
    if (DOM.dbtVersionOverview) {
      DOM.dbtVersionOverview.classList.remove('hidden');
      DOM.dbtVersionOverview.innerHTML = `
        <div class="dbt-overview-header">
          <span class="dbt-overview-title">
            <svg class="icon icon-sm" viewBox="0 0 24 24" style="stroke:#38bdf8;"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
            ${escapeHtml(rawName)}
          </span>
          <span class="badge" style="background:rgba(56,189,248,0.15); color:#38bdf8;">v${versions.length || 1}</span>
        </div>
        <div class="dbt-overview-chips">
          <span class="dbt-chip">📁 ${escapeHtml(folderName)}</span>
          <span class="dbt-chip">📊 ${cols.length} colunas</span>
          <span class="dbt-chip">🔢 ${rowCount} linhas</span>
          <span class="dbt-chip">⚡ DuckDB</span>
        </div>
        <button class="dbt-btn-action btn-preview-audit-table" style="width:100%; justify-content:center;">
          <svg class="icon icon-sm" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          <span>Consultar Tabela no DuckDB</span>
        </button>
      `;

      const btnPrev = DOM.dbtVersionOverview.querySelector('.btn-preview-audit-table');
      if (btnPrev) {
        btnPrev.addEventListener('click', () => {
          runDuckDBQueryAndShowDrawer(`select * from ${rawName};`, `Tabela: ${rawName}`);
        });
      }
    }

    // 2. Schema Diff / Auditoria de Alterações
    if (DOM.dbtDiffSection && DOM.dbtDiffContent && DOM.dbtDiffStatusBadge) {
      DOM.dbtDiffSection.classList.remove('hidden');

      if (versions.length > 1) {
        const currentV = versions[0];
        const prevV = versions[1];

        const prevColMap = new Map((prevV.columns || []).map(c => [c.name.toLowerCase(), c.type]));
        const currColMap = new Map((currentV.columns || []).map(c => [c.name.toLowerCase(), c.type]));

        const addedCols = (currentV.columns || []).filter(c => !prevColMap.has(c.name.toLowerCase()));
        const removedCols = (prevV.columns || []).filter(c => !currColMap.has(c.name.toLowerCase()));
        const modifiedCols = (currentV.columns || []).filter(c => {
          const prevType = prevColMap.get(c.name.toLowerCase());
          return prevType && prevType !== c.type;
        });
        const rowDiff = (currentV.rowCount || 0) - (prevV.rowCount || 0);

        const hasChanges = addedCols.length > 0 || removedCols.length > 0 || modifiedCols.length > 0 || rowDiff !== 0;

        if (hasChanges) {
          DOM.dbtDiffStatusBadge.className = 'badge';
          DOM.dbtDiffStatusBadge.style.background = 'rgba(245, 158, 11, 0.2)';
          DOM.dbtDiffStatusBadge.style.color = '#fbbf24';
          DOM.dbtDiffStatusBadge.textContent = 'Alterações Detectadas';

          let diffHtml = '';
          if (addedCols.length > 0) {
            diffHtml += addedCols.map(c => `<div class="diff-item added"><span>+ Coluna Adicionada:</span> <strong>${escapeHtml(c.name)}</strong> (${c.type})</div>`).join('');
          }
          if (removedCols.length > 0) {
            diffHtml += removedCols.map(c => `<div class="diff-item removed"><span>- Coluna Removida:</span> <strong>${escapeHtml(c.name)}</strong></div>`).join('');
          }
          if (modifiedCols.length > 0) {
            diffHtml += modifiedCols.map(c => `<div class="diff-item modified"><span>~ Tipo Alterado:</span> <strong>${escapeHtml(c.name)}</strong> (${prevColMap.get(c.name.toLowerCase())} ➔ ${c.type})</div>`).join('');
          }
          if (rowDiff !== 0) {
            diffHtml += `<div class="diff-item modified"><span>📈 Variação de Linhas:</span> ${rowDiff > 0 ? '+' : ''}${rowDiff} linhas (anterior: ${prevV.rowCount}, atual: ${currentV.rowCount})</div>`;
          }
          DOM.dbtDiffContent.innerHTML = diffHtml;
        } else {
          DOM.dbtDiffStatusBadge.className = 'badge success';
          DOM.dbtDiffStatusBadge.textContent = 'Schema Íntegro';
          DOM.dbtDiffContent.innerHTML = `<div class="diff-item stable"><span>✓</span> Tabela estável. Nenhuma divergência de colunas ou tipos entre as versões v${versions.length} e v${versions.length - 1}.</div>`;
        }
      } else {
        DOM.dbtDiffStatusBadge.className = 'badge success';
        DOM.dbtDiffStatusBadge.textContent = 'Versão Inicial (v1)';
        DOM.dbtDiffContent.innerHTML = `<div class="diff-item stable"><span>✓</span> Versão inicial registrada. Nenhuma alteração pendente. Novas modificações de schema serão comparadas aqui.</div>`;
      }
    }

    // 3. Versions Timeline
    if (DOM.dbtVersionsList) {
      if (versions.length === 0) {
        DOM.dbtVersionsList.innerHTML = `
          <div class="dbt-version-item current">
            <div>
              <div class="dbt-ver-tag">Versão 1 (Atual)</div>
              <div class="dbt-ver-meta">Ingestão inicial • ${cols.length} colunas • ${rowCount} linhas</div>
            </div>
            <span class="badge" style="background:rgba(56,189,248,0.2); color:#38bdf8;">Ativa</span>
          </div>
        `;
      } else {
        DOM.dbtVersionsList.innerHTML = versions.map((v, idx) => `
          <div class="dbt-version-item ${idx === 0 ? 'current' : ''}">
            <div>
              <div class="dbt-ver-tag">Versão ${v.version} ${idx === 0 ? '<span style="color:#38bdf8; font-weight:normal;">(Atual)</span>' : ''}</div>
              <div class="dbt-ver-meta">${new Date(v.timestamp).toLocaleString('pt-BR')} • ${v.columns?.length || 0} cols • ${v.rowCount || 0} linhas</div>
            </div>
            <button class="dbt-btn-action btn-ver-preview" data-ver="${v.version}" title="Inspecionar">
              <span>Inspecionar</span>
            </button>
          </div>
        `).join('');

        DOM.dbtVersionsList.querySelectorAll('.btn-ver-preview').forEach(btn => {
          btn.addEventListener('click', () => {
            const verNum = parseInt(btn.dataset.ver, 10);
            const foundVer = versions.find(v => v.version === verNum);
            if (foundVer) {
              showToast(`Versão ${verNum}: ${foundVer.columns.length} colunas registradas.`);
            }
          });
        });
      }
    }
  }

  function renderDbtModelSection(key) {
    if (!key) {
      if (DOM.dbtModelCard) DOM.dbtModelCard.classList.add('hidden');
      if (DOM.dbtModelEmpty) DOM.dbtModelEmpty.classList.remove('hidden');
      return;
    }

    let currentTable = null;
    let currentFolder = null;
    (lakeData.folders || []).forEach(f => {
      (f.tables || []).forEach(t => {
        if (`${f.name}/${t.name}`.toLowerCase() === key.toLowerCase() || t.name.toLowerCase() === key.toLowerCase()) {
          currentTable = t;
          currentFolder = f;
        }
      });
    });

    if (!currentTable) return;
    if (DOM.dbtModelEmpty) DOM.dbtModelEmpty.classList.add('hidden');
    if (DOM.dbtModelCard) DOM.dbtModelCard.classList.remove('hidden');

    if (DOM.dbtModelTitle) DOM.dbtModelTitle.textContent = currentTable.name;
    if (DOM.dbtModelStats) {
      DOM.dbtModelStats.innerHTML = `
        <span class="dbt-chip">📁 ${escapeHtml(currentFolder ? currentFolder.name : 'lake')}</span>
        <span class="dbt-chip">📊 ${(currentTable.columns || []).length} colunas</span>
        <span class="dbt-chip">🔢 ${currentTable.rowCount || 0} linhas</span>
      `;
    }

    if (DOM.dbtColumnsTbody) {
      DOM.dbtColumnsTbody.innerHTML = (currentTable.columns || []).map(col => {
        const colName = typeof col === 'string' ? col : col.name;
        const colType = typeof col === 'string' ? 'VARCHAR' : (col.type || 'VARCHAR');
        const isKey = colName.toLowerCase().includes('id') || colName.toLowerCase().endsWith('_pk');
        return `
          <tr>
            <td><strong>${escapeHtml(colName)}</strong></td>
            <td><span class="dbt-col-type">${escapeHtml(colType)}</span></td>
            <td><span class="badge" style="font-size:9px;">${isKey ? 'NOT NULL' : 'YES'}</span></td>
          </tr>
        `;
      }).join('');
    }

    // Generate dbt schema.yml
    const colsYaml = (currentTable.columns || []).map(col => {
      const colName = typeof col === 'string' ? col : col.name;
      const isKey = colName.toLowerCase().includes('id') || colName.toLowerCase().endsWith('_pk');
      if (isKey) {
        return `      - name: ${colName}\n        description: "Chave primária ou identificador único"\n        tests:\n          - unique\n          - not_null`;
      }
      return `      - name: ${colName}\n        description: "Coluna ${colName}"`;
    }).join('\n');

    const dbtYaml = `version: 2

models:
  - name: ${currentTable.name}
    description: "Tabela gerenciada no DuckDB Lakehouse (pasta ${currentFolder ? currentFolder.name : 'lake'})"
    columns:
${colsYaml}`;

    if (DOM.dbtYamlCode) {
      DOM.dbtYamlCode.textContent = dbtYaml;
    }
  }

  function updateRightSidebarDbt() {
    syncTableSnapshots();
    renderTableChangelog();
    renderSavedJobsList();
    populateAuditTableSelect();

    if (DOM.selectAuditTable && DOM.selectAuditTable.value) {
      renderTableAudit(DOM.selectAuditTable.value);
    }
    if (DOM.selectDbtModel && DOM.selectDbtModel.value) {
      renderDbtModelSection(DOM.selectDbtModel.value);
    }
  }

  function updateBacklinks() {
    updateRightSidebarDbt();
  }

  function updateStatusBar() {
    const note = getActiveNote();
    if (!note) return;

    const text = note.content || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const links = extractWikilinks(text).length;

    DOM.statusWordCount.textContent = `${words} palavras`;
    DOM.statusCharCount.textContent = `${chars} caracteres`;
    DOM.statusLinkCount.textContent = `${links} links`;

    const modeLabels = {
      split: 'Modo: Dividido (Lado a Lado)',
      edit: 'Modo: Edição Direta',
      reading: 'Modo: Leitura'
    };
    DOM.statusModeLabel.textContent = modeLabels[state.viewMode] || 'Modo: Dividido';
  }

  function setViewMode(mode) {
    state.viewMode = mode;
    DOM.paneContainer.classList.remove('mode-split', 'mode-edit', 'mode-reading');
    DOM.paneContainer.classList.add(`mode-${mode}`);
    updateStatusBar();
    saveVault();
  }

  function cycleViewMode() {
    if (state.viewMode === 'split') setViewMode('edit');
    else if (state.viewMode === 'edit') setViewMode('reading');
    else setViewMode('split');
  }

  // ==========================================================================
  // 2D CANVAS FORCE-DIRECTED GRAPH VIEW (Obsidian Algorithm - Lightweight)
  // ==========================================================================
  let graphNodes = [];
  let graphEdges = [];
  let graphAnimationId = null;
  let graphTransform = { x: 0, y: 0, k: 1 };
  let isDraggingNode = null;
  let isPanning = false;
  let panStart = { x: 0, y: 0 };
  let mouseDownPos = { x: 0, y: 0 };
  let hoveredNode = null;
  let graphSimTicks = 0;

  function stopGraphSimulation() {
    if (graphAnimationId) {
      cancelAnimationFrame(graphAnimationId);
      graphAnimationId = null;
    }
  }

  function initGraphData() {
    const nodeMap = new Map();

    state.notes.forEach((note, index) => {
      const angle = (index / (state.notes.length || 1)) * Math.PI * 2;
      const radius = 180 + Math.random() * 40;
      nodeMap.set(note.title.toLowerCase(), {
        id: note.id,
        title: note.title,
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        vx: 0,
        vy: 0,
        radius: 6,
        linkCount: 0,
        isCurrent: note.id === state.activeNoteId
      });
    });

    const edges = [];
    state.notes.forEach(note => {
      const sourceNode = nodeMap.get(note.title.toLowerCase());
      if (!sourceNode) return;

      const links = extractWikilinks(note.content || '');
      links.forEach(targetTitle => {
        const targetNode = nodeMap.get(targetTitle.toLowerCase());
        if (targetNode && sourceNode.id !== targetNode.id) {
          edges.push({ source: sourceNode, target: targetNode });
          sourceNode.linkCount++;
          targetNode.linkCount++;
        }
      });
    });

    nodeMap.forEach(node => {
      node.radius = 5 + Math.min(node.linkCount * 2.5, 14);
    });

    graphNodes = Array.from(nodeMap.values());
    graphEdges = edges;
    if (DOM.graphNodeCount) {
      DOM.graphNodeCount.textContent = `${graphNodes.length} notas (${graphEdges.length} conexões)`;
    }
  }

  function startGraphSimulation() {
    stopGraphSimulation();
    const canvas = DOM.graphCanvas;
    if (!canvas || !DOM.graphCanvasContainer) return;
    const ctx = canvas.getContext('2d');
    graphSimTicks = 0;

    function resizeCanvas() {
      if (!DOM.graphCanvasContainer) return;
      const rect = DOM.graphCanvasContainer.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      if (graphTransform.x === 0 && graphTransform.y === 0) {
        graphTransform.x = rect.width / 2;
        graphTransform.y = rect.height / 2;
      }
    }
    resizeCanvas();

    function tickPhysics() {
      const kRepulsion = 1200;
      const springLength = 80;
      const springK = 0.05;
      const centerGravity = 0.015;
      const friction = 0.88;

      for (let i = 0; i < graphNodes.length; i++) {
        for (let j = i + 1; j < graphNodes.length; j++) {
          const n1 = graphNodes[i];
          const n2 = graphNodes[j];
          let dx = n2.x - n1.x;
          let dy = n2.y - n1.y;
          let dist = Math.sqrt(dx * dx + dy * dy) || 1;
          let force = kRepulsion / (dist * dist);
          let fx = (dx / dist) * force;
          let fy = (dy / dist) * force;

          if (isDraggingNode !== n1) { n1.vx -= fx; n1.vy -= fy; }
          if (isDraggingNode !== n2) { n2.vx += fx; n2.vy += fy; }
        }
      }

      for (const edge of graphEdges) {
        const s = edge.source;
        const t = edge.target;
        let dx = t.x - s.x;
        let dy = t.y - s.y;
        let dist = Math.sqrt(dx * dx + dy * dy) || 1;
        let force = (dist - springLength) * springK;
        let fx = (dx / dist) * force;
        let fy = (dy / dist) * force;

        if (isDraggingNode !== s) { s.vx += fx; s.vy += fy; }
        if (isDraggingNode !== t) { t.vx += fx; t.vy += fy; }
      }

      for (const node of graphNodes) {
        if (node === isDraggingNode) continue;
        node.vx += -node.x * centerGravity;
        node.vy += -node.y * centerGravity;
        node.vx *= friction;
        node.vy *= friction;
        node.x += node.vx;
        node.y += node.vy;
      }
    }

    function draw() {
      if (!DOM.graphWorkspace || DOM.graphWorkspace.classList.contains('hidden')) {
        stopGraphSimulation();
        return;
      }

      const rect = DOM.graphCanvasContainer.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      ctx.save();
      ctx.translate(graphTransform.x, graphTransform.y);
      ctx.scale(graphTransform.k, graphTransform.k);

      const searchQuery = (DOM.graphSearch ? DOM.graphSearch.value : '').toLowerCase().trim();

      for (const edge of graphEdges) {
        const isHovered = hoveredNode && (edge.source === hoveredNode || edge.target === hoveredNode);
        ctx.beginPath();
        ctx.moveTo(edge.source.x, edge.source.y);
        ctx.lineTo(edge.target.x, edge.target.y);
        if (isHovered) {
          ctx.strokeStyle = '#a78bfa';
          ctx.lineWidth = 1.8;
        } else {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      }

      for (const node of graphNodes) {
        const isCurrent = node.id === state.activeNoteId;
        const isHovered = node === hoveredNode;
        const isNeighbor = hoveredNode && graphEdges.some(e =>
          (e.source === hoveredNode && e.target === node) ||
          (e.target === hoveredNode && e.source === node)
        );
        const matchesSearch = searchQuery && node.title.toLowerCase().includes(searchQuery);

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);

        if (matchesSearch) {
          ctx.fillStyle = '#f59e0b';
        } else if (isCurrent) {
          ctx.fillStyle = '#8b5cf6';
        } else if (isHovered || isNeighbor) {
          ctx.fillStyle = '#a78bfa';
        } else {
          ctx.fillStyle = '#60a5fa';
        }
        ctx.fill();

        if (isCurrent || isHovered) {
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        }

        ctx.font = `${Math.max(10, 11 / graphTransform.k)}px var(--font-interface)`;
        ctx.fillStyle = (isCurrent || isHovered || isNeighbor || matchesSearch) ? '#ffffff' : '#949ba4';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(node.title, node.x, node.y + node.radius + 4);
      }

      ctx.restore();

      graphSimTicks++;
      // Stop continuous physics loop after 80 frames to keep CPU at 0%
      if (graphSimTicks < 80 || isDraggingNode || isPanning) {
        tickPhysics();
        graphAnimationId = requestAnimationFrame(draw);
      } else {
        graphAnimationId = null;
      }
    }

    draw();
  }

  function renderGraph() {
    initGraphData();
    startGraphSimulation();
  }

  function openGraphTab() {
    DOM.editorWorkspace.classList.add('hidden');
    DOM.canvasWorkspace.classList.add('hidden');
    DOM.graphWorkspace.classList.remove('hidden');
    renderGraph();
  }

  function closeGraphTab() {
    stopGraphSimulation();
    DOM.graphWorkspace.classList.add('hidden');
    if (state.activeTabId && state.canvases && state.canvases.some(c => c.id === state.activeTabId)) {
      DOM.canvasWorkspace.classList.remove('hidden');
    } else {
      DOM.editorWorkspace.classList.remove('hidden');
    }
  }

  function setupGraphInteractions() {
    const container = DOM.graphCanvasContainer;
    const canvas = DOM.graphCanvas;
    if (!canvas || !container) return;

    function getMousePos(e) {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const graphX = (mouseX - graphTransform.x) / graphTransform.k;
      const graphY = (mouseY - graphTransform.y) / graphTransform.k;
      return { screenX: mouseX, screenY: mouseY, graphX, graphY };
    }

    function findNodeAt(x, y) {
      for (const node of graphNodes) {
        const dx = node.x - x;
        const dy = node.y - y;
        if (Math.sqrt(dx * dx + dy * dy) <= node.radius + 4) {
          return node;
        }
      }
      return null;
    }

    canvas.addEventListener('mousedown', (e) => {
      const pos = getMousePos(e);
      mouseDownPos = { x: e.clientX, y: e.clientY };
      const clickedNode = findNodeAt(pos.graphX, pos.graphY);

      if (clickedNode) {
        isDraggingNode = clickedNode;
      } else {
        isPanning = true;
        panStart = { x: pos.screenX - graphTransform.x, y: pos.screenY - graphTransform.y };
      }
      if (!graphAnimationId) startGraphSimulation();
    });

    window.addEventListener('mousemove', (e) => {
      if (!DOM.graphWorkspace || DOM.graphWorkspace.classList.contains('hidden')) return;

      const pos = getMousePos(e);

      if (isDraggingNode) {
        isDraggingNode.x = pos.graphX;
        isDraggingNode.y = pos.graphY;
        isDraggingNode.vx = 0;
        isDraggingNode.vy = 0;
        if (!graphAnimationId) startGraphSimulation();
      } else if (isPanning) {
        graphTransform.x = pos.screenX - panStart.x;
        graphTransform.y = pos.screenY - panStart.y;
        if (!graphAnimationId) startGraphSimulation();
      } else {
        const node = findNodeAt(pos.graphX, pos.graphY);
        hoveredNode = node;
        if (node && DOM.graphTooltip) {
          DOM.graphTooltip.classList.remove('hidden');
          DOM.graphTooltip.style.left = `${pos.screenX + 12}px`;
          DOM.graphTooltip.style.top = `${pos.screenY + 12}px`;
          DOM.graphTooltip.innerHTML = `<strong>${escapeHtml(node.title)}</strong><br><span style="color:#949ba4">${node.linkCount} links conectados</span>`;
        } else if (DOM.graphTooltip) {
          DOM.graphTooltip.classList.add('hidden');
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (isDraggingNode) {
        const clicked = isDraggingNode;
        isDraggingNode = null;
        const dist = Math.hypot(e.clientX - mouseDownPos.x, e.clientY - mouseDownPos.y);
        if (dist < 5) {
          openNote(clicked.id);
        }
      }
      isPanning = false;
    });

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const pos = getMousePos(e);
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
      const newScale = Math.max(0.2, Math.min(4.0, graphTransform.k * zoomFactor));

      graphTransform.x = pos.screenX - (pos.screenX - graphTransform.x) * (newScale / graphTransform.k);
      graphTransform.y = pos.screenY - (pos.screenY - graphTransform.y) * (newScale / graphTransform.k);
      graphTransform.k = newScale;
      if (!graphAnimationId) startGraphSimulation();
    });

    if (DOM.btnResetZoom) {
      DOM.btnResetZoom.addEventListener('click', () => {
        const rect = container.getBoundingClientRect();
        graphTransform = { x: rect.width / 2, y: rect.height / 2, k: 1 };
        startGraphSimulation();
      });
    }
  }

  // ==========================================================================
  // QUICK SWITCHER (Ctrl+O / Ctrl+K)
  // ==========================================================================
  let selectedSwitcherIndex = 0;
  let switcherFilteredItems = [];

  function openQuickSwitcher() {
    DOM.quickSwitcherModal.classList.remove('hidden');
    DOM.switcherInput.value = '';
    DOM.switcherInput.focus();
    renderQuickSwitcherResults('');
  }

  function closeQuickSwitcher() {
    DOM.quickSwitcherModal.classList.add('hidden');
  }

  function renderQuickSwitcherResults(query) {
    const q = query.toLowerCase().trim();
    DOM.switcherResults.innerHTML = '';

    const allItems = [
      ...(state.canvases || []).map(c => ({ id: c.id, title: c.name, type: 'canvas' })),
      ...state.notes.map(n => ({ id: n.id, title: n.title, type: 'note', content: n.content }))
    ];

    switcherFilteredItems = allItems.filter(item => {
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || (item.content && item.content.toLowerCase().includes(q));
    });

    selectedSwitcherIndex = 0;

    if (switcherFilteredItems.length === 0) {
      if (q) {
        DOM.switcherResults.innerHTML = `
          <div class="switcher-item selected" id="switcher-create-opt">
            <div class="switcher-item-left">
              <svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
              <span>Criar nova nota: "<strong>${escapeHtml(query)}</strong>"</span>
            </div>
            <span class="switcher-folder-label">Enter para criar</span>
          </div>
        `;
      } else {
        DOM.switcherResults.innerHTML = `<div class="empty-hint" style="padding:16px;text-align:center;">Nenhum item encontrado.</div>`;
      }
      return;
    }

    switcherFilteredItems.forEach((item, idx) => {
      const el = document.createElement('div');
      el.className = `switcher-item ${idx === selectedSwitcherIndex ? 'selected' : ''}`;
      
      const iconSvg = item.type === 'canvas'
        ? `<svg class="icon icon-sm" viewBox="0 0 24 24"><rect width="8" height="8" x="3" y="3" rx="2"/><rect width="8" height="8" x="13" y="3" rx="2"/><rect width="8" height="8" x="3" y="13" rx="2"/><rect width="8" height="8" x="13" y="13" rx="2"/></svg>`
        : `<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/></svg>`;

      el.innerHTML = `
        <div class="switcher-item-left">
          ${iconSvg}
          <span>${escapeHtml(item.title)}</span>
        </div>
        <span class="switcher-folder-label">${item.type === 'canvas' ? 'CANVAS' : 'Nota'}</span>
      `;

      el.addEventListener('click', () => {
        closeQuickSwitcher();
        if (item.type === 'canvas') openCanvas(item.id);
        else openNote(item.id);
      });

      DOM.switcherResults.appendChild(el);
    });
  }

  function setupQuickSwitcher() {
    DOM.switcherInput.addEventListener('input', (e) => {
      renderQuickSwitcherResults(e.target.value);
    });

    DOM.switcherInput.addEventListener('keydown', (e) => {
      const items = DOM.switcherResults.querySelectorAll('.switcher-item');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (items.length > 0) {
          selectedSwitcherIndex = (selectedSwitcherIndex + 1) % items.length;
          updateSwitcherSelection(items);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (items.length > 0) {
          selectedSwitcherIndex = (selectedSwitcherIndex - 1 + items.length) % items.length;
          updateSwitcherSelection(items);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const createOpt = document.getElementById('switcher-create-opt');
        if (createOpt) {
          const newTitle = DOM.switcherInput.value.trim();
          closeQuickSwitcher();
          createNewNote(null, newTitle);
        } else if (switcherFilteredItems[selectedSwitcherIndex]) {
          const item = switcherFilteredItems[selectedSwitcherIndex];
          closeQuickSwitcher();
          if (item.type === 'canvas') openCanvas(item.id);
          else openNote(item.id);
        }
      } else if (e.key === 'Escape') {
        closeQuickSwitcher();
      }
    });

    DOM.quickSwitcherModal.addEventListener('click', (e) => {
      if (e.target === DOM.quickSwitcherModal) closeQuickSwitcher();
    });
  }

  function updateSwitcherSelection(items) {
    items.forEach((item, idx) => {
      item.classList.toggle('selected', idx === selectedSwitcherIndex);
      if (idx === selectedSwitcherIndex) {
        item.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  // ==========================================================================
  // EVENT LISTENERS & WIRING
  // ==========================================================================
  function setupEventListeners() {
    DOM.noteTitleInput.addEventListener('input', (e) => {
      const note = getActiveNote();
      if (!note) return;
      note.title = e.target.value || 'Sem título';
      note.updatedAt = Date.now();
      DOM.currentNoteTitle.textContent = note.title;
      syncNoteToCanvases(note);
      renderTabs();
      renderFileTree();
      triggerAutoSave();
    });

    DOM.markdownInput.addEventListener('input', (e) => {
      const note = getActiveNote();
      if (!note) return;
      note.content = e.target.value;
      note.updatedAt = Date.now();
      DOM.previewContent.innerHTML = renderMarkdown(note.content);
      syncNoteToCanvases(note);
      updateStatusBar();
      triggerAutoSave();
    });

    DOM.previewContent.addEventListener('change', (e) => {
      if (e.target.classList.contains('task-checkbox')) {
        const lineNum = parseInt(e.target.dataset.lineNum, 10);
        const note = getActiveNote();
        if (!note || isNaN(lineNum)) return;

        const lines = note.content.split('\n');
        if (lines[lineNum]) {
          if (e.target.checked) {
            lines[lineNum] = lines[lineNum].replace(/^(\s*-\s\[)[ ](\])/, '$1x$2');
          } else {
            lines[lineNum] = lines[lineNum].replace(/^(\s*-\s\[)[xX](\])/, '$1 $2');
          }
          note.content = lines.join('\n');
          DOM.markdownInput.value = note.content;
          DOM.previewContent.innerHTML = renderMarkdown(note.content);
          triggerAutoSave();
        }
      }
    });

    DOM.previewContent.addEventListener('click', async (e) => {
      const wikilink = e.target.closest('.wikilink');
      if (wikilink) {
        const target = wikilink.dataset.target;
        const targetCanvas = state.canvases && state.canvases.find(c => c.name.toLowerCase() === target.toLowerCase());
        const targetNote = getNoteByTitle(target);
        
        if (targetCanvas) {
          openCanvas(targetCanvas.id);
        } else if (targetNote) {
          openNote(targetNote.id);
        } else {
          const ok = await showConfirmDialog({
            title: 'Criar Nova Nota',
            message: `A nota "${target}" ainda não existe. Deseja criá-la agora?`,
            confirmText: 'Criar Nota',
            cancelText: 'Cancelar',
            danger: false,
            icon: 'plus'
          });
          if (ok) {
            createNewNote(null, target);
          }
        }
      }

      const tagBadge = e.target.closest('.tag-badge');
      if (tagBadge) {
        const tag = tagBadge.dataset.tag;
        DOM.fileSearchInput.value = '#' + tag;
        filterNotesByTag(tag);
      }
    });

    DOM.fileSearchInput.addEventListener('input', (e) => {
      DOM.clearSearchBtn.classList.toggle('hidden', !e.target.value);
      renderFileTree();
    });

    DOM.clearSearchBtn.addEventListener('click', () => {
      DOM.fileSearchInput.value = '';
      DOM.clearSearchBtn.classList.add('hidden');
      renderFileTree();
    });

    DOM.toggleLeftSidebar.addEventListener('click', () => {
      DOM.sidebarLeft.classList.toggle('collapsed');
    });

    DOM.toggleRightSidebar.addEventListener('click', () => {
      DOM.sidebarRight.classList.toggle('collapsed');
    });

    DOM.viewModeToggle.addEventListener('click', cycleViewMode);
    DOM.layoutSplitToggle.addEventListener('click', () => setViewMode('split'));

    DOM.btnNewNote.addEventListener('click', () => createNewNote());
    DOM.ribbonNewNote.addEventListener('click', () => createNewNote());

    // NEW CANVAS TRIGGERS!
    DOM.btnNewCanvas.addEventListener('click', () => createNewCanvas());
    DOM.ribbonNewCanvas.addEventListener('click', () => createNewCanvas());

    DOM.btnNewFolder.addEventListener('click', createNewFolder);
    DOM.btnDeleteNote.addEventListener('click', deleteCurrentNote);

    DOM.ribbonGraphView.addEventListener('click', openGraphTab);
    DOM.btnOpenGraphTab.addEventListener('click', openGraphTab);
    DOM.btnCloseGraph.addEventListener('click', closeGraphTab);

    DOM.quickSwitcherBtn.addEventListener('click', openQuickSwitcher);
    DOM.ribbonQuickSwitcher.addEventListener('click', openQuickSwitcher);

    DOM.ribbonDailyNote.addEventListener('click', () => {
      openSchedulerModal();
    });

    // Left Sidebar Tabs (Arquivos vs Conexões Data Lake)
    if (DOM.leftTabFiles) {
      DOM.leftTabFiles.addEventListener('click', (e) => {
        e.stopPropagation();
        switchLeftTab('files');
      });
    }
    if (DOM.leftTabLake) {
      DOM.leftTabLake.addEventListener('click', (e) => {
        e.stopPropagation();
        switchLeftTab('lake');
      });
    }
    if (DOM.ribbonLake) {
      DOM.ribbonLake.addEventListener('click', () => {
        DOM.sidebarLeft.classList.remove('collapsed');
        switchLeftTab('lake');
      });
    }
    if (DOM.btnRefreshLake) {
      DOM.btnRefreshLake.addEventListener('click', () => loadLakeData(true));
    }
    if (DOM.btnNewLakeFolder) {
      DOM.btnNewLakeFolder.addEventListener('click', openNewLakeFolderModal);
    }
    if (DOM.btnUploadLakeData) {
      DOM.btnUploadLakeData.addEventListener('click', () => openUploadLakeModal());
    }
    if (DOM.btnSaveLakeView) {
      DOM.btnSaveLakeView.addEventListener('click', openSaveResultModal);
    }

    // Modal New Folder Events
    if (DOM.btnCloseNewFolderModal) DOM.btnCloseNewFolderModal.addEventListener('click', closeNewLakeFolderModal);
    if (DOM.btnCancelNewFolder) DOM.btnCancelNewFolder.addEventListener('click', closeNewLakeFolderModal);
    if (DOM.btnSubmitNewFolder) DOM.btnSubmitNewFolder.addEventListener('click', handleCreateNewLakeFolder);
    if (DOM.inputNewFolderName) {
      DOM.inputNewFolderName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleCreateNewLakeFolder();
      });
    }

    // Modal Upload Events
    if (DOM.btnCloseUploadModal) DOM.btnCloseUploadModal.addEventListener('click', closeUploadLakeModal);
    if (DOM.btnCancelUpload) DOM.btnCancelUpload.addEventListener('click', closeUploadLakeModal);
    if (DOM.btnSubmitUpload) DOM.btnSubmitUpload.addEventListener('click', handleStartUpload);
    if (DOM.lakeUploadDropzone && DOM.lakeFileInput) {
      DOM.lakeUploadDropzone.addEventListener('click', () => DOM.lakeFileInput.click());
      DOM.lakeFileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) handleFileSelected(e.target.files[0]);
      });
      DOM.lakeUploadDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        DOM.lakeUploadDropzone.classList.add('dragover');
      });
      DOM.lakeUploadDropzone.addEventListener('dragleave', () => {
        DOM.lakeUploadDropzone.classList.remove('dragover');
      });
      DOM.lakeUploadDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        DOM.lakeUploadDropzone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleFileSelected(e.dataTransfer.files[0]);
        }
      });
    }

    // Modal Save Result & Load Job Events
    if (DOM.btnCloseSaveResultModal) DOM.btnCloseSaveResultModal.addEventListener('click', closeSaveResultModal);
    if (DOM.btnCancelSaveResult) DOM.btnCancelSaveResult.addEventListener('click', closeSaveResultModal);
    if (DOM.btnSubmitSaveResult) DOM.btnSubmitSaveResult.addEventListener('click', () => handleSaveQueryResult(true));
    if (DOM.btnSaveJobOnly) DOM.btnSaveJobOnly.addEventListener('click', () => handleSaveQueryResult(false));
    if (DOM.inputSaveResultName) {
      DOM.inputSaveResultName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleSaveQueryResult(true);
      });
    }

    // Toggle merge key input when write mode radio changes
    document.querySelectorAll('input[name="job-write-mode"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        if (DOM.groupJobMergeKey) {
          if (e.target.value === 'merge') {
            DOM.groupJobMergeKey.classList.remove('hidden');
            if (DOM.inputJobMergeKey) DOM.inputJobMergeKey.focus();
          } else {
            DOM.groupJobMergeKey.classList.add('hidden');
          }
        }
      });
    });

    // Modal AI Pipeline Events
    if (DOM.btnOpenAiPipeline) DOM.btnOpenAiPipeline.addEventListener('click', openAiPipelineModal);
    if (DOM.btnFloatingRobot) DOM.btnFloatingRobot.addEventListener('click', openAiPipelineModal);
    if (DOM.btnBarAiRobot) DOM.btnBarAiRobot.addEventListener('click', openAiPipelineModal);
    if (DOM.btnCloseAiModal) DOM.btnCloseAiModal.addEventListener('click', closeAiPipelineModal);
    if (DOM.btnCancelAi) DOM.btnCancelAi.addEventListener('click', closeAiPipelineModal);
    if (DOM.btnToggleAiSettings) DOM.btnToggleAiSettings.addEventListener('click', toggleAiSettingsPanel);
    if (DOM.aiConfigProvider) DOM.aiConfigProvider.addEventListener('change', handleAiProviderChange);
    if (DOM.aiConfigKey) DOM.aiConfigKey.addEventListener('input', handleAiKeyInput);
    if (DOM.aiConfigModel) DOM.aiConfigModel.addEventListener('input', () => {
      if (DOM.aiConfigModel) DOM.aiConfigModel.dataset.auto = 'false';
    });
    if (DOM.btnToggleKeyVisibility) DOM.btnToggleKeyVisibility.addEventListener('click', toggleKeyVisibility);
    if (DOM.btnSaveAiSettings) DOM.btnSaveAiSettings.addEventListener('click', handleSaveAiSettings);
    if (DOM.aiSelectFolder) DOM.aiSelectFolder.addEventListener('change', updateAiFolderTablesPreview);
    if (DOM.btnSwitchPasteSql) DOM.btnSwitchPasteSql.addEventListener('click', handleSwitchPasteSql);
    if (DOM.btnRunAiGenerate) DOM.btnRunAiGenerate.addEventListener('click', handleRunAiGenerate);
    if (DOM.btnAiBackPrompt) DOM.btnAiBackPrompt.addEventListener('click', handleAiBackToPrompt);
    if (DOM.btnAiConfirmCards) DOM.btnAiConfirmCards.addEventListener('click', handleConfirmGenerateCards);

    // Quick chips
    document.querySelectorAll('.ai-prompt-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const text = btn.getAttribute('data-prompt');
        if (DOM.aiInputPrompt && text) {
          DOM.aiInputPrompt.value = text;
          DOM.aiInputPrompt.focus();
        }
      });
    });

    // Modal backdrop clicks
    [DOM.modalNewLakeFolder, DOM.modalUploadLakeData, DOM.modalSaveResultLake, DOM.modalAiPipeline, DOM.modalExportJob, DOM.modalJobScheduler].forEach(modalEl => {
      if (modalEl) {
        modalEl.addEventListener('click', (e) => {
          if (e.target === modalEl) modalEl.classList.add('hidden');
        });
      }
    });

    // Modal Export Job Events
    if (DOM.btnCloseExportModal) DOM.btnCloseExportModal.addEventListener('click', closeExportJobModal);
    if (DOM.btnCloseExportJob) DOM.btnCloseExportJob.addEventListener('click', closeExportJobModal);

    document.querySelectorAll('.export-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.export-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.export-tab-pane').forEach(p => p.classList.add('hidden'));
        btn.classList.add('active');
        const targetId = btn.dataset.target;
        const targetPane = document.getElementById(targetId);
        if (targetPane) targetPane.classList.remove('hidden');
      });
    });

    if (DOM.btnDownloadBat) {
      DOM.btnDownloadBat.addEventListener('click', () => {
        if (!currentExportData) return;
        downloadTextFile(`${currentExportData.safeName}.bat`, currentExportData.windowsBat, 'application/x-bat');
        showToast(`Script "${currentExportData.safeName}.bat" baixado!`);
      });
    }
    if (DOM.btnDownloadSql) {
      DOM.btnDownloadSql.addEventListener('click', () => {
        if (!currentExportData) return;
        downloadTextFile(`${currentExportData.safeName}.sql`, currentExportData.sql, 'application/sql');
        showToast(`Consulta "${currentExportData.safeName}.sql" baixada!`);
      });
    }
    if (DOM.btnDownloadSh) {
      DOM.btnDownloadSh.addEventListener('click', () => {
        if (!currentExportData) return;
        downloadTextFile(`${currentExportData.safeName}.sh`, currentExportData.linuxSh, 'application/x-sh');
        showToast(`Script "${currentExportData.safeName}.sh" baixado!`);
      });
    }
    if (DOM.btnDownloadPy) {
      DOM.btnDownloadPy.addEventListener('click', () => {
        if (!currentExportData) return;
        downloadTextFile(`lambda_${currentExportData.safeName}.py`, currentExportData.lambdaPython, 'text/x-python');
        showToast(`Arquivo "lambda_${currentExportData.safeName}.py" baixado!`);
      });
    }

    if (DOM.btnCopyWindows) {
      DOM.btnCopyWindows.addEventListener('click', () => {
        if (currentExportData && navigator.clipboard) {
          navigator.clipboard.writeText(currentExportData.windowsBat);
          showToast('Comando Windows copiado!');
        }
      });
    }
    if (DOM.btnCopyLinux) {
      DOM.btnCopyLinux.addEventListener('click', () => {
        if (currentExportData && navigator.clipboard) {
          navigator.clipboard.writeText(currentExportData.crontabExample);
          showToast('Linha do Crontab copiada!');
        }
      });
    }
    if (DOM.btnCopyLambda) {
      DOM.btnCopyLambda.addEventListener('click', () => {
        if (currentExportData && navigator.clipboard) {
          navigator.clipboard.writeText(currentExportData.lambdaPython);
          showToast('Código Python Lambda copiado!');
        }
      });
    }
    if (DOM.btnCopyStep) {
      DOM.btnCopyStep.addEventListener('click', () => {
        if (currentExportData && navigator.clipboard) {
          navigator.clipboard.writeText(currentExportData.stepFunctionsJson);
          showToast('JSON do Step Functions copiado!');
        }
      });
    }

    // Modal Job Scheduler Events
    if (DOM.btnCloseSchedulerModal) DOM.btnCloseSchedulerModal.addEventListener('click', closeSchedulerModal);
    if (DOM.btnCloseSchedulerFooter) DOM.btnCloseSchedulerFooter.addEventListener('click', closeSchedulerModal);

    if (DOM.btnOpenJobsFolder) {
      DOM.btnOpenJobsFolder.addEventListener('click', () => {
        closeSchedulerModal();
        if (DOM.sidebarRight) {
          DOM.sidebarRight.classList.remove('collapsed');
          const jobsTabBtn = DOM.sidebarRight.querySelector('.side-tab-btn[data-tab="jobs"]');
          if (jobsTabBtn) jobsTabBtn.click();
        }
        showToast('📁 Scripts e definições de jobs disponíveis em lake/jobs/scripts/');
      });
    }

    if (DOM.selectSchedulerJob) {
      DOM.selectSchedulerJob.addEventListener('change', () => {
        updateSchedulerJobPreview();
      });
    }

    if (DOM.selectSchedulerFrequency) {
      DOM.selectSchedulerFrequency.addEventListener('change', (e) => {
        const freq = e.target.value;
        const timeRow = document.getElementById('scheduler-time-row');
        const dayWrap = document.getElementById('scheduler-day-wrap');
        const cronWrap = document.getElementById('scheduler-custom-cron-wrap');

        if (freq === 'custom') {
          if (timeRow) timeRow.classList.add('hidden');
          if (cronWrap) cronWrap.classList.remove('hidden');
        } else {
          if (timeRow) timeRow.classList.remove('hidden');
          if (cronWrap) cronWrap.classList.add('hidden');

          if (freq === 'hourly') {
            if (dayWrap) dayWrap.classList.add('hidden');
            const timeLabel = document.getElementById('scheduler-time-label');
            if (timeLabel) timeLabel.textContent = 'Minuto da hora:';
          } else if (freq === 'weekly') {
            if (dayWrap) dayWrap.classList.remove('hidden');
            const timeLabel = document.getElementById('scheduler-time-label');
            if (timeLabel) timeLabel.textContent = 'Horário de Execução:';
          } else {
            if (dayWrap) dayWrap.classList.add('hidden');
            const timeLabel = document.getElementById('scheduler-time-label');
            if (timeLabel) timeLabel.textContent = 'Horário de Execução:';
          }
        }
        updateScheduleCronSummary();
      });
    }

    if (DOM.inputSchedulerTime) {
      DOM.inputSchedulerTime.addEventListener('input', updateScheduleCronSummary);
    }
    if (DOM.selectSchedulerDay) {
      DOM.selectSchedulerDay.addEventListener('change', updateScheduleCronSummary);
    }
    if (DOM.inputSchedulerCustomCron) {
      DOM.inputSchedulerCustomCron.addEventListener('input', updateScheduleCronSummary);
    }

    document.querySelectorAll('input[name="scheduler-platform"]').forEach(radio => {
      radio.addEventListener('change', updateScheduleCronSummary);
    });

    if (DOM.btnSubmitCreateSchedule) {
      DOM.btnSubmitCreateSchedule.addEventListener('click', handleCreateSchedule);
    }

    if (DOM.lakeSearchInput) {
      DOM.lakeSearchInput.addEventListener('input', (e) => {
        lakeSearchTerm = e.target.value;
        renderLakeTree();
        updateRightSidebarDbt();
      });
    }

    // Right Sidebar Tabs (dbt, Table Changelog, Saved Jobs & Version Auditing)
    if (DOM.sidebarRight) {
      DOM.sidebarRight.querySelectorAll('.side-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          DOM.sidebarRight.querySelectorAll('.side-tab-btn').forEach(b => b.classList.remove('active'));
          DOM.sidebarRight.querySelectorAll('.sidebar-tab-content').forEach(c => c.classList.remove('active'));
          btn.classList.add('active');
          const tabId = 'tab-' + btn.dataset.tab;
          const content = document.getElementById(tabId);
          if (content) content.classList.add('active');

          if (btn.dataset.tab === 'changes') {
            renderTableChangelog();
          } else if (btn.dataset.tab === 'jobs') {
            renderSavedJobsList();
          } else if (btn.dataset.tab === 'versions') {
            populateAuditTableSelect();
            if (DOM.selectAuditTable && DOM.selectAuditTable.value) {
              renderTableAudit(DOM.selectAuditTable.value);
            }
          } else if (btn.dataset.tab === 'dbt') {
            populateAuditTableSelect();
            if (DOM.selectDbtModel && DOM.selectDbtModel.value) {
              renderDbtModelSection(DOM.selectDbtModel.value);
            }
          }
        });
      });
    }

    if (DOM.inputSearchJobs) {
      DOM.inputSearchJobs.addEventListener('input', (e) => {
        renderSavedJobsList(e.target.value);
      });
    }

    if (DOM.btnQuickNewJob) {
      DOM.btnQuickNewJob.addEventListener('click', () => openSaveResultModal());
    }

    if (DOM.inputSearchChanges) {
      DOM.inputSearchChanges.addEventListener('input', (e) => {
        renderTableChangelog(e.target.value);
      });
    }

    if (DOM.btnClearChangelog) {
      DOM.btnClearChangelog.addEventListener('click', async () => {
        const ok = await showConfirmDialog({
          title: 'Limpar Histórico',
          message: 'Tem certeza de que deseja limpar o histórico de alterações das tabelas?',
          confirmText: 'Limpar Histórico',
          cancelText: 'Cancelar',
          danger: true,
          icon: 'trash'
        });
        if (ok) {
          saveTableChangelog([]);
          renderTableChangelog();
          showToast('Histórico de alterações limpo.');
        }
      });
    }

    if (DOM.selectAuditTable) {
      DOM.selectAuditTable.addEventListener('change', () => {
        renderTableAudit(DOM.selectAuditTable.value);
      });
    }

    if (DOM.btnRefreshVersions) {
      DOM.btnRefreshVersions.addEventListener('click', async () => {
        await loadLakeData(true);
        syncTableSnapshots();
        populateAuditTableSelect();
        if (DOM.selectAuditTable && DOM.selectAuditTable.value) {
          renderTableAudit(DOM.selectAuditTable.value);
        }
        showToast('Auditoria e versões sincronizadas com o Lake!');
      });
    }

    if (DOM.selectDbtModel) {
      DOM.selectDbtModel.addEventListener('change', () => {
        renderDbtModelSection(DOM.selectDbtModel.value);
      });
    }

    if (DOM.btnCopyDbtYaml) {
      DOM.btnCopyDbtYaml.addEventListener('click', () => {
        if (DOM.dbtYamlCode && DOM.dbtYamlCode.textContent) {
          navigator.clipboard.writeText(DOM.dbtYamlCode.textContent).then(() => {
            showToast('YAML dbt copiado com sucesso!');
          });
        }
      });
    }

    DOM.ribbonSettings.addEventListener('click', () => DOM.settingsModal.classList.remove('hidden'));
    DOM.btnCloseSettings.addEventListener('click', () => DOM.settingsModal.classList.add('hidden'));
    DOM.settingsModal.addEventListener('click', (e) => {
      if (e.target === DOM.settingsModal) DOM.settingsModal.classList.add('hidden');
    });

    function exportVaultBackup() {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `obsidian_vault_backup_${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    }
    DOM.ribbonExportVault.addEventListener('click', exportVaultBackup);
    DOM.btnExportJson.addEventListener('click', exportVaultBackup);

    DOM.btnResetVault.addEventListener('click', async () => {
      const ok = await showConfirmDialog({
        title: 'Restaurar Exemplos do Cofre',
        message: 'Tem certeza de que deseja restaurar as notas e canvas de exemplo? Alterações não salvas serão perdidas.',
        confirmText: 'Restaurar Exemplos',
        cancelText: 'Cancelar',
        danger: true,
        icon: 'warning'
      });
      if (ok) {
        localStorage.removeItem(STORAGE_KEY);
        state = JSON.parse(JSON.stringify(DEFAULT_VAULT));
        ensureDocumentationCanvasExists();
        saveVault();
        DOM.settingsModal.classList.add('hidden');
        init();
        showToast('Cofre restaurado com sucesso!');
      }
    });

    DOM.btnCollapseAll.addEventListener('click', () => {
      const allChildren = DOM.fileTree.querySelectorAll('.folder-children');
      const allToggles = DOM.fileTree.querySelectorAll('.folder-toggle');
      const anyOpen = Array.from(allChildren).some(c => !c.classList.contains('collapsed'));
      allChildren.forEach(child => {
        if (anyOpen) child.classList.add('collapsed');
        else child.classList.remove('collapsed');
      });
      allToggles.forEach(toggle => {
        if (anyOpen) toggle.classList.remove('open');
        else toggle.classList.add('open');
      });
    });

    const btnCollapseLake = document.getElementById('btn-collapse-all-lake');
    if (btnCollapseLake) {
      btnCollapseLake.addEventListener('click', () => {
        lakeExpandedFolders.clear();
        lakeExpandedTables.clear();
        renderLakeTree();
        showToast('Pastas do Data Lake recolhidas.');
      });
    }

    // File Tree Drag and Drop to Root
    DOM.fileTree.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (e.target === DOM.fileTree) {
        DOM.fileTree.classList.add('drag-hover-root');
      }
    });
    DOM.fileTree.addEventListener('dragleave', (e) => {
      if (e.target === DOM.fileTree) {
        DOM.fileTree.classList.remove('drag-hover-root');
      }
    });
    DOM.fileTree.addEventListener('drop', (e) => {
      if (e.target === DOM.fileTree) {
        e.preventDefault();
        DOM.fileTree.classList.remove('drag-hover-root');
        let dragData = currentDraggingItem;
        if (!dragData) {
          try {
            dragData = JSON.parse(e.dataTransfer.getData('text/plain'));
          } catch (err) {}
        }
        if (dragData && dragData.id) {
          moveItemToFolder(dragData.id, dragData.type, null);
        }
      }
    });

    // Move File Modal Listeners
    DOM.closeMoveFileModal.addEventListener('click', closeMoveFileModal);
    DOM.moveFileModal.addEventListener('click', (e) => {
      if (e.target === DOM.moveFileModal) closeMoveFileModal();
    });
    DOM.moveFileInput.addEventListener('input', (e) => {
      renderMoveDestinations(e.target.value);
    });

    // Context Menu Global Dismiss
    window.addEventListener('click', () => hideContextMenu());
    window.addEventListener('scroll', () => hideContextMenu(), true);

    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'o' || e.key === 'O' || e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        openQuickSwitcher();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        createNewNote();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'g' || e.key === 'G')) {
        e.preventDefault();
        if (DOM.graphWorkspace.classList.contains('hidden')) {
          openGraphTab();
        } else {
          closeGraphTab();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        cycleViewMode();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        DOM.sidebarLeft.classList.toggle('collapsed');
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        openAiPipelineModal();
      } else if (e.key === 'Escape') {
        if (autocompleteState.isOpen) {
          closeAutocomplete();
          return;
        }
        if (activeEditingCardNodeId) {
          collapseExpandedCard();
        }
        hideContextMenu();
        closeMoveFileModal();
        closeQuickSwitcher();
        DOM.settingsModal.classList.add('hidden');
        DOM.selectNoteModal.classList.add('hidden');
        if (DOM.sqlViewModal) DOM.sqlViewModal.classList.add('hidden');
        if (DOM.modalNewLakeFolder) DOM.modalNewLakeFolder.classList.add('hidden');
        if (DOM.modalUploadLakeData) DOM.modalUploadLakeData.classList.add('hidden');
        if (DOM.modalSaveResultLake) DOM.modalSaveResultLake.classList.add('hidden');
        if (DOM.modalAiPipeline) DOM.modalAiPipeline.classList.add('hidden');
      }
    });
  }

  // ==========================================================================
  // INITIALIZATION
  // ==========================================================================
  function init() {
    setupEventListeners();
    setupQuickSwitcher();
    setupGraphInteractions();
    setupCanvasInteractions();

    setViewMode(state.viewMode || 'split');

    // Preload Data Lake DuckDB tables & schema
    loadLakeData();
    updateRightSidebarDbt();

    // Default to the canvas "fluxo" matching the user's screenshot!
    if (state.canvases && state.canvases.length > 0) {
      openCanvas(state.activeCanvasId || state.canvases[0].id);
    } else if (state.notes.length > 0) {
      openNote(state.activeNoteId || state.notes[0].id);
    } else {
      createNewCanvas('fluxo');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();