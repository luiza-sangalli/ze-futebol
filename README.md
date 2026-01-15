# ⚽ Zé Resenha - AI Agent para WhatsApp

> Seu parceiro de resenha sobre futebol brasileiro!

O **Zé Resenha** é um AI Agent conversacional no WhatsApp que engaja usuários com dados reais de futebol brasileiro. Utiliza Azure OpenAI com LangGraph para orquestração inteligente de ferramentas.

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                   WHATSAPP BUSINESS API                     │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    ZÉ RESENHA BACKEND                       │
│                                                             │
│   ┌─────────────┐   ┌─────────────┐   ┌─────────────────┐  │
│   │  WEBHOOK    │──▶│  LANGGRAPH  │──▶│  TOOLS (API     │  │
│   │  CONTROLLER │   │  AGENT      │   │  FUTEBOL)       │  │
│   └─────────────┘   └─────────────┘   └─────────────────┘  │
│          │                │                    │           │
│          ▼                ▼                    ▼           │
│   ┌─────────────┐   ┌─────────────┐   ┌─────────────────┐  │
│   │   REDIS     │   │  FINOPS     │   │   POSTGRESQL    │  │
│   │   (Cache)   │   │  (Custos)   │   │   (Dados)       │  │
│   └─────────────┘   └─────────────┘   └─────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Stack Tecnológica

| Componente | Tecnologia |
|------------|------------|
| Runtime | Node.js 20+ |
| Framework | NestJS |
| Linguagem | TypeScript |
| Orquestrador AI | LangGraph |
| LLM | Azure OpenAI (GPT) |
| Banco de Dados | PostgreSQL |
| Cache | Redis |
| ORM | Prisma |
| WhatsApp | Meta Cloud API |
| API Futebol | api-futebol.com.br |

## 📋 Pré-requisitos

- Node.js 20+
- PostgreSQL 14+
- Redis 7+
- Conta Azure OpenAI
- Conta WhatsApp Business API
- Token da API Futebol

## 🔧 Instalação

### 1. Clone o repositório

```bash
git clone <repo-url>
cd ze-resenha
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

```bash
cp env.example .env
```

Edite o `.env` com suas credenciais:

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/ze_resenha

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Azure OpenAI
AZURE_API_KEY=sua_chave
AZURE_API_BASE=https://seu-recurso.openai.azure.com
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-5-chat

# WhatsApp
WHATSAPP_ACCESS_TOKEN=seu_token
WHATSAPP_PHONE_NUMBER_ID=seu_phone_id
WHATSAPP_VERIFY_TOKEN=seu_verify_token

# API Futebol
API_FUTEBOL_TOKEN=seu_token
```

### 4. Configure o banco de dados

```bash
# Gerar o Prisma Client
npm run prisma:generate

# Rodar migrations
npm run prisma:migrate
```

### 5. Inicie os serviços

```bash
# Desenvolvimento
npm run start:dev

# Produção
npm run build
npm run start:prod
```

### 6. Exponha o webhook (desenvolvimento)

Para desenvolvimento local, use ngrok:

```bash
ngrok http 3000
```

Configure a URL do webhook no Meta Developer Dashboard:
- URL: `https://seu-ngrok.ngrok.io/webhook`
- Verify Token: mesmo valor do `.env`

## 📱 Funcionalidades

### Campeonatos
- Listar campeonatos brasileiros
- Ver tabela de classificação
- Consultar artilheiros

### Partidas
- Jogos do dia
- Resultados de partidas
- Escalações
- Gols e cartões

### Times
- Informações do clube
- Elenco atual
- Próximos jogos

## 🛠️ API Endpoints

### Health Check
```
GET /health
```

### Webhook WhatsApp
```
GET /webhook  - Verificação
POST /webhook - Mensagens
```

### FinOps (Custos)
```
GET /finops/report  - Relatório completo
GET /finops/today   - Custos do dia
GET /finops/weekly  - Custos semanais
GET /finops/monthly - Total mensal
GET /finops/intents - Analytics de intenções
```

## 💰 FinOps

O sistema inclui tracking completo de custos:

- **Tokens**: Input/output por requisição
- **API Calls**: Chamadas à API de Futebol
- **Sessões**: Conversas ativas
- **Alertas**: Notificação quando atinge threshold

### Dashboard de custos
```bash
curl http://localhost:3000/finops/report
```

## 🧠 Arquitetura do Agent

O Zé Resenha usa LangGraph para orquestrar o fluxo de conversação:

```
START → CLASSIFY_INTENT → [FOOTBALL_QUERY | CHAT_CASUAL | CLARIFY]
                              │
                              ▼
                       SELECT_TOOL → EXECUTE_TOOL
                              │
                              ▼
                     GENERATE_RESPONSE → END
```

### Tools Disponíveis

| Tool | Descrição |
|------|-----------|
| `list_campeonatos` | Lista campeonatos |
| `get_tabela` | Tabela de classificação |
| `get_artilharia` | Artilheiros |
| `get_partidas_hoje` | Jogos do dia |
| `get_partida` | Detalhes de partida |
| `get_escalacao` | Escalação |
| `get_gols` | Gols da partida |
| `get_cartoes` | Cartões |
| `search_time` | Buscar time |
| `get_elenco_time` | Elenco do time |
| `get_proximos_jogos` | Próximos jogos |

## 📁 Estrutura do Projeto

```
src/
├── main.ts                 # Entry point
├── app.module.ts           # Root module
├── config/                 # Configurações
├── database/               # Prisma service
├── redis/                  # Redis service
├── whatsapp/               # Webhook + API WhatsApp
├── agent/                  # LangGraph Agent
│   ├── agent.service.ts
│   └── prompts/
├── tools/                  # Tools da API Futebol
├── api-futebol/            # Client API Futebol
├── session/                # Gerenciamento de sessões
├── finops/                 # Tracking de custos
└── health/                 # Health checks
```

## 🧪 Testes

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Coverage
npm run test:cov
```

## 📊 Monitoramento

### Logs
O sistema usa logging estruturado com níveis:
- `error`: Erros críticos
- `warn`: Alertas (budget, rate limit)
- `log`: Operações normais
- `debug`: Detalhes de execução

### Métricas
- Latência de resposta
- Taxa de sucesso das tools
- Custos por usuário
- Intenções mais frequentes

## 🔒 Segurança

- Webhook verificado com token
- Rate limiting por usuário
- Sanitização de inputs
- Logs sem dados sensíveis

## 📝 Licença

MIT

## 👥 Time

Desenvolvido pelo time Zé Dev

