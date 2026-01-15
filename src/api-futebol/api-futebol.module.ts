import { Module } from '@nestjs/common'
import { ApiFutebolService } from './api-futebol.service'

@Module({
  providers: [ApiFutebolService],
  exports: [ApiFutebolService],
})
export class ApiFutebolModule {}

