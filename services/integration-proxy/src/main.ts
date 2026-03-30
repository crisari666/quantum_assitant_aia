import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.PORT ?? 4020);
  await app.listen(port);
  console.log(`integration-proxy listening on ${port}`);
}

bootstrap().catch((e) => {
  console.error(e);
  process.exit(1);
});
