import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const frontendOrigins = (
    process.env.FRONTEND_ORIGIN ??
    'http://localhost:5173,http://127.0.0.1:5173'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: frontendOrigins,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('EscrowPix API')
    .setDescription(
      'Demo API for a stablecoin-to-PIX escrow flow with idempotent transactions, double-entry ledger, async payout workers, and signed webhooks.',
    )
    .setVersion('0.1.0')
    .addTag('contracts')
    .addTag('webhooks')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, swaggerDocument, {
    customSiteTitle: 'EscrowPix API Docs',
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
