import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { SeedService } from './seed.service';

async function runSeed() {
  const clear = process.argv.includes('--clear');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const seedService = app.get(SeedService);
    await seedService.run(clear);
  } finally {
    await app.close();
  }
}

void runSeed().catch((error: unknown) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
