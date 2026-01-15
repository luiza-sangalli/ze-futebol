import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createClient, RedisClientType } from 'redis'

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name)
  private client: RedisClientType

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const host = this.configService.get<string>('redis.host')
    const port = this.configService.get<number>('redis.port')
    const password = this.configService.get<string>('redis.password')
    const db = this.configService.get<number>('redis.db')

    this.client = createClient({
      socket: {
        host,
        port,
      },
      password,
      database: db,
    })

    this.client.on('error', (err) => {
      this.logger.error('Redis Client Error', err)
    })

    await this.client.connect()
    this.logger.log('✅ Redis connected')
  }

  async onModuleDestroy() {
    await this.client.disconnect()
    this.logger.log('Redis disconnected')
  }

  // =============================================
  // BASIC OPERATIONS
  // =============================================

  async get(key: string): Promise<string | null> {
    return this.client.get(key)
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.setEx(key, ttlSeconds, value)
    } else {
      await this.client.set(key, value)
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key)
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key)
    return result === 1
  }

  // =============================================
  // JSON OPERATIONS (for session state)
  // =============================================

  async getJson<T>(key: string): Promise<T | null> {
    const value = await this.get(key)
    if (!value) return null
    try {
      return JSON.parse(value) as T
    } catch {
      return null
    }
  }

  async setJson<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    await this.set(key, JSON.stringify(value), ttlSeconds)
  }

  // =============================================
  // CONVERSATION HISTORY
  // =============================================

  async getConversationHistory(phoneNumber: string): Promise<Array<{ role: string; content: string }>> {
    const key = `conversation:${phoneNumber}`
    return (await this.getJson(key)) || []
  }

  async addToConversationHistory(
    phoneNumber: string,
    message: { role: string; content: string },
    maxMessages = 20,
  ): Promise<void> {
    const key = `conversation:${phoneNumber}`
    const history = await this.getConversationHistory(phoneNumber)
    
    history.push(message)
    
    // Keep only last N messages
    const trimmedHistory = history.slice(-maxMessages)
    
    // 30 minutes TTL for conversation
    await this.setJson(key, trimmedHistory, 1800)
  }

  async clearConversationHistory(phoneNumber: string): Promise<void> {
    const key = `conversation:${phoneNumber}`
    await this.del(key)
  }

  // =============================================
  // CACHE OPERATIONS
  // =============================================

  async getCached<T>(cacheKey: string): Promise<T | null> {
    return this.getJson<T>(`cache:${cacheKey}`)
  }

  async setCached<T>(cacheKey: string, value: T, ttlSeconds = 300): Promise<void> {
    await this.setJson(`cache:${cacheKey}`, value, ttlSeconds)
  }

  // =============================================
  // RATE LIMITING
  // =============================================

  async checkRateLimit(phoneNumber: string, maxRequests: number, windowMs: number): Promise<boolean> {
    const key = `ratelimit:${phoneNumber}`
    const current = await this.client.incr(key)
    
    if (current === 1) {
      await this.client.pExpire(key, windowMs)
    }
    
    return current <= maxRequests
  }
}

