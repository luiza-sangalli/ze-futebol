import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../database/prisma.service'
import { Decimal } from '@prisma/client/runtime/library'

interface TokenUsageInput {
  sessionId?: string
  phoneNumber?: string
  model: string
  inputTokens: number
  outputTokens: number
}

// Pricing per 1M tokens (USD) - Azure OpenAI GPT-4
const PRICING = {
  'gpt-5-chat': {
    input: 5.00,   // $5.00 per 1M input tokens
    output: 15.00, // $15.00 per 1M output tokens
  },
  'gpt-4': {
    input: 30.00,
    output: 60.00,
  },
  'gpt-4o': {
    input: 2.50,
    output: 10.00,
  },
  default: {
    input: 5.00,
    output: 15.00,
  },
}

@Injectable()
export class FinopsService {
  private readonly logger = new Logger(FinopsService.name)
  private readonly enabled: boolean
  private readonly alertThreshold: number
  private readonly dailyBudget: number

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.enabled = this.configService.get<boolean>('finops.enabled') ?? true
    this.alertThreshold = this.configService.get<number>('finops.alertThresholdUsd') ?? 50
    this.dailyBudget = this.configService.get<number>('finops.dailyBudgetUsd') ?? 100

    this.logger.log(`💰 FinOps initialized (enabled: ${this.enabled})`)
  }

  // =============================================
  // TOKEN TRACKING
  // =============================================

  async trackTokenUsage(input: TokenUsageInput): Promise<void> {
    if (!this.enabled) return

    const { sessionId, phoneNumber, model, inputTokens, outputTokens } = input
    const totalTokens = inputTokens + outputTokens
    const costUsd = this.calculateCost(model, inputTokens, outputTokens)

    await this.prisma.tokenUsage.create({
      data: {
        sessionId,
        phoneNumber,
        model,
        inputTokens,
        outputTokens,
        totalTokens,
        costUsd: new Decimal(costUsd),
      },
    })

    this.logger.debug(`📊 Token usage: ${totalTokens} tokens ($${costUsd.toFixed(6)})`)

    // Check if we need to alert
    await this.checkDailyBudget()
  }

  private calculateCost(model: string, inputTokens: number, outputTokens: number): number {
    const pricing = PRICING[model as keyof typeof PRICING] || PRICING.default
    
    const inputCost = (inputTokens / 1_000_000) * pricing.input
    const outputCost = (outputTokens / 1_000_000) * pricing.output
    
    return inputCost + outputCost
  }

  // =============================================
  // API CALL TRACKING
  // =============================================

  async trackApiCall(
    endpoint: string,
    options?: {
      sessionId?: string
      phoneNumber?: string
      method?: string
      statusCode?: number
      latencyMs?: number
      errorMessage?: string
    },
  ): Promise<void> {
    if (!this.enabled) return

    const startTime = Date.now()

    await this.prisma.apiCall.create({
      data: {
        sessionId: options?.sessionId,
        phoneNumber: options?.phoneNumber,
        endpoint,
        method: options?.method || 'GET',
        statusCode: options?.statusCode || 200,
        latencyMs: options?.latencyMs || (Date.now() - startTime),
        errorMessage: options?.errorMessage,
      },
    })
  }

  // =============================================
  // COST AGGREGATION
  // =============================================

  async getDailyCost(date?: Date): Promise<{
    tokenCostUsd: number
    apiCalls: number
    sessions: number
    messages: number
  }> {
    const targetDate = date || new Date()
    const startOfDay = new Date(targetDate)
    startOfDay.setHours(0, 0, 0, 0)
    
    const endOfDay = new Date(targetDate)
    endOfDay.setHours(23, 59, 59, 999)

    // Get token costs
    const tokenUsage = await this.prisma.tokenUsage.aggregate({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      _sum: {
        costUsd: true,
      },
    })

    // Get API calls count
    const apiCalls = await this.prisma.apiCall.count({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    })

    // Get unique sessions
    const sessions = await this.prisma.tokenUsage.groupBy({
      by: ['sessionId'],
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
        sessionId: { not: null },
      },
    })

    // Get messages count
    const messages = await this.prisma.message.count({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    })

    return {
      tokenCostUsd: tokenUsage._sum.costUsd?.toNumber() || 0,
      apiCalls,
      sessions: sessions.length,
      messages,
    }
  }

  async getWeeklyCost(): Promise<Array<{
    date: string
    tokenCostUsd: number
    apiCalls: number
  }>> {
    const results = []
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      
      const dailyCost = await this.getDailyCost(date)
      
      results.push({
        date: date.toISOString().split('T')[0],
        tokenCostUsd: dailyCost.tokenCostUsd,
        apiCalls: dailyCost.apiCalls,
      })
    }

    return results
  }

  async getMonthlyCost(): Promise<number> {
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const result = await this.prisma.tokenUsage.aggregate({
      where: {
        createdAt: {
          gte: startOfMonth,
        },
      },
      _sum: {
        costUsd: true,
      },
    })

    return result._sum.costUsd?.toNumber() || 0
  }

  // =============================================
  // BUDGET ALERTS
  // =============================================

  private async checkDailyBudget(): Promise<void> {
    const dailyCost = await this.getDailyCost()
    
    if (dailyCost.tokenCostUsd >= this.dailyBudget) {
      this.logger.warn(`🚨 ALERT: Daily budget exceeded! Cost: $${dailyCost.tokenCostUsd.toFixed(2)}`)
      // Could send notification here (email, Slack, etc)
    } else if (dailyCost.tokenCostUsd >= this.alertThreshold) {
      this.logger.warn(`⚠️ WARNING: Approaching daily budget. Cost: $${dailyCost.tokenCostUsd.toFixed(2)}`)
    }
  }

  // =============================================
  // REPORTING
  // =============================================

  async getUsageReport(): Promise<{
    today: {
      tokenCostUsd: number
      apiCalls: number
      sessions: number
      messages: number
    }
    weekly: Array<{
      date: string
      tokenCostUsd: number
      apiCalls: number
    }>
    monthlyTotal: number
    budgetRemaining: number
    budgetUsedPercent: number
  }> {
    const today = await this.getDailyCost()
    const weekly = await this.getWeeklyCost()
    const monthlyTotal = await this.getMonthlyCost()

    return {
      today,
      weekly,
      monthlyTotal,
      budgetRemaining: Math.max(0, this.dailyBudget - today.tokenCostUsd),
      budgetUsedPercent: (today.tokenCostUsd / this.dailyBudget) * 100,
    }
  }

  // =============================================
  // INTENT LOGGING (for analytics)
  // =============================================

  async logIntent(data: {
    sessionId?: string
    phoneNumber?: string
    userMessage: string
    intent: string
    confidence: number
    toolUsed?: string
    success: boolean
  }): Promise<void> {
    if (!this.enabled) return

    await this.prisma.intentLog.create({
      data: {
        sessionId: data.sessionId,
        phoneNumber: data.phoneNumber,
        userMessage: data.userMessage,
        intent: data.intent,
        confidence: new Decimal(data.confidence),
        toolUsed: data.toolUsed,
        success: data.success,
      },
    })
  }

  async getIntentStats(): Promise<Array<{
    intent: string
    count: number
    successRate: number
  }>> {
    const intents = await this.prisma.intentLog.groupBy({
      by: ['intent'],
      _count: { intent: true },
    })

    const results = []

    for (const intent of intents) {
      const successCount = await this.prisma.intentLog.count({
        where: {
          intent: intent.intent,
          success: true,
        },
      })

      results.push({
        intent: intent.intent,
        count: intent._count.intent,
        successRate: (successCount / intent._count.intent) * 100,
      })
    }

    return results.sort((a, b) => b.count - a.count)
  }
}

