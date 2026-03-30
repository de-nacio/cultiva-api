import { NestFactory } from '@nestjs/core'
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify'
import { ValidationPipe } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: true }),
  )

  app.enableCors({ origin: '*', credentials: true })

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }))

  app.setGlobalPrefix('api')

  const config = new DocumentBuilder()
    .setTitle('CULTIVA API')
    .setDescription('Ecossistema de Gestão Agrícola com IA')
    .setVersion('1.0')
    .addBearerAuth()
    .build()
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config))

  const port = process.env.API_PORT ?? 3000
  await app.listen(port, '0.0.0.0')
  console.log(`CULTIVA API running on http://localhost:${port}/api`)
  console.log(`Docs: http://localhost:${port}/api/docs`)
}

bootstrap()
