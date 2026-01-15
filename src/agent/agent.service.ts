import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AzureChatOpenAI } from '@langchain/openai'
import { HumanMessage, AIMessage, SystemMessage, BaseMessage } from '@langchain/core/messages'
import { StateGraph, END, START, Annotation } from '@langchain/langgraph'
import { ToolNode } from '@langchain/langgraph/prebuilt'
import { ToolsService } from '../tools/tools.service'
import { FinopsService } from '../finops/finops.service'
import { SessionService } from '../session/session.service'
import { SYSTEM_PROMPT } from './prompts/system-prompt'

// =============================================
// STATE DEFINITION
// =============================================

const AgentState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
  }),
  phoneNumber: Annotation<string>(),
  userName: Annotation<string>(),
  sessionId: Annotation<string>(),
})

type AgentStateType = typeof AgentState.State

interface ProcessMessageInput {
  phoneNumber: string
  userName: string
  message: string
  history: Array<{ role: string; content: string }>
  sessionId: string
}

export interface AgentResult {
  text: string
  showZeCarousel?: boolean
}

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name)
  private model: AzureChatOpenAI
  private graph: ReturnType<typeof StateGraph.prototype.compile> | null = null

  constructor(
    private readonly configService: ConfigService,
    private readonly toolsService: ToolsService,
    private readonly finopsService: FinopsService,
    private readonly sessionService: SessionService,
  ) {
    this.initializeModel()
  }

  /**
   * Initialize Azure OpenAI model
   */
  private initializeModel() {
    const azureConfig = this.configService.get('azure')

    // Extract instance name from base URL
    // https://bees-dtc-sweden-central-openai.openai.azure.com -> bees-dtc-sweden-central-openai
    const instanceName = this.extractInstanceName(azureConfig.apiBase || azureConfig.endpoint)

    this.model = new AzureChatOpenAI({
      azureOpenAIApiKey: azureConfig.apiKey,
      azureOpenAIApiInstanceName: instanceName,
      azureOpenAIApiDeploymentName: azureConfig.deploymentName,
      azureOpenAIApiVersion: azureConfig.apiVersion,
      temperature: 0.7,
      maxTokens: 1024,
    })

    this.logger.log(`✅ Azure OpenAI initialized (deployment: ${azureConfig.deploymentName})`)
  }

  private extractInstanceName(url: string): string {
    if (!url) return ''
    const match = url.match(/https:\/\/([^.]+)\.openai\.azure\.com/)
    return match ? match[1] : url
  }

  /**
   * Build the LangGraph ReAct Agent
   * 
   * Flow:
   *   START -> agent -> [tools | END]
   *                        |
   *                        v
   *                      agent -> [tools | END]
   *                        ...
   */
  private async buildGraph() {
    if (this.graph) return this.graph

    const tools = this.toolsService.getAllTools()
    const modelWithTools = this.model.bindTools(tools)

    // Router function: decide if we need tools or can respond directly
    const shouldContinue = (state: AgentStateType): 'tools' | typeof END => {
      const lastMessage = state.messages[state.messages.length - 1]
      
      // If the LLM made a tool call, route to tools node
      if (lastMessage && 'tool_calls' in lastMessage) {
        const aiMessage = lastMessage as AIMessage
        if (aiMessage.tool_calls && aiMessage.tool_calls.length > 0) {
          return 'tools'
        }
      }
      
      // Otherwise, we're done
      return END
    }

    // Agent node: calls the LLM
    const agentNode = async (state: AgentStateType) => {
      this.logger.debug('🤖 Agent node processing...')
      
      const response = await modelWithTools.invoke(state.messages)
      
      // Track token usage for FinOps
      if (response.usage_metadata) {
        await this.finopsService.trackTokenUsage({
          sessionId: state.sessionId,
          phoneNumber: state.phoneNumber,
          model: this.configService.get('azure.deploymentName') || 'gpt-5-chat',
          inputTokens: response.usage_metadata.input_tokens || 0,
          outputTokens: response.usage_metadata.output_tokens || 0,
        })
      }
      
      return { messages: [response] }
    }

    // Tool node: executes the selected tool
    const toolNode = new ToolNode(tools)

    // Build the graph
    const workflow = new StateGraph(AgentState)
      .addNode('agent', agentNode)
      .addNode('tools', toolNode)
      .addEdge(START, 'agent')
      .addConditionalEdges('agent', shouldContinue)
      .addEdge('tools', 'agent')  // After tools, go back to agent

    this.graph = workflow.compile()
    this.logger.log('✅ LangGraph ReAct agent compiled')

    return this.graph
  }

  /**
   * Process a message from the user
   */
  async processMessage(input: ProcessMessageInput): Promise<AgentResult> {
    const { phoneNumber, userName, message, history, sessionId } = input
    const startTime = Date.now()

    try {
      this.logger.log(`📨 Processing message from ${phoneNumber}: "${message.substring(0, 50)}..."`)
      
      // Set current user context for tools (needed for saving preferences)
      this.toolsService.setCurrentUser(phoneNumber)
      
      const graph = await this.buildGraph()

      // Build messages array with context
      // Adiciona data atual ao prompt
      const hoje = new Date()
      const dataAtual = hoje.toLocaleDateString('pt-BR', { 
        weekday: 'long', 
        day: '2-digit', 
        month: 'long', 
        year: 'numeric' 
      })
      
      // Get user's favorite team for personalization
      const favoriteTeam = await this.sessionService.getFavoriteTeam(phoneNumber)
      const favoriteTeamContext = favoriteTeam 
        ? `\n\n## ❤️ TIME DO CORAÇÃO DO USUÁRIO\nO time favorito do ${userName} é o **${favoriteTeam}**! Use isso para personalizar:\n- Quando falar do ${favoriteTeam}, seja mais entusiasmado\n- Na saudação, mencione o time: "E aí, bora ver como tá seu ${favoriteTeam}?"\n- Sugira ver jogos/resultados do ${favoriteTeam}\n- Use "seu ${favoriteTeam}" ou "seu time" nas conversas`
        : `\n\n## ❤️ TIME DO CORAÇÃO - NÃO SALVO AINDA!\nO usuário ${userName} ainda NÃO tem time favorito salvo.\n\n🚨 NA PRIMEIRA MENSAGEM (Oi, Olá, etc), PERGUNTE O TIME:\n"E aí, ${userName}! Sou o Zé Resenha, seu parceiro de futebol! Pra começar, qual seu time do coração? ⚽"\n\nQuando ele responder o time, USE a ferramenta salvar_time_favorito!`
      
      const promptComContexto = SYSTEM_PROMPT
        .replace('{userName}', userName)
        .replace('{dataAtual}', dataAtual)
        + favoriteTeamContext
      
      const messages: BaseMessage[] = [
        new SystemMessage(promptComContexto),
      ]

      // Add conversation history (last 10 messages for context)
      const recentHistory = history.slice(-10)
      for (const msg of recentHistory) {
        if (msg.role === 'user') {
          messages.push(new HumanMessage(msg.content))
        } else if (msg.role === 'assistant') {
          messages.push(new AIMessage(msg.content))
        }
      }

      // Add current user message
      messages.push(new HumanMessage(message))

      // Invoke the graph
      const result = await graph.invoke({
        messages,
        phoneNumber,
        userName,
        sessionId,
      })

      // Extract the final response
      const lastMessage = result.messages[result.messages.length - 1]
      let response: string

      if (typeof lastMessage.content === 'string') {
        response = lastMessage.content
      } else if (Array.isArray(lastMessage.content)) {
        // Handle content blocks (text, tool_use, etc)
        response = lastMessage.content
          .filter((block: any) => block.type === 'text')
          .map((block: any) => block.text)
          .join('\n')
      } else {
        response = JSON.stringify(lastMessage.content)
      }

      // Ensure response is not empty
      if (!response || response.trim() === '') {
        response = 'Opa, algo deu errado aqui! 😅 Pode repetir a pergunta?'
      }

      const duration = Date.now() - startTime
      this.logger.log(`⚡ Response generated in ${duration}ms`)

      // Log intent for analytics
      await this.logIntent(message, response, sessionId, phoneNumber)

      // Check for special tool flags in messages (look for tool responses)
      let showZeCarousel = false
      for (const msg of result.messages) {
        if (msg.content && typeof msg.content === 'string') {
          try {
            // Tool results are often JSON strings
            if (msg.content.includes('show_ze_carousel')) {
              const parsed = JSON.parse(msg.content)
              if (parsed.show_ze_carousel === true) {
                showZeCarousel = true
                break
              }
            }
          } catch {
            // Not JSON, skip
          }
        }
      }

      return { text: response, showZeCarousel }
    } catch (error: any) {
      this.logger.error('Error processing message:', error)
      
      // Return friendly error message
      return { text: 'Opa, craque! Tive um probleminha técnico aqui. 😅 Tenta de novo em alguns segundos!' }
    }
  }

  /**
   * Log intent for analytics
   */
  private async logIntent(
    userMessage: string,
    response: string,
    sessionId: string,
    phoneNumber: string,
  ): Promise<void> {
    try {
      // Simple intent classification based on keywords
      let intent = 'chat_casual'
      const msg = userMessage.toLowerCase()

      if (msg.includes('tabela') || msg.includes('classificação') || msg.includes('posição')) {
        intent = 'tabela'
      } else if (msg.includes('quando joga') || msg.includes('próximo jogo') || msg.includes('agenda')) {
        intent = 'proximos_jogos'
      } else if (msg.includes('ao vivo') || msg.includes('agora') || msg.includes('placar')) {
        intent = 'ao_vivo'
      } else if (msg.includes('artilheiro') || msg.includes('goleador')) {
        intent = 'artilharia'
      } else if (msg.includes('como foi') || msg.includes('resultado') || msg.includes('últimos jogos')) {
        intent = 'resultados'
      } else if (msg.includes('escalação') || msg.includes('quem joga')) {
        intent = 'escalacao'
      } else if (msg.includes('campeonato') || msg.includes('competição')) {
        intent = 'campeonatos'
      }

      await this.finopsService.logIntent({
        sessionId,
        phoneNumber,
        userMessage,
        intent,
        confidence: 0.8,
        success: !response.includes('probleminha') && !response.includes('não consegui'),
      })
    } catch (error) {
      // Don't fail the main flow for logging errors
      this.logger.warn('Failed to log intent:', error)
    }
  }
}
