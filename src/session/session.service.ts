import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { Session, Message, MessageRole } from '@prisma/client'

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name)

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get or create session for a phone number
   */
  async getOrCreateSession(phoneNumber: string): Promise<Session> {
    let session = await this.prisma.session.findUnique({
      where: { phoneNumber },
    })

    if (!session) {
      session = await this.prisma.session.create({
        data: {
          phoneNumber,
          isActive: true,
        },
      })
      this.logger.log(`📱 New session created for ${phoneNumber}`)
    } else {
      // Check if session expired (30 min inactivity)
      const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000)
      if (session.lastActivity < thirtyMinutesAgo) {
        // Reset session
        session = await this.prisma.session.update({
          where: { id: session.id },
          data: {
            isActive: true,
            lastActivity: new Date(),
          },
        })
        this.logger.log(`🔄 Session reset for ${phoneNumber}`)
      }
    }

    return session
  }

  /**
   * Update session activity
   */
  async updateSessionActivity(sessionId: string): Promise<void> {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { lastActivity: new Date() },
    })
  }

  /**
   * Get session by phone number
   */
  async getSessionByPhone(phoneNumber: string): Promise<Session | null> {
    return this.prisma.session.findUnique({
      where: { phoneNumber },
    })
  }

  /**
   * Store message in session history
   */
  async addMessage(
    sessionId: string,
    role: MessageRole,
    content: string,
    metadata?: any,
  ): Promise<Message> {
    return this.prisma.message.create({
      data: {
        sessionId,
        role,
        content,
        metadata,
      },
    })
  }

  /**
   * Get session messages
   */
  async getMessages(sessionId: string, limit = 20): Promise<Message[]> {
    return this.prisma.message.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })
  }

  /**
   * Close session
   */
  async closeSession(sessionId: string): Promise<void> {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { isActive: false },
    })
  }

  /**
   * Get active sessions count
   */
  async getActiveSessionsCount(): Promise<number> {
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000)
    return this.prisma.session.count({
      where: {
        isActive: true,
        lastActivity: { gte: thirtyMinutesAgo },
      },
    })
  }

  // =============================================
  // USER PREFERENCES - TIME DO CORAÇÃO
  // =============================================

  /**
   * Get user's favorite team
   */
  async getFavoriteTeam(phoneNumber: string): Promise<string | null> {
    const pref = await this.prisma.userPreference.findUnique({
      where: { phoneNumber },
    })
    return pref?.favoriteTeam || null
  }

  /**
   * Set user's favorite team
   */
  async setFavoriteTeam(phoneNumber: string, teamName: string): Promise<void> {
    await this.prisma.userPreference.upsert({
      where: { phoneNumber },
      update: { favoriteTeam: teamName },
      create: {
        phoneNumber,
        favoriteTeam: teamName,
      },
    })
    this.logger.log(`❤️ Favorite team set for ${phoneNumber}: ${teamName}`)
  }

  /**
   * Get user preferences
   */
  async getUserPreferences(phoneNumber: string): Promise<{ favoriteTeam: string | null }> {
    const pref = await this.prisma.userPreference.findUnique({
      where: { phoneNumber },
    })
    return {
      favoriteTeam: pref?.favoriteTeam || null,
    }
  }

  // =============================================
  // ONBOARDING - PRIMEIRA INTERAÇÃO
  // =============================================

  /**
   * Check if this is the user's first ever interaction
   * Returns true if user has never received the onboarding carousel
   */
  async isFirstInteraction(phoneNumber: string): Promise<boolean> {
    const pref = await this.prisma.userPreference.findUnique({
      where: { phoneNumber },
      select: { preferences: true },
    })
    
    // Check if user has the "onboardingCompleted" flag
    const prefs = (pref?.preferences as any) || {}
    return !prefs.onboardingCompleted
  }

  /**
   * Mark onboarding as completed for a user
   */
  async markOnboardingCompleted(phoneNumber: string): Promise<void> {
    await this.prisma.userPreference.upsert({
      where: { phoneNumber },
      update: {
        preferences: {
          onboardingCompleted: true,
          onboardingCompletedAt: new Date().toISOString(),
        },
      },
      create: {
        phoneNumber,
        preferences: {
          onboardingCompleted: true,
          onboardingCompletedAt: new Date().toISOString(),
        },
      },
    })
    this.logger.log(`🎉 Onboarding completed for ${phoneNumber}`)
  }
}

