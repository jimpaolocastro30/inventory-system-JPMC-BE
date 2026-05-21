import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  authHeader,
  closeE2EApp,
  createE2EApp,
  loginAs,
  SEED_CREDENTIALS,
  type E2EContext,
} from './helpers/e2e-setup';

describe('Health (e2e)', () => {
  let context: E2EContext;

  beforeAll(async () => {
    context = await createE2EApp();
  }, 60000);

  afterAll(async () => {
    await closeE2EApp(context);
  });

  it('GET /health returns ok', () => {
    return request(context.app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.data.status).toBe('ok');
      });
  });
});

describe('Auth (e2e)', () => {
  let context: E2EContext;
  let app: INestApplication;

  beforeAll(async () => {
    context = await createE2EApp();
    app = context.app;
  }, 60000);

  afterAll(async () => {
    await closeE2EApp(context);
  });

  it('POST /api/v1/auth/login returns tokens for seed admin', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: SEED_CREDENTIALS.admin,
        password: SEED_CREDENTIALS.password,
      })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
    expect(res.body.data.user.email).toBe(SEED_CREDENTIALS.admin);
  });

  it('POST /api/v1/auth/login rejects invalid credentials', () => {
    return request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: SEED_CREDENTIALS.admin, password: 'wrong-password' })
      .expect(401);
  });

  it('POST /api/v1/auth/refresh rotates access token', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: SEED_CREDENTIALS.admin,
        password: SEED_CREDENTIALS.password,
      });

    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: login.body.data.refreshToken })
      .expect(201);

    expect(res.body.data.accessToken).toBeDefined();
  });

  it('POST /api/v1/auth/logout invalidates refresh token', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: SEED_CREDENTIALS.admin,
        password: SEED_CREDENTIALS.password,
      });

    const token = login.body.data.accessToken as string;
    const refreshToken = login.body.data.refreshToken as string;

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set(authHeader(token))
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken })
      .expect(401);
  });
});

describe('Inventory & Stock (e2e)', () => {
  let context: E2EContext;
  let app: INestApplication;
  let adminToken: string;
  let warehouseId: string;
  let itemId: string;

  beforeAll(async () => {
    context = await createE2EApp();
    app = context.app;
    adminToken = await loginAs(app, SEED_CREDENTIALS.admin);

    const warehouses = await request(app.getHttpServer())
      .get('/api/v1/warehouses')
      .set(authHeader(adminToken));

    warehouseId = warehouses.body.data.data[0]._id;
  }, 60000);

  afterAll(async () => {
    await closeE2EApp(context);
  });

  it('GET /api/v1/inventory returns seeded items', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/inventory')
      .set(authHeader(adminToken))
      .expect(200);

    expect(res.body.data.data.length).toBeGreaterThanOrEqual(5);
    itemId = res.body.data.data[0]._id;
  });

  it('POST /api/v1/inventory creates a new item', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/inventory')
      .set(authHeader(adminToken))
      .send({
        name: 'E2E Test Item',
        sku: 'E2E-TEST-001',
        warehouseId,
        quantity: 10,
        reorderLevel: 2,
      })
      .expect(201);

    expect(res.body.data.sku).toBe('E2E-TEST-001');
    itemId = res.body.data._id;
  });

  it('POST /api/v1/stock/in increases quantity', async () => {
    const before = await request(app.getHttpServer())
      .get(`/api/v1/inventory/${itemId}`)
      .set(authHeader(adminToken));

    const initialQty = before.body.data.quantity;

    await request(app.getHttpServer())
      .post('/api/v1/stock/in')
      .set(authHeader(adminToken))
      .send({ itemId, quantity: 5, remarks: 'E2E stock in' })
      .expect(201);

    const after = await request(app.getHttpServer())
      .get(`/api/v1/inventory/${itemId}`)
      .set(authHeader(adminToken));

    expect(after.body.data.quantity).toBe(initialQty + 5);
  });

  it('POST /api/v1/stock/out decreases quantity', async () => {
    const before = await request(app.getHttpServer())
      .get(`/api/v1/inventory/${itemId}`)
      .set(authHeader(adminToken));

    const initialQty = before.body.data.quantity;

    await request(app.getHttpServer())
      .post('/api/v1/stock/out')
      .set(authHeader(adminToken))
      .send({ itemId, quantity: 2, remarks: 'E2E stock out' })
      .expect(201);

    const after = await request(app.getHttpServer())
      .get(`/api/v1/inventory/${itemId}`)
      .set(authHeader(adminToken));

    expect(after.body.data.quantity).toBe(initialQty - 2);
  });

  it('GET /api/v1/stock/history returns movements', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/stock/history')
      .set(authHeader(adminToken))
      .query({ itemId })
      .expect(200);

    expect(res.body.data.data.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Procurement (e2e)', () => {
  let context: E2EContext;
  let app: INestApplication;
  let adminToken: string;
  let personnelToken: string;
  let itemId: string;
  let requestId: string;

  beforeAll(async () => {
    context = await createE2EApp();
    app = context.app;
    adminToken = await loginAs(app, SEED_CREDENTIALS.admin);
    personnelToken = await loginAs(app, SEED_CREDENTIALS.personnel);

    const inventory = await request(app.getHttpServer())
      .get('/api/v1/inventory')
      .set(authHeader(adminToken));

    itemId = inventory.body.data.data.find(
      (item: { sku: string }) => item.sku === 'INV-10003',
    )._id;
  }, 60000);

  afterAll(async () => {
    await closeE2EApp(context);
  });

  it('personnel can create a purchase request', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/procurement')
      .set(authHeader(personnelToken))
      .send({
        items: [{ itemId, quantity: 50, notes: 'E2E procurement test' }],
        remarks: 'Test purchase request',
      })
      .expect(201);

    expect(res.body.data.status).toBe('PENDING');
    requestId = res.body.data._id;
  });

  it('admin can approve a purchase request', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/api/v1/procurement/${requestId}/review`)
      .set(authHeader(adminToken))
      .send({ status: 'APPROVED', remarks: 'Approved in e2e test' })
      .expect(200);

    expect(res.body.data.status).toBe('APPROVED');
  });

  it('personnel cannot approve purchase requests', async () => {
    const pending = await request(app.getHttpServer())
      .post('/api/v1/procurement')
      .set(authHeader(personnelToken))
      .send({
        items: [{ itemId, quantity: 10 }],
        remarks: 'RBAC test request',
      });

    return request(app.getHttpServer())
      .patch(`/api/v1/procurement/${pending.body.data._id}/review`)
      .set(authHeader(personnelToken))
      .send({ status: 'APPROVED' })
      .expect(403);
  });
});

describe('RBAC (e2e)', () => {
  let context: E2EContext;
  let app: INestApplication;
  let auditorToken: string;

  beforeAll(async () => {
    context = await createE2EApp();
    app = context.app;
    auditorToken = await loginAs(app, SEED_CREDENTIALS.auditor);
  }, 60000);

  afterAll(async () => {
    await closeE2EApp(context);
  });

  it('auditor can read reports', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/reports/dashboard')
      .set(authHeader(auditorToken))
      .expect(200);

    expect(res.body.data.totalItems).toBeGreaterThanOrEqual(5);
  });

  it('auditor cannot create inventory', () => {
    return request(app.getHttpServer())
      .post('/api/v1/inventory')
      .set(authHeader(auditorToken))
      .send({
        name: 'Forbidden Item',
        sku: 'FORBIDDEN-001',
        warehouseId: '000000000000000000000000',
        quantity: 1,
      })
      .expect(403);
  });
});

describe('Reports & Audit (e2e)', () => {
  let context: E2EContext;
  let app: INestApplication;
  let adminToken: string;

  beforeAll(async () => {
    context = await createE2EApp();
    app = context.app;
    adminToken = await loginAs(app, SEED_CREDENTIALS.admin);
  }, 60000);

  afterAll(async () => {
    await closeE2EApp(context);
  });

  it('GET /api/v1/reports/low-stock returns items at or below reorder level', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/reports/low-stock')
      .set(authHeader(adminToken))
      .expect(200);

    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.some((item: { sku: string }) => item.sku === 'INV-10003')).toBe(true);
  });

  it('GET /api/v1/audit returns activity logs', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/audit')
      .set(authHeader(adminToken))
      .expect(200);

    expect(res.body.data.data.length).toBeGreaterThan(0);
  });
});
