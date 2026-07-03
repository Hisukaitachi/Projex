import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe, Logger } from '@nestjs/common';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Sets secure HTTP headers (X-Frame-Options, X-XSS-Protection, etc.)
  app.use(helmet());

  // Only allow requests from our known frontend origin, with credentials
  app.enableCors({
    origin: config.get<string>('app.frontendUrl'),
    credentials: true,
  });

  // Strips unknown properties from incoming bodies and validates DTOs
  // against class-validator decorators (e.g. @IsEmail(), @MinLength(8))
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip properties not in the DTO
      forbidNonWhitelisted: true, // throw if extra properties are sent
      transform: true, // auto-transform payloads into DTO instances
    }),
  );

  // Every thrown exception gets a consistent, safe JSON shape
  app.useGlobalFilters(new HttpExceptionFilter());

  app.setGlobalPrefix('api');

  const port = config.get<number>('app.port')!;
  await app.listen(port);
  logger.log(`🚀 Server running on http://localhost:${port}/api`);
}

bootstrap();
