import 'reflect-metadata';
import nestCore from '@nestjs/core';
import { AppModule } from './app.module.js';

const { NestFactory } = nestCore;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  await app.listen(process.env.PORT || 3000, '0.0.0.0');
}

bootstrap();
