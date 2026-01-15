import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { PrismaService } from '../database/prisma.service'
import { RedisService } from '../redis/redis.service'
import { ApiFutebolService } from '../api-futebol/api-futebol.service'
import { SessionService } from '../session/session.service'
import { ConfigService } from '@nestjs/config'
import axios from 'axios'

interface GameAlert {
  partida_id: number
  time_mandante: string
  time_visitante: string
  campeonato: string
  data: string
  hora: string
  estadio?: string
}

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name)
  private readonly ALERT_KEY_PREFIX = 'alert:subscribed:'
  private readonly SENT_ALERT_PREFIX = 'alert:sent:'
  private readonly phoneNumberId: string
  private readonly accessToken: string
  private readonly apiUrl: string

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly apiFutebol: ApiFutebolService,
    private readonly sessionService: SessionService,
    private readonly configService: ConfigService,
  ) {
    this.phoneNumberId = this.configService.get<string>('whatsapp.phoneNumberId') || ''
    this.accessToken = this.configService.get<string>('whatsapp.accessToken') || ''
    this.apiUrl = this.configService.get<string>('whatsapp.apiUrl') || ''
  }

  /**
   * Subscribe user to game alerts
   */
  async subscribeToAlerts(phoneNumber: string): Promise<{ success: boolean; team?: string; error?: string }> {
    try {
      this.logger.debug(`🔔 Tentando ativar alertas para ${phoneNumber}`)
      
      // Check if user has a favorite team
      const favoriteTeam = await this.sessionService.getFavoriteTeam(phoneNumber)
      this.logger.debug(`🔔 Time favorito encontrado: ${favoriteTeam || 'NENHUM'}`)
      
      if (!favoriteTeam) {
        return { success: false, error: 'sem_time_favorito' }
      }

      await this.redis.set(`${this.ALERT_KEY_PREFIX}${phoneNumber}`, 'true', 86400 * 30) // 30 days
      this.logger.log(`🔔 User ${phoneNumber} subscribed to alerts for ${favoriteTeam}`)
      return { success: true, team: favoriteTeam }
    } catch (error: any) {
      this.logger.error(`Failed to subscribe ${phoneNumber} to alerts:`, error.message)
      return { success: false, error: error.message }
    }
  }

  /**
   * Unsubscribe user from game alerts
   */
  async unsubscribeFromAlerts(phoneNumber: string): Promise<void> {
    await this.redis.del(`${this.ALERT_KEY_PREFIX}${phoneNumber}`)
    this.logger.log(`🔕 User ${phoneNumber} unsubscribed from alerts`)
  }

  /**
   * Check if user is subscribed to alerts
   */
  async isSubscribed(phoneNumber: string): Promise<boolean> {
    const value = await this.redis.get(`${this.ALERT_KEY_PREFIX}${phoneNumber}`)
    return value === 'true'
  }

  /**
   * Get all users with alerts enabled (for admin dashboard)
   */
  async getUsersWithAlerts(): Promise<Array<{ phoneNumber: string; favoriteTeam: string | null; alertsEnabled: boolean }>> {
    const usersWithPrefs = await this.prisma.userPreference.findMany({
      where: {
        favoriteTeam: { not: null },
      },
    })

    const result = await Promise.all(
      usersWithPrefs.map(async (user) => ({
        phoneNumber: user.phoneNumber,
        favoriteTeam: user.favoriteTeam,
        alertsEnabled: await this.isSubscribed(user.phoneNumber),
      }))
    )

    return result
  }

  /**
   * Cron job: Check for upcoming games every 30 minutes
   * Sends alerts 1 hour before game starts
   */
  @Cron(CronExpression.EVERY_30_MINUTES)
  async checkUpcomingGames(): Promise<void> {
    this.logger.log('⏰ Checking for upcoming games to send alerts...')

    try {
      // Get all subscribed users from database (users with favorite team)
      const usersWithPrefs = await this.prisma.userPreference.findMany({
        where: {
          favoriteTeam: { not: null },
        },
      })

      for (const user of usersWithPrefs) {
        // Check if user is subscribed to alerts
        const isSubscribed = await this.isSubscribed(user.phoneNumber)
        if (!isSubscribed) continue

        await this.checkAndAlertUser(user.phoneNumber, user.favoriteTeam!)
      }

      this.logger.log(`✅ Alert check completed for ${usersWithPrefs.length} users`)
    } catch (error) {
      this.logger.error('Error checking upcoming games:', error)
    }
  }

  /**
   * Check upcoming games for a specific user and send alert if needed
   */
  private async checkAndAlertUser(phoneNumber: string, teamName: string): Promise<void> {
    try {
      // Find team ID
      const team = await this.apiFutebol.findTimeByName(teamName)
      if (!team) return

      // Get upcoming games
      const response = await this.apiFutebol.getProximosJogosTime(team.time_id)
      const games = this.apiFutebol.extractPartidasTime(response)

      if (!games || games.length === 0) return

      // Check each game
      for (const game of games.slice(0, 3)) {
        const gameTime = this.parseGameDateTime(game.data_realizacao, game.hora_realizacao)
        if (!gameTime) continue

        const now = new Date()
        const diffMinutes = (gameTime.getTime() - now.getTime()) / (1000 * 60)

        // Alert if game is between 30 and 90 minutes away
        if (diffMinutes >= 30 && diffMinutes <= 90) {
          await this.sendGameAlert(phoneNumber, game, teamName, diffMinutes)
        }
      }
    } catch (error) {
      this.logger.error(`Error checking games for ${phoneNumber}:`, error)
    }
  }

  /**
   * Send game alert to user
   */
  private async sendGameAlert(
    phoneNumber: string,
    game: any,
    favoriteTeam: string,
    minutesUntilGame: number,
  ): Promise<void> {
    // Check if we already sent this alert
    const alertKey = `${this.SENT_ALERT_PREFIX}${phoneNumber}:${game.partida_id}`
    const alreadySent = await this.redis.get(alertKey)
    if (alreadySent) return

    // Mark as sent (expires in 24h)
    await this.redis.set(alertKey, 'true', 86400)

    // Build alert message
    const timeStr = Math.round(minutesUntilGame)

    const message = `🔔 ALERTA DE JOGO!

⚽ Seu ${favoriteTeam} joga em ${timeStr} minutos!

🆚 ${game.time_mandante?.nome_popular} x ${game.time_visitante?.nome_popular}
🏆 ${game.campeonato?.nome || 'Campeonato'}
🏟️ ${game.estadio?.nome_popular || 'Estádio a definir'}
⏰ ${game.hora_realizacao || 'Horário a confirmar'}

Bora torcer! 💪`

    // Send via WhatsApp with buttons (direct API call to avoid circular dependency)
    try {
      await axios.post(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: phoneNumber,
          type: 'interactive',
          interactive: {
            type: 'button',
            header: { type: 'text', text: '🔔 Zé Resenha' },
            body: { text: message },
            action: {
              buttons: [
                { type: 'reply', reply: { id: 'alert_escalacao', title: 'Ver Escalação' } },
                { type: 'reply', reply: { id: 'alert_tabela', title: 'Ver Tabela' } },
              ],
            },
          },
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      this.logger.log(`🔔 Alert sent to ${phoneNumber} for game ${game.partida_id}`)
    } catch (error: any) {
      this.logger.error(`Failed to send alert to ${phoneNumber}:`, error.response?.data || error.message)
    }
  }

  /**
   * Parse Brazilian date/time format to Date object
   */
  private parseGameDateTime(dateStr: string, timeStr?: string): Date | null {
    try {
      // dateStr format: "DD/MM/YYYY"
      // timeStr format: "HH:MM"
      const [day, month, year] = dateStr.split('/').map(Number)
      
      if (!timeStr) {
        return new Date(year, month - 1, day)
      }

      const [hour, minute] = timeStr.split(':').map(Number)
      return new Date(year, month - 1, day, hour, minute)
    } catch {
      return null
    }
  }

  /**
   * Get upcoming games for a user's favorite team
   */
  async getUpcomingGamesForUser(phoneNumber: string): Promise<GameAlert[]> {
    const favoriteTeam = await this.sessionService.getFavoriteTeam(phoneNumber)
    if (!favoriteTeam) return []

    const team = await this.apiFutebol.findTimeByName(favoriteTeam)
    if (!team) return []

    const response = await this.apiFutebol.getProximosJogosTime(team.time_id)
    const games = this.apiFutebol.extractPartidasTime(response)

    return games.slice(0, 5).map(g => ({
      partida_id: g.partida_id,
      time_mandante: g.time_mandante?.nome_popular || '',
      time_visitante: g.time_visitante?.nome_popular || '',
      campeonato: g.campeonato?.nome || '',
      data: g.data_realizacao || '',
      hora: g.hora_realizacao || '',
      estadio: g.estadio?.nome_popular,
    }))
  }
}

