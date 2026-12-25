import './env';
import 'reflect-metadata';
import { ValidationPipe, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ENV } from './env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: ENV.corsOrigin, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: false }),
  );
  await app.listen(ENV.port, '0.0.0.0');
  const log = new Logger('Bootstrap');
  log.log(`API 已启动: http://localhost:${ENV.port}/api`);
  log.log(`CORS 允许: ${ENV.corsOrigin.join(', ')}`);
}
bootstrap();
