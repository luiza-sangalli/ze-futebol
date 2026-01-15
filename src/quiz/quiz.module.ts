import { Module } from '@nestjs/common'
import { QuizService } from './quiz.service'
import { RedisModule } from '../redis/redis.module'

@Module({
  imports: [RedisModule],
  providers: [QuizService],
  exports: [QuizService],
})
export class QuizModule {}

