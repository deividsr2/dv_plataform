# ⚡ DV Platform — Lakehouse, SQL/Python Lab & BI Studio

Plataforma unificada de Engenharia de Dados, Analytics e Business Intelligence construída sobre **Node.js**, **DuckDB**, **Python (Pandas/PyArrow)**, **Monaco Editor** e **AWS (S3, DynamoDB e SES)**.

---

## 🧩 Módulos da Plataforma (`http://localhost:3050`)

1. **🏠 DV Platform (`/`)**
   - Painel central com telemetria em tempo real do ambiente (Lakehouse S3, DuckDB, Dashboards publicados, Usuários/Grupos, Agendamentos ETL e Notebooks salvos) e navegação rápida entre os módulos.

2. **⚡ DV Flow (`/flow/`)**
   - Ingestão de dados para o Data Lake (local e AWS S3) com conversão automática para **Parquet ZSTD**.
   - Catálogo drill-down de pastas, tabelas e colunas.
   - Canvas visual de fluxos, scripts, geração de CTEs com IA e agendador de jobs (Windows `.bat`, Linux `.sh`, AWS Lambda `.py`).

3. **📊 DV Dash (`/dash`) + 🌐 Portal BI (`/portal.html`)**
   - Construtor visual de dashboards HTML/Chart.js com **IA Copilot** conectado diretamente ao S3 Parquet.
   - Publicação versionada em S3 com proteção por autenticação client-side.
   - **Governança de Acessos (DynamoDB + AWS SES)**:
     - Catálogo visual com prévias dos dashboards.
     - Usuários **Internos** (login único no Portal Workspace com senha criptografada) e **Externos** (tokens expiráveis por URL).
     - Concessão individual, por Grupo ou geral, envio de convites por e-mail (AWS SES), **Regras RLS (Row-Level Security)** e **Auditoria de Acessos**.

4. **🧪 DV Lab (`/lab/`)**
   - Ambiente interativo estilo Notebook com **Monaco Editor**.
   - Suporte a células **SQL (DuckDB)** no formato `banco.tabela`, células **Python (Kernel persistente com Pandas, NumPy e DuckDB S3)** e notas **Markdown**.
   - Explorer do Data Lake com inserção direta de tabelas/colunas, autocomplete contextual, cache local SSD para consultas rápidas, bloqueio contra dupla execução, cancelamento de queries em andamento, gráficos rápidos e gravação direta em Parquet no Lake.

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- **Node.js** 18+
- **Python** 3.10+ (`pip install -r requirements.txt`)
- **DuckDB CLI** instalado no sistema (`winget install DuckDB.cli` no Windows)

### 1. Configure as variáveis de ambiente
Copie o arquivo `.env.example` para `.env` e preencha suas credenciais AWS:
```bash
cp .env.example .env
```

### 2. Inicie a plataforma
```bash
node server.js
# ou no Windows:
./start.ps1
```

Acesse no navegador: **`http://localhost:3050`**

---

## 🔒 Segurança
- O arquivo `.env`, a pasta `data/` (governança, tokens, cache S3, notebooks locais) e a pasta `generated/` estão listados no `.gitignore` e nunca são enviados ao repositório.
- Chaves de API de modelos de IA são mantidas apenas em memória de sessão no navegador (`sessionStorage`).

---

## 👤 Autor
**Deivid Rodrigues** — Engenharia de Dados & Analytics
- 📱 WhatsApp / Tel: (27) 99827-4822
- ✉️ E-mail: deividsr.rodrigues@gmail.com
- 💼 LinkedIn: https://www.linkedin.com/in/deivid-rodrigues-02dsr/
