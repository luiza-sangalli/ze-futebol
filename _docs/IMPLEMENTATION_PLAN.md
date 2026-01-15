# Zé Resenha - Plano de Implementação

**Criado em:** 2025-12-01 10:00:00
**Atualizado em:** 2025-12-01 10:00:00

## 📋 Visão Geral

O **Zé Resenha** é um AI Agent para WhatsApp focado em engajar usuários com dados reais de futebol brasileiro. O agente utiliza LLM para conversação natural e ferramentas especializadas para buscar informações na API de Futebol.

---

## 🏗️ Arquitetura AI First

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           WHATSAPP BUSINESS API                         │
│                          (Meta Cloud API)                               │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         ZÉ RESENHA BACKEND                              │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                     WEBHOOK CONTROLLER                           │   │
│  │              (Recebe mensagens do WhatsApp)                      │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                      SESSION MANAGER                             │   │
│  │           (Gerencia contexto de conversação)                     │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    🤖 LANGGRAPH AGENT                           │   │
│  │  ┌───────────────────────────────────────────────────────────┐  │   │
│  │  │                  STATE GRAPH                               │  │   │
│  │  │                                                            │  │   │
│  │  │    ┌─────────┐    ┌──────────┐    ┌─────────────┐        │  │   │
│  │  │    │ ROUTER  │───▶│ PLANNER  │───▶│  EXECUTOR   │        │  │   │
│  │  │    └─────────┘    └──────────┘    └─────────────┘        │  │   │
│  │  │         │                               │                  │  │   │
│  │  │         │         ┌─────────────────────┘                  │  │   │
│  │  │         ▼         ▼                                        │  │   │
│  │  │    ┌─────────────────────────────────────────────────┐    │  │   │
│  │  │    │              TOOL SELECTOR                       │    │  │   │
│  │  │    │   (Seleciona ferramenta baseado na intenção)    │    │  │   │
│  │  │    └─────────────────────────────────────────────────┘    │  │   │
│  │  │                          │                                 │  │   │
│  │  └──────────────────────────┼─────────────────────────────────┘  │   │
│  └─────────────────────────────┼───────────────────────────────────┘   │
│                                │                                        │
│                                ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    🔧 TOOLS (API FUTEBOL)                       │   │
│  │                                                                  │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │   │
│  │  │ CAMPEONATOS │  │  PARTIDAS   │  │   TIMES     │             │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘             │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │   │
│  │  │  ATLETAS    │  │  TABELAS    │  │ ARTILHARIA  │             │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘             │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │   │
│  │  │   GOLS      │  │  CARTÕES    │  │ ESCALAÇÕES  │             │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘             │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    💰 FINOPS TRACKER                            │   │
│  │           (Monitora custos de tokens e API calls)               │   │
│  └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                        ┌───────────┴───────────┐
                        ▼                       ▼
              ┌─────────────────┐     ┌─────────────────┐
              │   POSTGRESQL    │     │  API FUTEBOL    │
              │  (Sessões, Logs │     │  (api-futebol)  │
              │   FinOps)       │     │                 │
              └─────────────────┘     └─────────────────┘
```

---

## 🧠 Grafo Semântico (LangGraph)

O Agent utiliza um grafo de estados para processar intenções:

```
                    ┌─────────────────┐
                    │   START         │
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │  CLASSIFY       │  ← Classifica intenção
                    │  INTENT         │
                    └────────┬────────┘
                             │
           ┌─────────────────┼─────────────────┐
           │                 │                 │
           ▼                 ▼                 ▼
    ┌────────────┐   ┌────────────┐   ┌────────────┐
    │  FOOTBALL  │   │   CHAT     │   │ CLARIFY    │
    │  QUERY     │   │  CASUAL    │   │            │
    └──────┬─────┘   └──────┬─────┘   └──────┬─────┘
           │                │                │
           ▼                │                │
    ┌────────────┐          │                │
    │  SELECT    │          │                │
    │  TOOL      │          │                │
    └──────┬─────┘          │                │
           │                │                │
           ▼                │                │
    ┌────────────┐          │                │
    │  EXECUTE   │          │                │
    │  TOOL      │          │                │
    └──────┬─────┘          │                │
           │                │                │
           ▼                ▼                ▼
    ┌─────────────────────────────────────────┐
    │            GENERATE RESPONSE            │
    └────────────────────┬────────────────────┘
                         │
                         ▼
                    ┌─────────────────┐
                    │     END         │
                    └─────────────────┘
```

---

## 📊 Mapeamento de Intenções → Tools

| Intenção | Exemplos | Tool |
|----------|----------|------|
| CAMPEONATOS_LISTA | "Quais campeonatos estão rolando?" | `list_campeonatos` |
| CAMPEONATO_INFO | "Me fala do Brasileirão" | `get_campeonato` |
| TABELA | "Qual a tabela do Brasileirão?" | `get_tabela` |
| ARTILHARIA | "Quem é o artilheiro?" | `get_artilharia` |
| PARTIDAS_CAMPEONATO | "Jogos do Brasileirão" | `get_partidas_campeonato` |
| PARTIDA_INFO | "Como foi Flamengo x Corinthians?" | `get_partida` |
| PARTIDA_ESCALACAO | "Qual a escalação do Flamengo?" | `get_escalacao` |
| PARTIDA_GOLS | "Quem fez gol no jogo?" | `get_gols` |
| PARTIDA_CARTOES | "Teve cartão vermelho?" | `get_cartoes` |
| TIME_INFO | "Me fala do Corinthians" | `get_time` |
| TIME_ELENCO | "Qual o elenco do Palmeiras?" | `get_atletas_time` |
| ATLETA_INFO | "Fala do Neymar" | `get_atleta` |
| PROXIMOS_JOGOS | "Quando o Flamengo joga?" | `get_proximos_jogos` |
| CHAT_CASUAL | "Oi", "Tudo bem?" | `chat` (sem tool) |

---

## 💰 Sistema FinOps

### Métricas Rastreadas

1. **Tokens LLM**
   - Input tokens por requisição
   - Output tokens por requisição
   - Custo estimado (USD/BRL)

2. **API Calls**
   - Chamadas à API de Futebol
   - Latência média
   - Rate limiting

3. **Sessões**
   - Conversas ativas
   - Mensagens por sessão
   - Duração média

### Dashboard de Custos

- Custo diário/semanal/mensal
- Breakdown por usuário
- Alertas de threshold

---

## 📁 Estrutura do Projeto

```
ze-resenha/
├── _context/                    # Contexto de negócio
│   ├── BUSINESS_CONTEXT.md
│   └── API_FUTEBOL_DOCS.md
├── _docs/                       # Documentação
│   ├── IMPLEMENTATION_PLAN.md
│   └── API_REFERENCE.md
├── src/
│   ├── main.ts                  # Entry point
│   ├── app.module.ts            # Root module
│   ├── config/
│   │   ├── config.module.ts
│   │   └── configuration.ts
│   ├── whatsapp/                # Integração WhatsApp
│   │   ├── whatsapp.module.ts
│   │   ├── whatsapp.controller.ts
│   │   ├── whatsapp.service.ts
│   │   └── dto/
│   ├── agent/                   # LangGraph Agent
│   │   ├── agent.module.ts
│   │   ├── agent.service.ts
│   │   ├── graph/
│   │   │   ├── state.ts
│   │   │   ├── nodes/
│   │   │   └── graph.ts
│   │   └── prompts/
│   ├── tools/                   # Tools da API Futebol
│   │   ├── tools.module.ts
│   │   ├── campeonatos.tool.ts
│   │   ├── partidas.tool.ts
│   │   ├── times.tool.ts
│   │   ├── atletas.tool.ts
│   │   └── index.ts
│   ├── api-futebol/             # Client API Futebol
│   │   ├── api-futebol.module.ts
│   │   ├── api-futebol.service.ts
│   │   └── types/
│   ├── session/                 # Gerenciamento de sessões
│   │   ├── session.module.ts
│   │   ├── session.service.ts
│   │   └── entities/
│   ├── finops/                  # Controle de custos
│   │   ├── finops.module.ts
│   │   ├── finops.service.ts
│   │   ├── finops.interceptor.ts
│   │   └── entities/
│   └── database/
│       ├── database.module.ts
│       └── migrations/
├── prisma/
│   └── schema.prisma
├── test/
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🚀 Fases de Implementação

### Fase 1: Setup Inicial (2-3 dias)
- [x] Estrutura do projeto NestJS
- [ ] Configuração PostgreSQL + Prisma
- [ ] Integração WhatsApp webhook
- [ ] Health checks básicos

### Fase 2: Agent Core (3-4 dias)
- [ ] LangGraph setup
- [ ] Classificador de intenções
- [ ] Estado do grafo
- [ ] Loop de conversação

### Fase 3: Tools da API Futebol (2-3 dias)
- [ ] Client HTTP para API Futebol
- [ ] Tool: Campeonatos
- [ ] Tool: Partidas
- [ ] Tool: Times
- [ ] Tool: Atletas

### Fase 4: FinOps (1-2 dias)
- [ ] Tracking de tokens
- [ ] Logging de custos
- [ ] Dashboard básico

### Fase 5: Polish (2 dias)
- [ ] Testes
- [ ] Otimizações
- [ ] Deploy

---

## 🔧 Stack Tecnológica

| Componente | Tecnologia |
|------------|------------|
| Runtime | Node.js 20+ |
| Framework | NestJS |
| Linguagem | TypeScript |
| Orquestrador AI | LangGraph |
| LLM | Claude 3.5 Sonnet |
| Banco de Dados | PostgreSQL |
| ORM | Prisma |
| WhatsApp | Meta Cloud API |
| API Futebol | api-futebol.com.br |

---

## 📝 Variáveis de Ambiente

```env
# App
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ze_resenha

# WhatsApp
WHATSAPP_TOKEN=your_whatsapp_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_VERIFY_TOKEN=your_verify_token

# Claude AI
ANTHROPIC_API_KEY=your_anthropic_api_key

# API Futebol
API_FUTEBOL_KEY=your_api_futebol_key
API_FUTEBOL_BASE_URL=https://api.api-futebol.com.br/v1

# FinOps
FINOPS_ALERT_THRESHOLD_USD=100
```

