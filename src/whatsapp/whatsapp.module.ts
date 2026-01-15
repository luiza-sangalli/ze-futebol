import { Module } from '@nestjs/common'
import { WhatsappController } from './whatsapp.controller'
import { WhatsappService } from './whatsapp.service'
import { AgentModule } from '../agent/agent.module'
import { SessionModule } from '../session/session.module'

@Module({
  imports: [AgentModule, SessionModule],
  controllers: [WhatsappController],
  providers: [WhatsappService],
  exports: [WhatsappService],
})
export class WhatsappModule {}
