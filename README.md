# ⚽ Colunista Com Escoliose

Blog esportivo fullstack com React, Node.js/Express e PostgreSQL.

## 🗂️ Estrutura do Projeto

```
sports-blog/
├── client/          # Front-end React
│   ├── index.html        # Página base (Vite)
│   ├── public/           # Ícones, manifest.json e robots.txt
│   └── src/
│       ├── components/   # Componentes reutilizáveis (estilos em CSS Modules)
│       ├── pages/        # Páginas (Home, post, login, cadastro, novo post, edição, 404)
│       ├── hooks/        # Categorias, post e título da página
│       ├── context/      # AuthContext (JWT)
│       ├── services/     # Chamadas à API
│       └── utils/        # Funções auxiliares
├── server/          # Back-end Node.js/Express
│   ├── migrations/       # Mudanças no banco, em SQL (node-pg-migrate)
│   └── src/
│       ├── routes/       # Rotas da API
│       ├── controllers/  # Lógica das rotas
│       ├── middleware/   # Auth JWT, etc.
│       ├── models/       # Queries SQL
│       └── config/       # DB, env
└── package.json     # Scripts do monorepo
```

## 🚀 Como rodar localmente

### 1. Pré-requisitos

- Node.js 20.19+ ou 22.12+ (exigido pelo Vite); o deploy usa o 24
- PostgreSQL 14+

### 2. Instalar dependências

```bash
npm run install:all
```

### 3. Configurar variáveis de ambiente

```bash
# O backend lê server/.env e também usa o .env.local da raiz como fallback.
# Para usar o banco Neon, mantenha DATABASE_URL no .env.local ou adicione-a ao server/.env.
# Em desenvolvimento, use sempre um branch de dev do Neon, nunca o de produção.

# Usadas só pelo seed (server/.env):
ADMIN_NAME=Seu Nome
ADMIN_EMAIL=seu@email.com
ADMIN_PASSWORD=uma-senha-forte   # mínimo 8 caracteres

# Opcionais do servidor (server/.env ou painel do Render):
CLIENT_URL=http://localhost:3000   # origens liberadas no CORS (várias: separe por vírgula)
TRUST_PROXY=1                      # proxies na frente da API; define o IP usado no limite de tentativas
# DEBUG_IP=true                    # liga GET /api/debug/ip para conferir o TRUST_PROXY; tire depois
```

### 4. Configurar banco de dados

```bash
# Criar banco no PostgreSQL (só se usar Postgres local em vez do Neon)
createdb sports_blog

# Aplicar as migrations pendentes (pasta server/migrations).
# No Neon, usa a DATABASE_URL_UNPOOLED; sem ela, a DATABASE_URL sem o "-pooler".
cd server && npm run migrate

# Criar/conferir o usuário admin (ADMIN_*) e os posts de exemplo.
# O seed não roda com NODE_ENV=production.
npm run seed
```

#### Mudanças no banco

Toda mudança no schema vira um arquivo SQL novo em `server/migrations`, com uma seção `-- Up Migration` (aplicar) e outra `-- Down Migration` (desfazer):

```bash
cd server
npm run migrate:create -- nome-da-mudanca   # cria o arquivo
npm run migrate                             # aplica as pendentes, numa transação só
npm run migrate:down                        # desfaz a última (a inicial não pode ser desfeita)
```

Não edite uma migration que já rodou em produção: crie outra. O comando sempre mostra em qual banco vai rodar; confira antes.

### 5. Rodar o projeto

```bash
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
