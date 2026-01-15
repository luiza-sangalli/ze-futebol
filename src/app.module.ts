import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { ScheduleModule } from '@nestjs/schedule'
import { ServeStaticModule } from '@nestjs/serve-static'
import { join } from 'path'

import { DatabaseModule } from './database/database.module'
import { RedisModule } from './redis/redis.module'
import { WhatsappModule } from './whatsapp/whatsapp.module'
import { AgentModule } from './agent/agent.module'
import { ToolsModule } from './tools/tools.module'
import { ApiFutebolModule } from './api-futebol/api-futebol.module'
import { SessionModule } from './session/session.module'
import { FinopsModule } from './finops/finops.module'
import { HealthModule } from './health/health.module'
import { AlertsModule } from './alerts/alerts.module'

import configuration from './config/configuration'

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: ['.env', '.env.local'],
    }),
    
    // Static files (public folder)
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      serveRoot: '/static',
    }),
    
    // Scheduling (for cleanup jobs and game alerts)
    ScheduleModule.forRoot(),
    
    // Core modules
    DatabaseModule,
    RedisModule,
    
    // Feature modules
    HealthModule,
    WhatsappModule,
    SessionModule,
    AgentModule,
    ToolsModule,
    ApiFutebolModule,
    FinopsModule,
    AlertsModule,
  ],
})
export class AppModule {}

