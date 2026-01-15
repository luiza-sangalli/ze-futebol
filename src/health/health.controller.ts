import { Controller, Get } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { RedisService } from '../redis/redis.service'

interface HealthStatus {
  status: 'ok' | 'error'
  timestamp: string
  services: {
    database: boolean
    redis: boolean
  }
  version: string
}

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  async check(): Promise<HealthStatus> {
    const dbHealthy = await this.checkDatabase()
    const redisHealthy = await this.checkRedis()

    const allHealthy = dbHealthy && redisHealthy

    return {
      status: allHealthy ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      services: {
        database: dbHealthy,
        redis: redisHealthy,
      },
      version: '1.0.0',
    }
  }

  private async checkDatabase(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`
      return true
    } catch {
      return false
    }
  }

  private async checkRedis(): Promise<boolean> {
    try {
      await this.redis.set('health_check', 'ok', 10)
      const value = await this.redis.get('health_check')
      return value === 'ok'
    } catch {
      return false
    }
  }
}

