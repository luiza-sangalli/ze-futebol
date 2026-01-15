import { Module, forwardRef } from '@nestjs/common'
import { ToolsService } from './tools.service'
import { ApiFutebolModule } from '../api-futebol/api-futebol.module'
import { FinopsModule } from '../finops/finops.module'
import { SessionModule } from '../session/session.module'
import { QuizModule } from '../quiz/quiz.module'
import { AlertsModule } from '../alerts/alerts.module'

@Module({
  imports: [
    ApiFutebolModule,
    forwardRef(() => FinopsModule),
    SessionModule,
    QuizModule,
    AlertsModule,
  ],
  providers: [ToolsService],
  exports: [ToolsService],
})
export class ToolsModule {}

