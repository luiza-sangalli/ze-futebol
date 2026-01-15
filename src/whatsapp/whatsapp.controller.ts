import { Controller, Get, Post, Body, Query, Logger, HttpCode, HttpStatus } from '@nestjs/common'
import { WhatsappService } from './whatsapp.service'
import { ConfigService } from '@nestjs/config'
import { SessionService } from '../session/session.service'

interface WebhookBody {
  object: string
  entry: Array<{
    id: string
    changes: Array<{
      value: {
        messaging_product: string
        metadata: {
          display_phone_number: string
          phone_number_id: string
        }
        contacts?: Array<{
          profile: { name: string }
          wa_id: string
        }>
        messages?: Array<{
          from: string
          id: string
          timestamp: string
          type: string
          text?: { body: string }
          interactive?: {
            type: 'button_reply' | 'list_reply'
            button_reply?: { id: string; title: string }
            list_reply?: { id: string; title: string; description?: string }
          }
          button?: {
            text: string
            payload: string
          }
        }>
        statuses?: Array<{
          id: string
          status: string
          timestamp: string
          recipient_id: string
        }>
      }
      field: string
    }>
  }>
}

// Mapeamento de IDs de botões para mensagens
const BUTTON_ACTIONS: Record<string, string> = {
  // Quick menu
  'menu_tabela': 'Tabela do Brasileirão',
  'menu_jogos': 'Que jogos tem hoje?',
  'menu_quiz': 'Bora de quiz!',
  
  // Extended menu
  'opt_tabela_br': 'Tabela do Brasileirão',
  'opt_artilheiros': 'Artilheiros do Brasileirão',
  'opt_rodada': 'Jogos da rodada do Brasileirão',
  'opt_meu_time': 'Como tá meu time?',
  'opt_escudo': 'Escudo do meu time',
  'opt_quiz': 'Quero jogar quiz',
  'opt_ao_vivo': 'Jogos ao vivo agora',
  
  // Alert buttons (from game notifications)
  'alert_escalacao': 'Qual a escalação do jogo?',
  'alert_tabela': 'Como tá a tabela do campeonato?',
  'alert_ativar': 'Ativar alertas de jogos',
  'alert_desativar': 'Desativar alertas',
  
  // Onboarding carousel reply buttons
  'escolher_time': 'Quero escolher meu time do coração',
  'ativar_alertas': 'Quero ativar alertas de jogos',
  'jogar_quiz': 'Quero jogar o quiz de futebol',
  
  // ===== CONTEXTUAL FOLLOW-UP BUTTONS =====
  
  // Após salvar time favorito
  'ctx_ver_jogos': 'Próximos jogos do meu time',
  'ctx_ver_tabela': 'Posição do meu time na tabela',
  'ctx_ativar_alertas': 'Ativar alertas do meu time',
  
  // Após mostrar tabela
  'ctx_artilheiros': 'Artilheiros do campeonato',
  'ctx_rodada': 'Jogos da rodada',
  'ctx_zona_rebaixamento': 'Zona de rebaixamento',
  'ctx_g4': 'G4 - Libertadores',
  
  // Após mostrar jogos
  'ctx_ao_vivo': 'Jogos ao vivo agora',
  'ctx_ontem': 'Resultados de ontem',
  'ctx_amanha': 'Jogos de amanhã',
  
  // Quiz follow-up
  'ctx_proxima': 'Próxima pergunta',
  'ctx_placar_quiz': 'Ver meu placar',
  'ctx_encerrar_quiz': 'Encerrar quiz',
  
  // Geral
  'ctx_outro_time': 'Ver outro time',
  'ctx_mais_opcoes': 'Mais opções',
}

@Controller('webhook')
export class WhatsappController {
  private readonly logger = new Logger(WhatsappController.name)
  private readonly processedMessages = new Set<string>() // Deduplicação simples

  constructor(
    private readonly whatsappService: WhatsappService,
    private readonly configService: ConfigService,
    private readonly sessionService: SessionService,
  ) {}

  /**
   * Webhook verification (GET)
   * Meta envia esta requisição para verificar o webhook
   */
  @Get()
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ): string {
    this.logger.log(`🔐 Webhook verification request received`)
    
    const verifyToken = this.configService.get<string>('whatsapp.verifyToken')

    if (mode === 'subscribe' && token === verifyToken) {
      this.logger.log('✅ Webhook verified successfully')
      return challenge
    }

    this.logger.warn('❌ Webhook verification failed')
    return 'Verification failed'
  }

  /**
   * Webhook messages (POST)
   * Recebe mensagens e eventos do WhatsApp
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  async handleWebhook(@Body() body: WebhookBody): Promise<string> {
    // Respond immediately to avoid timeout
    this.processWebhookAsync(body)
    return 'EVENT_RECEIVED'
  }

  /**
   * Process webhook asynchronously
   */
  private async processWebhookAsync(body: WebhookBody): Promise<void> {
    try {
      if (body.object !== 'whatsapp_business_account') {
        this.logger.debug('Ignoring non-WhatsApp event')
        return
      }

      for (const entry of body.entry) {
        for (const change of entry.changes) {
          const { value } = change

          // Process incoming messages
          if (value.messages && value.messages.length > 0) {
            for (const message of value.messages) {
              await this.handleIncomingMessage(message, value.contacts?.[0])
            }
          }

          // Log status updates
          if (value.statuses && value.statuses.length > 0) {
            for (const status of value.statuses) {
              this.logger.debug(`📨 Message ${status.id} status: ${status.status}`)
            }
          }
        }
      }
    } catch (error) {
      this.logger.error('Error processing webhook:', error)
    }
  }

  /**
   * Handle incoming message
   */
  private async handleIncomingMessage(
    message: {
      from: string
      id: string
      timestamp: string
      type: string
      text?: { body: string }
      interactive?: {
        type: 'button_reply' | 'list_reply'
        button_reply?: { id: string; title: string }
        list_reply?: { id: string; title: string; description?: string }
      }
      button?: {
        text: string
        payload: string
      }
    },
    contact?: { profile: { name: string }; wa_id: string },
  ): Promise<void> {
    const phoneNumber = message.from
    const messageId = message.id
    const userName = contact?.profile?.name || 'Usuário'

    // Deduplicação: ignora mensagens já processadas
    if (this.processedMessages.has(messageId)) {
      this.logger.debug(`⏭️ Skipping duplicate message: ${messageId}`)
      return
    }
    this.processedMessages.add(messageId)

    // Limpa mensagens antigas (mantém últimas 1000)
    if (this.processedMessages.size > 1000) {
      const toDelete = Array.from(this.processedMessages).slice(0, 500)
      toDelete.forEach(id => this.processedMessages.delete(id))
    }

    this.logger.log(`📩 Message from ${userName} (${phoneNumber}): ${message.type}`)

    // 1. Mark as read + show typing indicator immediately
    await this.whatsappService.markAsReadAndTyping(messageId)

    // 🎠 Check if this is user's FIRST interaction - send onboarding carousel
    const isFirstTime = await this.sessionService.isFirstInteraction(phoneNumber)
    if (isFirstTime) {
      this.logger.log(`🎉 First interaction for ${phoneNumber} - sending onboarding carousel!`)
      await this.whatsappService.sendOnboardingCarousel(phoneNumber, userName)
      await this.sessionService.markOnboardingCompleted(phoneNumber)
      return // Don't process the message, just send the carousel
    }

    // Extract user message based on type
    let userMessage: string | null = null

    if (message.type === 'text' && message.text?.body) {
      userMessage = message.text.body
    } else if (message.type === 'interactive' && message.interactive) {
      // Handle interactive button/list clicks
      const buttonId = message.interactive.button_reply?.id || message.interactive.list_reply?.id
      if (buttonId && BUTTON_ACTIONS[buttonId]) {
        userMessage = BUTTON_ACTIONS[buttonId]
        this.logger.log(`🔘 Interactive button clicked: ${buttonId} -> "${userMessage}"`)
      }
    } else if (message.type === 'button' && message.button) {
      // Handle quick_reply button from carousel templates
      const payload = message.button.payload
      if (payload && BUTTON_ACTIONS[payload]) {
        userMessage = BUTTON_ACTIONS[payload]
        this.logger.log(`🎠 Carousel button clicked: ${payload} -> "${userMessage}"`)
      }
    }

    // Check if we have a valid message to process
    if (!userMessage) {
      await this.whatsappService.sendMessage(
        phoneNumber,
        'Por enquanto só consigo entender mensagens de texto! 📝 Manda aí o que você quer saber sobre futebol!',
      )
      return
    }

    try {
      // 2. Process with AI Agent (typing indicator is already showing)
      const response = await this.whatsappService.processMessage(
        phoneNumber,
        userMessage,
        userName,
      )

      // 3. Send response - conversacional, sem botões automáticos
      // Botões só vêm do onboarding (carousel) ou quando o agente explicitamente retorna
      if (response.buttons && response.buttons.length > 0) {
        // Send as interactive buttons (only when explicitly requested by agent)
        await this.whatsappService.sendInteractiveButtons(
          phoneNumber,
          response.text,
          response.buttons,
        )
      } else {
        // Send as regular text - mais conversacional
        await this.whatsappService.sendMessage(phoneNumber, response.text)
      }

      // 4. Send Zé Delivery carousel if requested
      if (response.showZeCarousel) {
        await this.whatsappService.sendZeDeliveryPromo(phoneNumber)
      }

      // 5. Send escudos as stickers if any
      if (response.images && response.images.length > 0) {
        for (const image of response.images) {
          // Extract original URL from the converted URL for sticker
          const originalUrl = this.extractOriginalUrl(image.url)
          if (originalUrl) {
            await this.whatsappService.sendTeamBadgeAsSticker(phoneNumber, originalUrl)
          } else {
            await this.whatsappService.sendImage(phoneNumber, image.url, image.caption)
          }
        }
      }
    } catch (error) {
      this.logger.error(`Error processing message from ${phoneNumber}:`, error)
      await this.whatsappService.sendMessage(
        phoneNumber,
        'Opa, deu uma treta aqui! 😅 Tenta de novo em alguns segundos, beleza?',
      )
    }
  }

  /**
   * Extract original URL from weserv.nl converted URL
   */
  private extractOriginalUrl(convertedUrl: string): string | null {
    try {
      if (convertedUrl.includes('images.weserv.nl')) {
        const url = new URL(convertedUrl)
        const originalUrl = url.searchParams.get('url')
        return originalUrl ? decodeURIComponent(originalUrl) : null
      }
      // If it's a direct API Futebol URL
      if (convertedUrl.includes('cdn.api-futebol.com.br')) {
        return convertedUrl
      }
      return null
    } catch {
      return null
    }
  }

  /**
   * Test endpoint to send carousel (for development only)
   * Usage: GET /webhook/test-carousel?phone=5511999999999
   */
  @Get('test-carousel')
  async testCarousel(@Query('phone') phone: string) {
    if (!phone) {
      return { error: 'Missing phone parameter. Usage: /webhook/test-carousel?phone=5511999999999' }
    }

    this.logger.log(`🧪 Testing carousel to ${phone}`)
    
    const success = await this.whatsappService.sendZeDeliveryPromo(phone)
    
    return {
      success,
      message: success ? 'Carrossel enviado!' : 'Falha ao enviar carrossel',
      phone,
    }
  }

  /**
   * Test endpoint to send quick menu (for development only)
   * Usage: GET /webhook/test-menu?phone=5511999999999
   */
  @Get('test-menu')
  async testMenu(@Query('phone') phone: string) {
    if (!phone) {
      return { error: 'Missing phone parameter. Usage: /webhook/test-menu?phone=5511999999999' }
    }

    this.logger.log(`🧪 Testing menu to ${phone}`)
    
    const success = await this.whatsappService.sendQuickMenu(phone, 'Teste do menu com imagem!')
    
    return {
      success,
      message: success ? 'Menu enviado!' : 'Falha ao enviar menu',
      phone,
    }
  }

  /**
   * Test endpoint to send onboarding carousel (for development only)
   * Usage: GET /webhook/test-onboarding?phone=5511999999999&name=Luiza
   */
  @Get('test-onboarding')
  async testOnboarding(
    @Query('phone') phone: string,
    @Query('name') name: string,
  ) {
    if (!phone) {
      return { error: 'Missing phone parameter. Usage: /webhook/test-onboarding?phone=5511999999999&name=Luiza' }
    }

    this.logger.log(`🧪 Testing onboarding carousel to ${phone}`)
    
    const success = await this.whatsappService.sendOnboardingCarousel(phone, name || 'Amigo')
    
    return {
      success,
      message: success ? 'Onboarding carousel enviado!' : 'Falha ao enviar onboarding',
      phone,
      name: name || 'Amigo',
    }
  }
}
