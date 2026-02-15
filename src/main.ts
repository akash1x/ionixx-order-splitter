import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Security: HTTP headers
  app.use(helmet());

  // Enable CORS
  app.enableCors();

  // Global route prefix (exclude infra endpoints)
  app.setGlobalPrefix('api/v1', {
    exclude: ['health'],
  });

  // Global validation pipe with class-transformer integration
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger / OpenAPI documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Order Splitter API')
    .setDescription(
      'Splits investment orders across model portfolios for robo-advisor integrations. ' +
        'Accepts a model portfolio with stock allocations and a total amount, then returns ' +
        'per-stock breakdowns including amounts, quantities, and execution dates.',
    )
    .setVersion('1.0')
    .addTag('Orders', 'Order splitting and historic order retrieval')
    .addTag('Health', 'Application health check')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  // Graceful shutdown
  app.enableShutdownHooks();

  const port = configService.get<number>('port') || 3000;
  await app.listen(port);

  logger.log(`Application running on http://localhost:${port}`);
  logger.log(`Swagger docs available at http://localhost:${port}/api/docs`);
  logger.log(
    `Configuration: defaultStockPrice=$${configService.get('defaultStockPrice')}, quantityDecimalPlaces=${configService.get('quantityDecimalPlaces')}`,
  );
}
void bootstrap();
