import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, ClassSerializerInterceptor } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as helmet from 'helmet';
import * as compression from 'compression';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true, // rawBody: true is REQUIRED for Stripe webhook signature verification
    bodyParser: true,
  });

  // Stripe webhook route must receive raw Buffer — exclude it from JSON parsing
  app.use('/payments/webhook/stripe', (req: any, _res: any, next: any) => {
    req.rawBody = req.body; // preserved by rawBody: true
    next();
  });

  // Security
  app.use(helmet());
  app.use(compression());
  app.enableCors({ origin: process.env.ALLOWED_ORIGINS?.split(',') ?? '*' });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    })
  );

  // Serialize (excludes @Exclude() fields)
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // Swagger
  const doc = new DocumentBuilder()
    .setTitle('PawWalk API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, doc));

  await app.listen(process.env.PORT ?? 3000);
  console.log(`🐾 PawWalk API running on port ${process.env.PORT ?? 3000}`);
}

bootstrap();
