import { INestApplication } from '@nestjs/common';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../../src/bootstrap';
import { SeedService } from '../../src/database/seed/seed.service';
import { SEED_PASSWORD, SEED_USERS } from '../../src/database/seed/seed.data';

export interface E2EContext {
  app: INestApplication;
  mongoServer: MongoMemoryReplSet;
}

export async function createE2EApp(): Promise<E2EContext> {
  const mongoServer = await MongoMemoryReplSet.create({
    replSet: { count: 1, name: 'rs0' },
  });
  await mongoServer.waitUntilRunning();

  const baseUri = mongoServer.getUri();
  process.env.MONGO_URI = baseUri.includes('retryWrites=')
    ? baseUri
    : `${baseUri}${baseUri.includes('?') ? '&' : '?'}retryWrites=false`;
  process.env.JWT_SECRET = 'e2e-test-secret';
  process.env.JWT_REFRESH_SECRET = 'e2e-test-refresh-secret';
  process.env.NODE_ENV = 'test';

  const app = await createApp();
  const seedService = app.get(SeedService);
  await seedService.run(true);

  return { app, mongoServer };
}

export async function closeE2EApp(context: E2EContext): Promise<void> {
  await context.app.close();
  await context.mongoServer.stop();
}

export async function loginAs(
  app: INestApplication,
  email: string,
  password = SEED_PASSWORD,
): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/login')
    .send({ email, password })
    .expect(201);

  return response.body.data.accessToken as string;
}

export const SEED_CREDENTIALS = {
  admin: SEED_USERS.admin.email,
  personnel: SEED_USERS.personnel.email,
  manager: SEED_USERS.manager.email,
  auditor: SEED_USERS.auditor.email,
  password: SEED_PASSWORD,
};

export function authHeader(token: string) {
  return { Authorization: `Bearer ${token}` };
}
