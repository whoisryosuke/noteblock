import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    // Reflect the request origin: the app is served on host port 1338 but
    // compose also maps 5173, and users may reach it via 127.0.0.1 — a fixed
    // origin allowlist broke all API calls from those origins (user-reported
    // CORS failure on /pages/tree). Safe for this single-user local app.
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
