import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Kích hoạt CORS cho Web Control Tower & Mobile App
  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Validation pipe tự động kiểm tra DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle('SAGO Ecosystem - Enterprise Supply Chain API')
    .setDescription(
      'Nền tảng số hoá chuỗi cung ứng & điều phối vận hành doanh nghiệp tích hợp AI (SAGO Platform v2.2)',
    )
    .setVersion('2.2.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`=======================================================`);
  console.log(`🚀 SAGO Backend API is running on: http://localhost:${port}`);
  console.log(`📑 Swagger Documentation: http://localhost:${port}/api/docs`);
  console.log(`=======================================================`);
}

bootstrap();
