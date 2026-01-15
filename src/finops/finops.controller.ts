import { Controller, Get } from '@nestjs/common'
import { FinopsService } from './finops.service'
import { PrismaService } from '../database/prisma.service'
import { AlertsService } from '../alerts/alerts.service'

@Controller('finops')
export class FinopsController {
  constructor(
    private readonly finopsService: FinopsService,
    private readonly prisma: PrismaService,
    private readonly alertsService: AlertsService,
  ) {}

  /**
   * Get usage report
   */
  @Get('report')
  async getReport() {
    return this.finopsService.getUsageReport()
  }

  /**
   * Get today's costs
   */
  @Get('today')
  async getTodayCost() {
    return this.finopsService.getDailyCost()
  }

  /**
   * Get weekly breakdown
   */
  @Get('weekly')
  async getWeeklyCost() {
    return this.finopsService.getWeeklyCost()
  }

  /**
   * Get monthly total
   */
  @Get('monthly')
  async getMonthlyCost() {
    const total = await this.finopsService.getMonthlyCost()
    return { monthlyTotal: total }
  }

  /**
   * Get intent analytics
   */
  @Get('intents')
  async getIntentStats() {
    return this.finopsService.getIntentStats()
  }

  /**
   * Get all sessions with user info
   */
  @Get('sessions')
  async getSessions() {
    const sessions = await this.prisma.session.findMany({
      orderBy: { lastActivity: 'desc' },
      take: 100,
      include: {
        _count: {
          select: { messages: true }
        }
      }
    })

    const userPrefs = await this.prisma.userPreference.findMany()
    const prefsMap = new Map(userPrefs.map(p => [p.phoneNumber, p]))

    return sessions.map(session => {
      const prefs = prefsMap.get(session.phoneNumber)
      return {
        id: session.id,
        phoneNumber: session.phoneNumber,
        displayName: (session.metadata as any)?.displayName || null,
        currentState: (session.metadata as any)?.state || 'idle',
        favoriteTeam: prefs?.favoriteTeam || null,
        lastInteraction: session.lastActivity,
        createdAt: session.createdAt,
        messageCount: session._count.messages
      }
    })
  }

  /**
   * Get all user preferences with alert status
   */
  @Get('users')
  async getUsers() {
    const users = await this.prisma.userPreference.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    // Add alert status to each user
    const usersWithAlerts = await Promise.all(
      users.map(async (user) => ({
        ...user,
        alertsEnabled: await this.alertsService.isSubscribed(user.phoneNumber),
      }))
    )

    return usersWithAlerts
  }

  /**
   * Get recent activity logs
   */
  @Get('activity')
  async getActivity() {
    return this.prisma.intentLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
  }
}

