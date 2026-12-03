# 🧠 Obsidian Web Clone

Um clone completo, moderno e fiel do **Obsidian** projetado para rodar diretamente no navegador web.

Desenvolvido para oferecer a experiência de gerenciamento de conhecimento pessoal (*Personal Knowledge Management* / *Second Brain*) com estética 100% Obsidian Dark Theme.

---

## 🚀 Como Rodar no Modo Web

Você pode iniciar o Obsidian Web de duas maneiras simples no Windows:

### Opção 1: Clique Duplo (Mais Rápido)
Dê um clique duplo no arquivo **`start.bat`**. 
Ele iniciará o servidor local e abrirá o Obsidian automaticamente no seu navegador padrão em:
👉 **`http://localhost:3000`**

### Opção 2: Via Terminal PowerShell
Abra o terminal nesta pasta e execute:
```powershell
.\start.ps1
```

*(O aplicativo também funciona abrindo o arquivo `index.html` diretamente no seu navegador Chrome, Edge ou Firefox).*

---

## ✨ Recursos Implementados

### 🎨 1. Obsidian Canvas Infinito (.canvas) & Notas Integradas - *ATUALIZADO!*
- **Hierarquia Canvas -> Notas no Explorador de Arquivos**:
  - Todo Canvas agora se comporta como um nó expansível (`▶`/`▼`) na barra lateral esquerda (dentro da sua pasta ou na raiz).
  - Todas as notas e cartões criados ou puxados para dentro do Canvas ficam visíveis e organizados logo abaixo dele com linha conectora roxa tracejada.
  - **Foco Instantâneo no Canvas**: Ao clicar em qualquer nota de um Canvas no explorador, a câmera do Canvas se move e centraliza suavemente no cartão selecionado, emitindo um pulso luminoso de destaque!
  - **Duplo Clique**: Abre a nota diretamente no Editor Markdown para edição completa.
  - **Menu de Contexto (`...`)**: Focar no Canvas, Abrir no Editor, Renomear e Excluir do Canvas.
- **Sincronização Automática com o Cofre**:
  - Ao criar um cartão de texto no Canvas, puxar tabelas do Data Lake DuckDB ou arrastar notas existentes, uma nota correspondente é mantida e sincronizada no cofre.
  - Alterações no título ou corpo do cartão no Canvas são salvas em tempo real na nota e na árvore de arquivos.
- **Arrastar do Explorador para o Canvas (Drag & Drop)**: Arraste qualquer nota (ou até uma pasta inteira!) da barra lateral e solte diretamente sobre a tela do Canvas. O cartão é criado instantaneamente no ponto exato onde o mouse foi solto, com o título e conteúdo da nota prontos para edição e conexão!
- **Quadro Branco Infinito (Dot Grid)**: Fundo com grade de pontos idêntica ao Obsidian oficial, com suporte a pan (arrastar fundo) e zoom fluido.
- **Cartões Interativos & Autocomplete Inteligente (SQL & Data Lake)**:
  - **Autocomplete Inteligente**: Ao digitar dentro de qualquer cartão do Canvas, um menu suspenso elegante estilo Obsidian sugere automaticamente:
    - 🗄️ **Tabelas do Data Lake DuckDB**: `arvore`, `venda`, `estoque`, `es`, etc.
    - 📊 **Colunas das Tabelas**: `id_prod`, `ds_prod`, `qt_venda`, `vl_unitario`, `ds_categoria`, etc.
    - 🔤 **Palavras-chave SQL**: `SELECT`, `FROM`, `WHERE`, `JOIN`, `LEFT JOIN`, `GROUP BY`, `ORDER BY`, `SUM`, `COUNT`, etc.
    - 📋 **Etapas e Cartões do Canvas**: Nomes de outros nós para joins e CTEs rápidas.
  - **Navegação rápida**: Navegue com `↑` e `↓`, confirme com `Tab` ou `Enter`, ou feche com `Esc`.
  - **Totalmente Não-Intrusivo**: Não altera a estrutura nem o design dos cartões, permanecendo invisível quando não for necessário.
  - Cartões de texto editáveis (título e corpo com formatação).
  - Inserção de notas existentes do cofre diretamente como cartões.
  - Redimensionamento fácil pelo canto inferior direito.
  - Movimentação fluida arrastando o cartão.
- **Fios e Conexões Curvas (Bezier Wires)**:
  - 4 portas de conexão magnéticas (topo, direita, inferior, esquerda) em cada cartão.
  - Arraste de uma porta para conectar com outro cartão com curvas suaves e setas indicadoras.
  - Exclusão de fios ao clicar e pressionar `Delete`.
- **Barra de Ferramentas Inferior**: Adicionar cartão de texto (cria nota vinculada), adicionar nota do cofre e adicionar imagem.
- **Controles de Navegação**: Zoom in (+), Zoom out (-), Redefinir (100%), Desfazer e Ajustar à Tela.
- **Exemplo incluso**: Canvas `fluxo` pré-configurado idêntico ao modelo com nós de dados (`imput vendas`, `select * from estoque`, `select * from produtos`, `join` e `base final`).

### 🕸️ 2. Visão em Grafo Interativa (Graph View)
- Simulação de física 2D (*force-directed physics*) renderizada em Canvas de alta definição.
- **Nós interativos**: Notas representadas por nós cujo tamanho varia com base no número de conexões.
- **Arestas dinâmicas**: Conexões calculadas automaticamente via `[[Wikilinks]]`.
- **Física de Molas e Repulsão**: Arraste nós com o mouse, aplique zoom com o scroll e pan com clique no fundo.
- **Destaque em tempo real**: Passar o mouse sobre um nó ilumina seus vizinhos e exibe tooltip com informações.
- **Abertura direta**: Clique em qualquer nó para abrir a nota imediatamente no editor.

### 📝 2. Editor Markdown & Live Preview
- Suporte a sintaxe completa de Markdown:
  - Títulos `# H1` até `#### H4`
  - Negrito, Itálico e Riscado
  - Blocos de código com destaque visual e fontes monoespaçadas
  - Tabelas formatadas
  - Citações (*Blockquotes*) com destaque roxo característico do Obsidian
  - **Checklists Interativas**: Clique nas caixas de seleção `- [ ]` no preview para alternar para `- [x]` e o código-fonte da nota é atualizado automaticamente!

### 🔗 3. [[Wikilinks]] e Painel de Backlinks
- Conecte notas usando a sintaxe clássica `[[Nome da Nota]]` ou `[[Nome|Alias]]`.
- Clicar em um wikilink no preview navega até a nota; caso a nota não exista, o sistema oferece para criá-la instantaneamente.
- **Painel Lateral Direito**:
  - **Backlinks**: Lista todas as notas do cofre que mencionam a nota aberta, com trechos de contexto.
  - **Links de Saída**: Lista todos os links contidos na nota atual.
  - **Nuvem de Tags**: Lista todas as `#tags` presentes no cofre com contagem de frequência.

### ⚡ 4. Quick Switcher (`Ctrl+O` ou `Ctrl+K`)
- Janela modal para busca rápida de notas por título ou conteúdo.
- Navegação via teclado (`↑`, `↓`, `Enter`, `Esc`).
- Criação rápida de novas notas diretamente da barra de busca.

### 📁 5. Explorador de Arquivos & Pastas - *ATUALIZADO!*
- Estrutura hierárquica com suporte a pastas expansíveis e retráteis.
- **Arrastar e Soltar (Drag & Drop)**:
  - Arraste qualquer nota ou canvas diretamente para dentro de uma pasta (com destaque roxo e feedback visual em tempo real).
  - Arraste arquivos para fora de pastas, soltando na área vazia da árvore para movê-los de volta à raiz.
- **Menu de 3 Pontinhos (`...`) & Botão Direito**:
  - Passe o mouse sobre qualquer arquivo ou pasta para exibir o botão `...` de ações rápidas.
  - **Mover para pasta...**: Abre janela modal para escolher a pasta de destino com 1 clique (ou criar uma nova pasta instantaneamente).
  - **Mover para a Raiz**: Move o arquivo para fora de qualquer pasta.
  - **Renomear**: Altera o nome de notas, canvas ou pastas.
  - **Excluir**: Exclui o item com confirmação de segurança.
- Criação de novas notas, novos canvas e novas pastas.
- Botão "Recolher tudo" para fechar/abrir todas as pastas com um clique.
- Filtro de arquivos em tempo real por nome ou tag.

### 💾 6. Persistência Offline & Backup
- Todas as alterações são salvas automaticamente no armazenamento local do navegador (`localStorage`).
- **Exportação de Backup**: Baixe todo o seu cofre em formato `.json` a qualquer momento pelo menu de configurações ou ícone na barra lateral.

---

## ⌨️ Atalhos de Teclado Suportados

| Atalho | Ação |
| :--- | :--- |
| `Ctrl + O` ou `Ctrl + K` | Abrir o **Quick Switcher** |
| `Ctrl + N` | Criar uma **Nova Nota** |
| `Ctrl + G` | Alternar entre o Editor e a **Visão em Grafo** |
| `Ctrl + E` | Alternar modos de visualização (Dividido / Edição / Leitura) |
| `Ctrl + B` | Recolher / expandir a barra lateral esquerda |
| `Esc` | Fechar janelas modais |

---

## 📂 Estrutura do Projeto

```text
clone_obsidian/
├── index.html        # Interface de Usuário principal do Obsidian Web
├── css/
│   └── app.css       # Estilos Obsidian Dark Theme (#1e1e1e) e componentes
├── js/
│   └── app.js        # Motor Markdown, simulação de física do Grafo e Vault Store
├── server.js         # Servidor HTTP leve para modo web
├── start.ps1         # Script de inicialização e abertura automática do navegador
├── start.bat         # Atalho de execução em 1 clique para Windows
└── README.md         # Documentação e guia de uso
```

