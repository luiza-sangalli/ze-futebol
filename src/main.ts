import { NestFactory } from '@nestjs/core'
import { ValidationPipe, Logger } from '@nestjs/common'
import { AppModule } from './app.module'

async function bootstrap() {
  const logger = new Logger('Bootstrap')
  
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug', 'verbose'],
  })

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )

  // CORS - allow admin dashboard
  app.enableCors({
    origin: true, // Allow all origins for the admin dashboard
    credentials: true,
  })

  const port = process.env.PORT || 3000
  await app.listen(port)

  logger.log(`🎯 Zé Resenha está no ar na porta ${port}`)
  logger.log(`⚽ Webhook URL: http://localhost:${port}/webhook`)
  logger.log(`📊 Health Check: http://localhost:${port}/health`)
}

bootstrap()

