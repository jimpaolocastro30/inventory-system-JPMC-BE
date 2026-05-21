import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import serverlessExpress from '@vendia/serverless-express';
import express from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

export async function configureApp(app: INestApplication): Promise<void> {
  const configService = app.get(ConfigService);
  const corsOrigin = configService.get<string>('corsOrigin') ?? 'http://localhost:3000';

  const allowedOrigins =
    corsOrigin === '*'
      ? true
      : corsOrigin.split(',').map((origin) => origin.trim());

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor(), new TransformInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Smart Inventory Management System')
    .setDescription('SIMS Backend API - NestJS + MongoDB')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Authentication')
    .addTag('Users')
    .addTag('Inventory')
    .addTag('Stock')
    .addTag('Warehouses')
    .addTag('Suppliers')
    .addTag('Procurement')
    .addTag('Audit')
    .addTag('Notifications')
    .addTag('Reports')
    .addTag('Files')
    .addTag('Health')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);
}

export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  await configureApp(app);
  await app.init();
  return app;
}

let cachedHandler: ReturnType<typeof serverlessExpress> | undefined;

export async function createServerlessHandler(): Promise<
  ReturnType<typeof serverlessExpress>
> {
  if (!cachedHandler) {
    const expressApp = express();
    const app = await NestFactory.create(AppModule, new ExpressAdapter(expressApp), {
      logger: ['error', 'warn', 'log'],
    });
    await configureApp(app);
    await app.init();
    cachedHandler = serverlessExpress({ app: expressApp });
  }
  return cachedHandler;
}

export async function bootstrapLocal(): Promise<void> {
  const app = await createApp();
  const configService = app.get(ConfigService);
  const port = configService.get<number>('port') ?? 3004;
  await app.listen(port);
  console.log(`SIMS API running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/api/docs`);
}
