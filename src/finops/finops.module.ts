import { Module, forwardRef } from '@nestjs/common'
import { FinopsService } from './finops.service'
import { FinopsController } from './finops.controller'
import { AlertsModule } from '../alerts/alerts.module'

@Module({
  imports: [forwardRef(() => AlertsModule)],
  controllers: [FinopsController],
  providers: [FinopsService],
  exports: [FinopsService],
})
export class FinopsModule {}

