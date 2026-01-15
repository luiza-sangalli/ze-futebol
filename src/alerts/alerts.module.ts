import { Module } from '@nestjs/common'
import { AlertsService } from './alerts.service'
import { DatabaseModule } from '../database/database.module'
import { RedisModule } from '../redis/redis.module'
import { ApiFutebolModule } from '../api-futebol/api-futebol.module'
import { SessionModule } from '../session/session.module'

@Module({
  imports: [
    DatabaseModule,
    RedisModule,
    ApiFutebolModule,
    SessionModule,
  ],
  providers: [AlertsService],
  exports: [AlertsService],
})
export class AlertsModule {}

