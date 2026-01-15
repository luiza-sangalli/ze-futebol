import { Module, forwardRef } from '@nestjs/common'
import { AgentService } from './agent.service'
import { ToolsModule } from '../tools/tools.module'
import { FinopsModule } from '../finops/finops.module'
import { SessionModule } from '../session/session.module'

@Module({
  imports: [
    forwardRef(() => ToolsModule),
    forwardRef(() => FinopsModule),
    SessionModule,
  ],
  providers: [AgentService],
  exports: [AgentService],
})
export class AgentModule {}
