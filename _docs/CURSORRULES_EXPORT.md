# Cursor Rules Export - WhatsApp AI Bot
**Gerado em:** 2025-12-04

Use este arquivo como `.cursorrules` em novos projetos para replicar a arquitetura do Zé Resenha.

---

```
# =============================================================================
# WHATSAPP AI BOT - CURSOR RULES
# =============================================================================
# Este arquivo define as regras e padrões para construir um bot de WhatsApp
# com IA usando NestJS, LangGraph e Azure OpenAI.
# =============================================================================

## 🎯 VISÃO GERAL DO PROJETO

Este é um bot conversacional no WhatsApp que usa:
- **Backend:** Node.js + TypeScript + NestJS
- **IA:** Azure OpenAI (GPT-4) + LangChain/LangGraph
- **Database:** PostgreSQL (Prisma ORM)
- **Cache/Sessões:** Redis
- **Mensageria:** WhatsApp Business API (Meta Cloud API)
- **Deploy:** Railway

O bot responde mensagens no WhatsApp usando linguagem natural, pode executar
ferramentas (function calling) e manter contexto de conversas.

---

## 📁 ESTRUTURA DE PASTAS

```
projeto/
├── src/
│   ├── agent/                 # Agente de IA (LangGraph)
│   │   ├── agent.module.ts
│   │   ├── agent.service.ts   # Lógica principal do agente
│   │   └── prompts/
│   │       └── system-prompt.ts  # Prompt do sistema
│   │
│   ├── tools/                 # Ferramentas do agente (function calling)
│   │   ├── tools.module.ts
│   │   └── tools.service.ts   # Definição de todas as tools
│   │
│   ├── whatsapp/              # Integração WhatsApp
│   │   ├── whatsapp.module.ts
│   │   ├── whatsapp.controller.ts  # Webhook endpoints
│   │   └── whatsapp.service.ts     # Envio de mensagens
│   │
│   ├── session/               # Gerenciamento de sessões
│   │   ├── session.module.ts
│   │   └── session.service.ts
│   │
│   ├── redis/                 # Cliente Redis
│   │   ├── redis.module.ts
│   │   └── redis.service.ts
│   │
│   ├── database/              # Prisma/PostgreSQL
│   │   ├── database.module.ts
│   │   └── prisma.service.ts
│   │
│   ├── finops/                # Controle de custos
│   │   ├── finops.module.ts
│   │   ├── finops.controller.ts
│   │   └── finops.service.ts
│   │
│   ├── alerts/                # Sistema de alertas/notificações
│   │   ├── alerts.module.ts
│   │   └── alerts.service.ts
│   │
│   ├── health/                # Health check endpoint
│   │   ├── health.module.ts
│   │   └── health.controller.ts
│   │
│   ├── config/
│   │   └── configuration.ts   # Configuração centralizada
│   │
│   ├── app.module.ts          # Módulo raiz
│   └── main.ts                # Bootstrap
│
├── prisma/
│   ├── schema.prisma          # Schema do banco
│   └── migrations/
│
├── admin/                     # Dashboard Next.js (opcional)
│   └── src/
│
├── public/                    # Arquivos estáticos (imagens)
│   └── images/
│
├── _context/                  # Documentação de negócio
├── _docs/                     # Documentação técnica
│
├── .env                       # Variáveis de ambiente
├── docker-compose.yml         # PostgreSQL + Redis local
├── package.json
└── tsconfig.json
```

---

## 🔧 STACK TECNOLÓGICA

### Backend
- **Runtime:** Node.js 22+
- **Framework:** NestJS 10+
- **Linguagem:** TypeScript 5+
- **Build:** SWC (mais rápido que tsc)

### IA/LLM
- **SDK:** @langchain/openai, @langchain/langgraph, @langchain/core
- **Modelo:** Azure OpenAI GPT-4 ou GPT-4o
- **Padrão:** ReAct Agent com Tool Calling

### Database
- **PostgreSQL:** Dados persistentes (usuários, logs, custos)
- **Redis:** Cache, sessões, histórico de conversa (TTL)
- **ORM:** Prisma

### WhatsApp
- **API:** Meta Cloud API (graph.facebook.com)
- **Webhook:** Recebe mensagens via POST
- **Verificação:** GET com verify_token

---

## 📝 CONVENÇÕES DE CÓDIGO

### Nomenclatura
- **Arquivos:** kebab-case (user-service.ts)
- **Classes:** PascalCase (UserService)
- **Funções/Variáveis:** camelCase (getUserById)
- **Constantes:** UPPER_SNAKE_CASE (MAX_RETRIES)
- **Interfaces:** PascalCase com prefixo I opcional (User ou IUser)

### Estrutura de Módulos NestJS
```typescript
// Cada feature tem: module, service, controller (se tiver endpoints)
@Module({
  imports: [DependencyModule],
  providers: [FeatureService],
  controllers: [FeatureController], // opcional
  exports: [FeatureService],
})
export class FeatureModule {}
```

### Injeção de Dependência
```typescript
@Injectable()
export class MyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly configService: ConfigService,
  ) {}
}
```

### Logs
```typescript
private readonly logger = new Logger(MyService.name)

this.logger.log('Operação realizada')      // INFO
this.logger.debug('Detalhes de debug')     // DEBUG
this.logger.warn('Aviso importante')       // WARN
this.logger.error('Erro crítico', stack)   // ERROR
```

---

## 🤖 ARQUITETURA DO AGENTE (LangGraph)

### Estrutura do Agente
```typescript
// agent.service.ts
import { StateGraph, END, START, Annotation } from '@langchain/langgraph'
import { ToolNode } from '@langchain/langgraph/prebuilt'
import { AzureChatOpenAI } from '@langchain/openai'

// 1. Definir estado
const AgentState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
  }),
  phoneNumber: Annotation<string>(),
  userName: Annotation<string>(),
})

// 2. Criar modelo com tools
const model = new AzureChatOpenAI({
  azureOpenAIApiKey: config.apiKey,
  azureOpenAIApiInstanceName: 'instance',
  azureOpenAIApiDeploymentName: 'gpt-4',
  azureOpenAIApiVersion: '2024-02-15-preview',
  temperature: 0.7,
})

const modelWithTools = model.bindTools(tools)

// 3. Criar grafo
const graph = new StateGraph(AgentState)
  .addNode('agent', callModel)
  .addNode('tools', new ToolNode(tools))
  .addEdge(START, 'agent')
  .addConditionalEdges('agent', shouldContinue, {
    continue: 'tools',
    end: END,
  })
  .addEdge('tools', 'agent')
  .compile()
```

### Definição de Tools
```typescript
// tools.service.ts
import { tool } from '@langchain/core/tools'
import { z } from 'zod'

const myTool = tool(
  async ({ param1, param2 }) => {
    // Lógica da ferramenta
    const result = await doSomething(param1, param2)
    return JSON.stringify(result)
  },
  {
    name: 'my_tool_name',
    description: 'Descrição clara do que a ferramenta faz e QUANDO usar',
    schema: z.object({
      param1: z.string().describe('Descrição do parâmetro 1'),
      param2: z.number().optional().describe('Parâmetro opcional'),
    }),
  }
)
```

### System Prompt
```typescript
// prompts/system-prompt.ts
export const SYSTEM_PROMPT = `Você é [NOME], um assistente virtual que [PROPÓSITO].

## 🎯 SUA MISSÃO
[Descrição clara do objetivo]

## 🗣️ PERSONALIDADE
- [Característica 1]
- [Característica 2]
- Linguagem: [formal/informal/técnica]

## 🔧 SUAS FERRAMENTAS
1. **tool_name** - Descrição e quando usar
2. **other_tool** - Descrição e quando usar

## 📋 REGRAS
- SEMPRE: [regras obrigatórias]
- NUNCA: [proibições]

## 💬 FORMATO DE RESPOSTA
- Máximo X caracteres
- Usar emojis com moderação
- [Outras regras de formatação]
`
```

---

## 📱 INTEGRAÇÃO WHATSAPP

### Webhook Controller
```typescript
@Controller('webhook')
export class WhatsappController {
  // Verificação do webhook (GET)
  @Get()
  verifyWebhook(@Query() query: any) {
    const mode = query['hub.mode']
    const token = query['hub.verify_token']
    const challenge = query['hub.challenge']

    if (mode === 'subscribe' && token === this.verifyToken) {
      return challenge
    }
    throw new ForbiddenException('Invalid verification token')
  }

  // Receber mensagens (POST)
  @Post()
  async handleWebhook(@Body() body: any) {
    const entry = body.entry?.[0]
    const changes = entry?.changes?.[0]
    const message = changes?.value?.messages?.[0]

    if (message) {
      await this.processMessage(message)
    }

    return 'OK' // Sempre retornar 200
  }
}
```

### Enviar Mensagens
```typescript
// whatsapp.service.ts
async sendMessage(to: string, text: string): Promise<boolean> {
  await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { body: text },
  })
  return true
}

// Botões interativos (máx 3)
async sendInteractiveButtons(
  to: string,
  body: string,
  buttons: Array<{ id: string; title: string }>,
) {
  await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: body },
      action: {
        buttons: buttons.slice(0, 3).map(btn => ({
          type: 'reply',
          reply: { id: btn.id, title: btn.title.substring(0, 20) },
        })),
      },
    },
  })
}

// Indicador de digitando
async sendTypingIndicator(to: string) {
  await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'reaction',
    reaction: { message_id: '', emoji: '' }, // Marca como lido
  })
}
```

---

## 🗄️ SCHEMA PRISMA

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Sessões de conversa
model Session {
  id           String    @id @default(uuid())
  phoneNumber  String    @unique @map("phone_number")
  isActive     Boolean   @default(true) @map("is_active")
  lastActivity DateTime  @default(now()) @map("last_activity")
  metadata     Json?
  createdAt    DateTime  @default(now()) @map("created_at")
  updatedAt    DateTime  @updatedAt @map("updated_at")
  messages     Message[]
  @@map("sessions")
}

// Histórico de mensagens (opcional, pode usar só Redis)
model Message {
  id        String      @id @default(uuid())
  sessionId String      @map("session_id")
  role      MessageRole
  content   String
  metadata  Json?
  createdAt DateTime    @default(now()) @map("created_at")
  session   Session     @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  @@index([sessionId])
  @@map("messages")
}

enum MessageRole {
  user
  assistant
  system
  tool
}

// Preferências do usuário
model UserPreference {
  id          String   @id @default(uuid())
  phoneNumber String   @unique @map("phone_number")
  preferences Json?
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")
  @@map("user_preferences")
}

// FinOps - Tracking de custos
model TokenUsage {
  id           String   @id @default(uuid())
  sessionId    String?  @map("session_id")
  phoneNumber  String?  @map("phone_number")
  model        String
  inputTokens  Int      @map("input_tokens")
  outputTokens Int      @map("output_tokens")
  totalTokens  Int      @map("total_tokens")
  costUsd      Decimal  @map("cost_usd") @db.Decimal(10, 6)
  createdAt    DateTime @default(now()) @map("created_at")
  @@index([createdAt])
  @@map("token_usage")
}

// Logs de intent (analytics)
model IntentLog {
  id          String   @id @default(uuid())
  phoneNumber String?  @map("phone_number")
  userMessage String   @map("user_message")
  intent      String
  confidence  Decimal  @db.Decimal(3, 2)
  toolUsed    String?  @map("tool_used")
  success     Boolean
  createdAt   DateTime @default(now()) @map("created_at")
  @@index([intent])
  @@index([createdAt])
  @@map("intent_logs")
}
```

---

## 💰 SISTEMA FINOPS

### Pricing de Tokens
```typescript
// finops.service.ts
const PRICING = {
  'gpt-4': { input: 30.00, output: 60.00 },      // por 1M tokens
  'gpt-4o': { input: 2.50, output: 10.00 },
  'gpt-4o-mini': { input: 0.15, output: 0.60 },
  'gpt-3.5-turbo': { input: 0.50, output: 1.50 },
  default: { input: 5.00, output: 15.00 },
}

calculateCost(model: string, inputTokens: number, outputTokens: number): number {
  const pricing = PRICING[model] || PRICING.default
  return (inputTokens / 1_000_000) * pricing.input 
       + (outputTokens / 1_000_000) * pricing.output
}
```

### Tracking de Uso
```typescript
async trackTokenUsage(input: {
  phoneNumber: string
  model: string
  inputTokens: number
  outputTokens: number
}) {
  const cost = this.calculateCost(input.model, input.inputTokens, input.outputTokens)
  
  await this.prisma.tokenUsage.create({
    data: {
      ...input,
      totalTokens: input.inputTokens + input.outputTokens,
      costUsd: new Decimal(cost),
    },
  })
}
```

---

## 🔄 GERENCIAMENTO DE SESSÕES

### Redis para Histórico de Conversa
```typescript
// redis.service.ts
const CONVERSATION_TTL = 1800 // 30 minutos

async getConversationHistory(phoneNumber: string): Promise<Message[]> {
  const key = `conversation:${phoneNumber}`
  const data = await this.client.get(key)
  return data ? JSON.parse(data) : []
}

async addToConversationHistory(
  phoneNumber: string,
  message: { role: string; content: string },
  maxMessages = 20,
) {
  const key = `conversation:${phoneNumber}`
  const history = await this.getConversationHistory(phoneNumber)
  history.push(message)
  
  // Manter apenas últimas N mensagens
  const trimmed = history.slice(-maxMessages)
  await this.client.setEx(key, CONVERSATION_TTL, JSON.stringify(trimmed))
}
```

---

## 🚀 DEPLOY NO RAILWAY

### Serviços Necessários
1. **servidor** - NestJS app
2. **PostgreSQL** - Database
3. **Redis** - Cache/sessões

### Variáveis de Ambiente
```env
# App
NODE_ENV=production
PORT=3000

# Database (Railway gera automaticamente)
DATABASE_URL=postgresql://...

# Redis (Railway gera automaticamente)
REDIS_HOST=redis.railway.internal
REDIS_PORT=6379
REDIS_PASSWORD=...

# Azure OpenAI
AZURE_API_KEY=...
AZURE_API_BASE=https://instance.openai.azure.com
AZURE_API_VERSION=2024-02-15-preview
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4

# WhatsApp
WHATSAPP_API_URL=https://graph.facebook.com/v18.0
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_VERIFY_TOKEN=seu_token_secreto

# FinOps
FINOPS_ENABLED=true
FINOPS_DAILY_BUDGET_USD=100
```

### Comandos de Deploy
```bash
# Login
railway login

# Criar projeto
railway init

# Adicionar serviços
railway add  # PostgreSQL
railway add  # Redis

# Fazer deploy
railway up

# Gerar domínio
railway domain
```

---

## ✅ CHECKLIST DE NOVO PROJETO

### 1. Setup Inicial
- [ ] Criar projeto NestJS: `nest new projeto`
- [ ] Configurar TypeScript com SWC
- [ ] Instalar dependências principais
- [ ] Configurar Prisma com PostgreSQL
- [ ] Configurar Redis client

### 2. Módulos Core
- [ ] DatabaseModule (Prisma)
- [ ] RedisModule
- [ ] ConfigModule
- [ ] HealthModule

### 3. WhatsApp Integration
- [ ] Criar app no Meta for Developers
- [ ] Configurar WhatsApp Business API
- [ ] Implementar webhook (GET/POST)
- [ ] Implementar envio de mensagens
- [ ] Testar com ngrok local

### 4. Agente de IA
- [ ] Configurar Azure OpenAI ou OpenAI
- [ ] Criar system prompt
- [ ] Definir tools necessárias
- [ ] Implementar LangGraph agent
- [ ] Integrar com WhatsApp

### 5. Features Adicionais
- [ ] FinOps (tracking de custos)
- [ ] Sessões e histórico
- [ ] Preferências de usuário
- [ ] Sistema de alertas/notificações

### 6. Deploy
- [ ] Configurar Railway
- [ ] Adicionar PostgreSQL e Redis
- [ ] Configurar variáveis de ambiente
- [ ] Gerar domínio público
- [ ] Configurar webhook no Meta

---

## 📚 DEPENDÊNCIAS PRINCIPAIS

```json
{
  "dependencies": {
    "@langchain/core": "^0.3.x",
    "@langchain/langgraph": "^0.2.x",
    "@langchain/openai": "^0.3.x",
    "@nestjs/common": "^10.x",
    "@nestjs/config": "^3.x",
    "@nestjs/core": "^10.x",
    "@nestjs/platform-express": "^10.x",
    "@nestjs/schedule": "^4.x",
    "@prisma/client": "^5.x",
    "axios": "^1.x",
    "redis": "^4.x",
    "zod": "^3.x"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.x",
    "@swc/cli": "^0.5.x",
    "@swc/core": "^1.x",
    "prisma": "^5.x",
    "typescript": "^5.x"
  }
}
```

---

## 🎨 BOAS PRÁTICAS

### Respostas do Bot
- Máximo 800 caracteres por mensagem
- 1-2 emojis no máximo
- Linguagem consistente com a persona
- Sempre terminar com engajamento (pergunta/sugestão)

### Performance
- Usar Redis para dados temporários
- PostgreSQL só para dados persistentes
- Limitar histórico de conversa (últimas 20 mensagens)
- Implementar rate limiting por usuário

### Segurança
- Validar verify_token no webhook
- Sanitizar inputs do usuário
- Não expor dados sensíveis em logs
- Usar variáveis de ambiente para secrets

### Monitoramento
- Health check endpoint
- Logs estruturados
- Tracking de custos (FinOps)
- Analytics de uso (intents, erros)
```

---

**Copie o conteúdo entre os backticks triplos para seu arquivo `.cursorrules`**

