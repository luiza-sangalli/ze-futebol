import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import axios, { AxiosInstance } from 'axios'
import sharp from 'sharp'
import { AgentService } from '../agent/agent.service'
import { SessionService } from '../session/session.service'
import { RedisService } from '../redis/redis.service'

export interface AgentResponse {
  text: string
  images?: Array<{ url: string; caption?: string }>
  buttons?: Array<{ id: string; title: string }> // Só do onboarding ou agente explícito
  showZeCarousel?: boolean
}

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name)
  private readonly httpClient: AxiosInstance
  private readonly phoneNumberId: string

  constructor(
    private readonly configService: ConfigService,
    private readonly agentService: AgentService,
    private readonly sessionService: SessionService,
    private readonly redisService: RedisService,
  ) {
    const apiUrl = this.configService.get<string>('whatsapp.apiUrl')
    const accessToken = this.configService.get<string>('whatsapp.accessToken')
    this.phoneNumberId = this.configService.get<string>('whatsapp.phoneNumberId') || ''

    this.httpClient = axios.create({
      baseURL: apiUrl,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    })
  }

  /**
   * Process incoming message with AI Agent
   * Returns text + optional images
   */
  async processMessage(
    phoneNumber: string,
    message: string,
    userName: string,
  ): Promise<AgentResponse> {
    this.logger.log(`🤖 Processing message from ${phoneNumber}`)

    // Check rate limit
    const canProceed = await this.redisService.checkRateLimit(
      phoneNumber,
      10, // max 10 requests
      60000, // per minute
    )

    if (!canProceed) {
      return {
        text: 'Calma aí, craque! 😅 Você tá mandando mensagens muito rápido. Espera uns segundos e tenta de novo!',
      }
    }

    // Get or create session
    const session = await this.sessionService.getOrCreateSession(phoneNumber)

    // Get conversation history from Redis
    const history = await this.redisService.getConversationHistory(phoneNumber)

    // Add user message to history
    await this.redisService.addToConversationHistory(phoneNumber, {
      role: 'user',
      content: message,
    })

    // Process with Agent
    const agentResult = await this.agentService.processMessage({
      phoneNumber,
      userName,
      message,
      history,
      sessionId: session.id,
    })

    // Extract images from response (look for escudo URLs)
    const images = this.extractImageUrls(agentResult.text)
    
    // Remove escudo URLs (they are sent as stickers separately)
    const cleanText = this.removeEscudoUrls(agentResult.text)

    // Add assistant response to history
    await this.redisService.addToConversationHistory(phoneNumber, {
      role: 'assistant',
      content: cleanText,
    })

    // Update session activity
    await this.sessionService.updateSessionActivity(session.id)

    // Conversa mais natural - sem botões automáticos
    // Botões só aparecem no onboarding (carousel inicial) ou quando explicitamente solicitado
    
    return {
      text: cleanText,
      images,
      // Removido: suggestedButtons - deixa a conversa mais natural
      // Removido: showQuickMenu - o agente responde de forma conversacional
      showZeCarousel: agentResult.showZeCarousel,
    }
  }

  // Funções de botões contextuais removidas - conversa agora é mais natural
  // Botões só aparecem no onboarding (carousel) quando usuário clica

  /**
   * Extract image URLs from response text (escudos from API Futebol)
   * Now looks for URLs in tool response data, not in the text shown to user
   */
  private extractImageUrls(text: string): Array<{ url: string; caption?: string }> {
    const images: Array<{ url: string; caption?: string }> = []
    
    // Look for API Futebol escudo URLs (these come from tool data)
    const escudoRegex = /https:\/\/cdn\.api-futebol\.com\.br\/times\/escudos\/[^\s"',}\]]+/g
    const matches = text.match(escudoRegex) || []
    
    for (const url of matches) {
      images.push({ url })
    }
    
    return images
  }

  /**
   * Remove escudo URLs from text (we send them as stickers separately)
   */
  private removeEscudoUrls(text: string): string {
    return text
      .replace(/https:\/\/cdn\.api-futebol\.com\.br\/times\/escudos\/[^\s"',}\]]+/g, '')
      .trim()
  }

  /**
   * Send message via WhatsApp
   */
  async sendMessage(to: string, message: string): Promise<boolean> {
    try {
      // Split long messages (WhatsApp limit is 4096 chars)
      const messages = this.splitMessage(message, 4000)

      for (const msg of messages) {
        await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'text',
          text: {
            preview_url: false,
            body: msg,
          },
        })

        // Small delay between messages
        if (messages.length > 1) {
          await new Promise((resolve) => setTimeout(resolve, 500))
        }
      }

      this.logger.log(`✅ Message sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send message to ${to}:`, error.response?.data || error.message)
      return false
    }
  }

  /**
   * Mark message as read and show typing indicator
   * This shows the blue checkmarks and "typing..." to the user
   */
  async markAsReadAndTyping(messageId: string): Promise<void> {
    try {
      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: messageId,
        typing_indicator: {
          type: 'text',
        },
      })
      this.logger.debug(`✓✓ Message ${messageId} marked as read + typing indicator`)
    } catch (error: any) {
      this.logger.warn(`Failed to mark as read: ${error.response?.data?.error?.message || error.message}`)
    }
  }

  /**
   * Mark message as read only (blue checkmarks)
   */
  async markAsRead(messageId: string): Promise<void> {
    try {
      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: messageId,
      })
      this.logger.debug(`✓✓ Message ${messageId} marked as read`)
    } catch (error: any) {
      this.logger.warn(`Failed to mark as read: ${error.response?.data?.error?.message || error.message}`)
    }
  }

  /**
   * Show typing indicator only (without marking as read)
   * Typing indicator dismisses after 25 seconds or when you respond
   */
  async showTypingIndicator(messageId: string): Promise<void> {
    try {
      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: messageId,
        typing_indicator: {
          type: 'text',
        },
      })
      this.logger.debug(`⌨️ Typing indicator shown for ${messageId}`)
    } catch (error: any) {
      // Ignore errors - typing indicator is not critical
      this.logger.debug(`Typing indicator failed: ${error.message}`)
    }
  }

  /**
   * Send image message
   */
  async sendImage(to: string, imageUrl: string, caption?: string): Promise<boolean> {
    try {
      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'image',
        image: {
          link: imageUrl,
          caption: caption || '',
        },
      })

      this.logger.log(`🖼️ Image sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send image to ${to}:`, error.response?.data || error.message)
      return false
    }
  }

  /**
   * Send sticker message (WebP format, max 100KB static / 500KB animated)
   */
  async sendSticker(to: string, stickerUrl: string): Promise<boolean> {
    try {
      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'sticker',
        sticker: {
          link: stickerUrl,
        },
      })

      this.logger.log(`🎨 Sticker sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send sticker to ${to}:`, error.response?.data || error.message)
      // Fallback to image if sticker fails
      return false
    }
  }

  /**
   * Send team badge as STICKER (escudo)
   * Downloads SVG, converts to WebP, uploads to WhatsApp, sends as sticker
   */
  async sendTeamBadgeAsSticker(to: string, badgeUrl: string): Promise<boolean> {
    try {
      this.logger.debug(`🛡️ Converting badge to sticker: ${badgeUrl}`)

      // 1. Download SVG
      const response = await axios.get(badgeUrl, { responseType: 'arraybuffer' })
      const svgBuffer = Buffer.from(response.data)

      // 2. Convert SVG to WebP (sticker format) - 512x512, under 100KB
      const webpBuffer = await sharp(svgBuffer)
        .resize(512, 512, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
        .webp({ quality: 80 })
        .toBuffer()

      this.logger.debug(`📦 WebP size: ${(webpBuffer.length / 1024).toFixed(1)}KB`)

      // 3. Upload to WhatsApp Media API
      const FormData = (await import('form-data')).default
      const formData = new FormData()
      formData.append('file', webpBuffer, { filename: 'escudo.webp', contentType: 'image/webp' })
      formData.append('messaging_product', 'whatsapp')

      const uploadResponse = await this.httpClient.post(
        `/${this.phoneNumberId}/media`,
        formData,
        { headers: formData.getHeaders() }
      )

      const mediaId = uploadResponse.data.id
      this.logger.debug(`📤 Media uploaded: ${mediaId}`)

      // 4. Send as STICKER using media_id
      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'sticker',
        sticker: {
          id: mediaId,
        },
      })

      this.logger.log(`🎨 Sticker sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send sticker: ${error.message}`)
      // Fallback: try as image
      return this.sendBadgeAsImage(to, badgeUrl)
    }
  }

  /**
   * Fallback: Send badge as image if sticker fails
   */
  private async sendBadgeAsImage(to: string, badgeUrl: string): Promise<boolean> {
    try {
      const response = await axios.get(badgeUrl, { responseType: 'arraybuffer' })
      const svgBuffer = Buffer.from(response.data)

      const pngBuffer = await sharp(svgBuffer)
        .resize(512, 512, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
        .png()
        .toBuffer()

      const FormData = (await import('form-data')).default
      const formData = new FormData()
      formData.append('file', pngBuffer, { filename: 'escudo.png', contentType: 'image/png' })
      formData.append('messaging_product', 'whatsapp')

      const uploadResponse = await this.httpClient.post(
        `/${this.phoneNumberId}/media`,
        formData,
        { headers: formData.getHeaders() }
      )

      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'image',
        image: { id: uploadResponse.data.id },
      })

      this.logger.log(`🖼️ Badge sent as image to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send badge as image: ${error.message}`)
      return false
    }
  }

  /**
   * Send template message
   */
  async sendTemplateMessage(
    to: string,
    templateName: string,
    languageCode = 'pt_BR',
    components?: any[],
  ): Promise<boolean> {
    try {
      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'template',
        template: {
          name: templateName,
          language: {
            code: languageCode,
          },
          components,
        },
      })

      this.logger.log(`✅ Template message sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send template to ${to}:`, error.response?.data || error.message)
      return false
    }
  }

  // =============================================
  // INTERACTIVE MESSAGES (BUTTONS)
  // =============================================

  /**
   * Send interactive message with reply buttons (max 3 buttons)
   * Buttons appear as clickable options for the user
   */
  async sendInteractiveButtons(
    to: string,
    body: string,
    buttons: Array<{ id: string; title: string }>,
    header?: string,
    footer?: string,
  ): Promise<boolean> {
    try {
      // WhatsApp allows max 3 buttons
      const limitedButtons = buttons.slice(0, 3)

      const interactive: any = {
        type: 'button',
        body: { text: body },
        action: {
          buttons: limitedButtons.map((btn) => ({
            type: 'reply',
            reply: {
              id: btn.id,
              title: btn.title.substring(0, 20), // Max 20 chars per button
            },
          })),
        },
      }

      if (header) {
        interactive.header = { type: 'text', text: header }
      }

      if (footer) {
        interactive.footer = { text: footer }
      }

      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'interactive',
        interactive,
      })

      this.logger.log(`🔘 Interactive buttons sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send interactive buttons to ${to}:`, error.response?.data || error.message)
      return false
    }
  }

  /**
   * Send interactive list message (for more than 3 options)
   * Shows a button that opens a list of options
   */
  async sendInteractiveList(
    to: string,
    body: string,
    buttonText: string,
    sections: Array<{
      title: string
      rows: Array<{ id: string; title: string; description?: string }>
    }>,
    header?: string,
    footer?: string,
  ): Promise<boolean> {
    try {
      const interactive: any = {
        type: 'list',
        body: { text: body },
        action: {
          button: buttonText.substring(0, 20), // Max 20 chars
          sections: sections.map((section) => ({
            title: section.title.substring(0, 24), // Max 24 chars
            rows: section.rows.slice(0, 10).map((row) => ({
              id: row.id,
              title: row.title.substring(0, 24), // Max 24 chars
              description: row.description?.substring(0, 72), // Max 72 chars
            })),
          })),
        },
      }

      if (header) {
        interactive.header = { type: 'text', text: header }
      }

      if (footer) {
        interactive.footer = { text: footer }
      }

      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'interactive',
        interactive,
      })

      this.logger.log(`📋 Interactive list sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send interactive list to ${to}:`, error.response?.data || error.message)
      return false
    }
  }

  /**
   * Send interactive buttons with image header
   * More visually appealing than text-only buttons
   */
  async sendInteractiveButtonsWithImage(
    to: string,
    imageUrl: string,
    body: string,
    buttons: Array<{ id: string; title: string }>,
    footer?: string,
  ): Promise<boolean> {
    try {
      const limitedButtons = buttons.slice(0, 3)

      const interactive: any = {
        type: 'button',
        header: {
          type: 'image',
          image: { link: imageUrl },
        },
        body: { text: body },
        action: {
          buttons: limitedButtons.map((btn) => ({
            type: 'reply',
            reply: {
              id: btn.id,
              title: btn.title.substring(0, 20),
            },
          })),
        },
      }

      if (footer) {
        interactive.footer = { text: footer }
      }

      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'interactive',
        interactive,
      })

      this.logger.log(`🖼️ Interactive buttons with image sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send interactive buttons with image:`, error.response?.data || error.message)
      // Fallback to regular buttons
      return this.sendInteractiveButtons(to, body, buttons, undefined, footer)
    }
  }

  /**
   * Send quick menu with common options
   * Used for welcome message or after completing a task
   */
  async sendQuickMenu(to: string, message: string): Promise<boolean> {
    // URL da ilustração do Zé Futebol (configurável)
    const menuImageUrl = this.configService.get<string>('whatsapp.menuImageUrl')
    
    const buttons = [
      { id: 'menu_tabela', title: 'Ver Tabela' },
      { id: 'menu_jogos', title: 'Jogos Hoje' },
      { id: 'menu_quiz', title: 'Quiz' },
    ]
    
    // Se tiver imagem configurada, usa com imagem
    if (menuImageUrl) {
      return this.sendInteractiveButtonsWithImage(
        to,
        menuImageUrl,
        message,
        buttons,
        'Zé Resenha'
      )
    }
    
    // Fallback: botões sem imagem e sem emojis
    return this.sendInteractiveButtons(
      to,
      message,
      buttons,
      undefined,
      'Zé Resenha'
    )
  }

  /**
   * Send extended menu with more options (list format)
   */
  async sendExtendedMenu(to: string, message: string): Promise<boolean> {
    return this.sendInteractiveList(
      to,
      message,
      'Ver Opções',
      [
        {
          title: 'Campeonatos',
          rows: [
            { id: 'opt_tabela_br', title: 'Tabela Brasileirão', description: 'Classificação atual' },
            { id: 'opt_artilheiros', title: 'Artilheiros', description: 'Maiores goleadores' },
            { id: 'opt_rodada', title: 'Jogos da Rodada', description: 'Próximos jogos' },
          ],
        },
        {
          title: 'Meu Time',
          rows: [
            { id: 'opt_meu_time', title: 'Info do Meu Time', description: 'Próximos jogos e fase' },
            { id: 'opt_escudo', title: 'Escudo do Time', description: 'Receber como sticker' },
          ],
        },
        {
          title: 'Diversão',
          rows: [
            { id: 'opt_quiz', title: 'Quiz de Futebol', description: 'Teste seu conhecimento!' },
            { id: 'opt_ao_vivo', title: 'Jogos ao Vivo', description: 'O que tá rolando agora' },
          ],
        },
      ],
      undefined,
      'Escolha uma opção'
    )
  }

  /**
   * Send interactive media carousel
   * Perfect for showing multiple offers, games, or products
   * Requires 2-10 cards, each with image/video header and CTA button
   */
  async sendCarousel(
    to: string,
    bodyText: string,
    cards: Array<{
      imageUrl: string
      title: string
      buttonText: string
      buttonUrl: string
    }>,
  ): Promise<boolean> {
    try {
      // WhatsApp requires 2-10 cards
      if (cards.length < 2 || cards.length > 10) {
        this.logger.warn(`Carousel requires 2-10 cards, got ${cards.length}`)
        return false
      }

      const carouselCards = cards.map((card, index) => ({
        card_index: index,
        type: 'cta_url',
        header: {
          type: 'image',
          image: { link: card.imageUrl },
        },
        body: {
          text: card.title.substring(0, 160), // Max 160 chars
        },
        action: {
          name: 'cta_url',
          parameters: {
            display_text: card.buttonText.substring(0, 20), // Max 20 chars
            url: card.buttonUrl,
          },
        },
      }))

      await this.httpClient.post(`/${this.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'interactive',
        interactive: {
          type: 'carousel',
          body: { text: bodyText.substring(0, 1024) }, // Max 1024 chars
          action: { cards: carouselCards },
        },
      })

      this.logger.log(`🎠 Carousel sent to ${to} with ${cards.length} cards`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send carousel to ${to}:`, error.response?.data || error.message)
      return false
    }
  }

  /**
   * Send Zé Delivery promo carousel
   * Used for cross-selling after game results or celebrations
   */
  async sendZeDeliveryPromo(to: string): Promise<boolean> {
    const baseUrl = this.configService.get<string>('whatsapp.menuImageUrl')?.replace(/\/[^/]+$/, '') || ''
    
    // Usando imagens 300x300 otimizadas (mais leves!)
    const cards = [
      {
        imageUrl: `${baseUrl}/carousel/ze-delivery-group-1-square-300.jpg`, // Torcedora
        title: '🍺 Cervejas geladas pra comemorar!',
        buttonText: 'Pedir agora',
        buttonUrl: 'https://www.ze.delivery/',
      },
      {
        imageUrl: `${baseUrl}/carousel/ze-delivery-group-9-square-300.jpg`, // Estádio
        title: '⚽ Combos de jogo com desconto!',
        buttonText: 'Ver ofertas',
        buttonUrl: 'https://www.ze.delivery/',
      },
      {
        imageUrl: `${baseUrl}/carousel/ze-delivery-group-square-300.jpg`, // Dupla comemorando
        title: '🎉 Reúna a galera e peça Zé!',
        buttonText: 'Fazer pedido',
        buttonUrl: 'https://www.ze.delivery/',
      },
    ]

    return this.sendCarousel(
      to,
      'Bora comemorar com o Zé Delivery? 🍻 Cervejas geladas e muito mais!',
      cards,
    )
  }

  /**
   * Send onboarding message with REPLY BUTTONS
   * Uses simple interactive message (no template approval needed!)
   * 
   * Shows welcome message with options to:
   * - Escolher time do coração
   * - Ativar alertas de jogos  
   * - Jogar quiz
   */
  async sendOnboardingCarousel(to: string, userName: string = 'Amigo'): Promise<boolean> {
    try {
      // Imagem de boas-vindas (campo de futebol!)
      const baseUrl = this.configService.get<string>('whatsapp.menuImageUrl')?.replace(/\/[^/]+$/, '') || ''
      const welcomeImageUrl = baseUrl ? `${baseUrl}/ze-delivery-futebol-5-padded.png` : null
      
      const welcomeMessage = `E aí, ${userName}! 👋\n\nSou o *Zé Resenha*, seu parceiro de futebol no WhatsApp! ⚽\n\nPosso te ajudar com:\n• Tabelas e classificações\n• Jogos ao vivo e próximos\n• Alertas do seu time\n• Quiz de futebol\n\nO que você quer fazer?`
      
      const buttons = [
        { id: 'escolher_time', title: 'Escolher meu time' },
        { id: 'ativar_alertas', title: 'Ativar alertas' },
        { id: 'jogar_quiz', title: 'Jogar quiz' },
      ]
      
      // Envia com imagem se disponível
      if (welcomeImageUrl) {
        await this.sendInteractiveButtonsWithImage(
          to,
          welcomeImageUrl,
          welcomeMessage,
          buttons,
          'Zé Resenha ⚽'
        )
      } else {
        await this.sendInteractiveButtons(
          to,
          welcomeMessage,
          buttons,
          undefined,
          'Zé Resenha ⚽'
        )
      }

      this.logger.log(`🎉 Onboarding sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send onboarding:`, error.response?.data || error.message)
      return false
    }
  }
  
  /**
   * Send onboarding using approved TEMPLATE (carousel with 3 cards)
   * Use this after template "ze_resenha_v2" is approved by Meta
   */
  async sendOnboardingTemplate(to: string, userName: string = 'Amigo'): Promise<boolean> {
    try {
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'template',
        template: {
          name: 'ze_resenha_v2',
          language: { code: 'pt_BR' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: userName }
              ]
            },
            {
              type: 'carousel',
              cards: [
                {
                  card_index: 0,
                  components: [
                    {
                      type: 'button',
                      sub_type: 'quick_reply',
                      index: 0,
                      parameters: [{ type: 'payload', payload: 'escolher_time' }]
                    }
                  ]
                },
                {
                  card_index: 1,
                  components: [
                    {
                      type: 'button',
                      sub_type: 'quick_reply',
                      index: 0,
                      parameters: [{ type: 'payload', payload: 'ativar_alertas' }]
                    }
                  ]
                },
                {
                  card_index: 2,
                  components: [
                    {
                      type: 'button',
                      sub_type: 'quick_reply',
                      index: 0,
                      parameters: [{ type: 'payload', payload: 'jogar_quiz' }]
                    }
                  ]
                }
              ]
            }
          ]
        }
      }

      await this.httpClient.post(`/${this.phoneNumberId}/messages`, payload)
      this.logger.log(`🎠 Onboarding template sent to ${to}`)
      return true
    } catch (error: any) {
      this.logger.error(`Failed to send onboarding template:`, error.response?.data || error.message)
      return false
    }
  }

  /**
   * Split long message into chunks
   */
  private splitMessage(message: string, maxLength: number): string[] {
    if (message.length <= maxLength) {
      return [message]
    }

    const messages: string[] = []
    let remaining = message

    while (remaining.length > 0) {
      if (remaining.length <= maxLength) {
        messages.push(remaining)
        break
      }

      // Find a good break point (newline or space)
      let breakPoint = remaining.lastIndexOf('\n', maxLength)
      if (breakPoint === -1 || breakPoint < maxLength * 0.5) {
        breakPoint = remaining.lastIndexOf(' ', maxLength)
      }
      if (breakPoint === -1 || breakPoint < maxLength * 0.5) {
        breakPoint = maxLength
      }

      messages.push(remaining.substring(0, breakPoint))
      remaining = remaining.substring(breakPoint).trim()
    }

    return messages
  }
}

