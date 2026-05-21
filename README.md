# Smart Inventory Management System (SIMS) — Backend

NestJS + MongoDB backend for the Smart Inventory Management System, designed as a modular monolith with JWT authentication, RBAC, transactional stock operations, audit logging, and **Vercel serverless** deployment support.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | NestJS 11 |
| Database | MongoDB (Mongoose) |
| Auth | JWT + Refresh Token Rotation |
| API Docs | Swagger at `/api/docs` |
| Queue (optional) | BullMQ + Redis |
| File Storage (optional) | AWS S3 |
| Deployment | Vercel, Docker, AWS ECS/K8s |

## Quick Start (Local)

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start MongoDB (Docker)
docker compose up mongo -d

# Run in development
npm run start:dev
```

API: `http://localhost:3004`  
Swagger: `http://localhost:3004/api/docs`  
Health: `http://localhost:3004/health`

## Seed Data

Populate the database with sample warehouses, suppliers, inventory, users, and a pending purchase request:

```bash
# Upsert seed data (idempotent)
npm run seed

# Clear collections first, then seed
npm run seed:clear
```

### Seed Users (password: `Password123!`)

| Email | Role |
|-------|------|
| `admin@sims.local` | ADMIN |
| `personnel@sims.local` | PERSONNEL |
| `manager@sims.local` | WAREHOUSE_MANAGER |
| `auditor@sims.local` | AUDITOR |

### First Admin User (manual alternative)

```bash
curl -X POST http://localhost:3004/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Admin","email":"admin@example.com","password":"password123"}'
```

## API Overview

All endpoints are prefixed with `/api/v1`.

| Module | Endpoints |
|--------|-----------|
| **Auth** | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/register` |
| **Users** | CRUD at `/users` |
| **Roles** | `GET /roles` |
| **Inventory** | CRUD at `/inventory` |
| **Stock** | `POST /stock/in`, `/stock/out`, `GET /stock/history` |
| **Warehouses** | CRUD at `/warehouses` |
| **Suppliers** | CRUD at `/suppliers` |
| **Procurement** | `POST /procurement`, `PATCH /procurement/:id/review` |
| **Audit** | `GET /audit` |
| **Notifications** | `GET /notifications`, `PATCH /notifications/:id/read` |
| **Reports** | `GET /reports/dashboard`, `/reports/low-stock`, `/reports/stock-movements` |
| **Files** | `POST /files/upload` (requires S3 config) |

## RBAC Roles

| Role | Access |
|------|--------|
| `ADMIN` | Full access |
| `PERSONNEL` | Stock in/out, procurement create, read inventory |
| `WAREHOUSE_MANAGER` | Inventory + warehouse management |
| `AUDITOR` | Read-only reports and audit logs |

## Vercel Deployment

This project is configured for Vercel serverless via `api/index.ts` and `@vendia/serverless-express`.

### Deploy Steps

1. Push this repo to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Set environment variables (see `.env.example`)
4. Deploy

### Required Vercel Environment Variables

```env
MONGO_URI=mongodb+srv://...
JWT_SECRET=your-access-secret
JWT_REFRESH_SECRET=your-refresh-secret
NODE_ENV=production
```

### Optional

```env
REDIS_URL=redis://...        # Enables BullMQ queues
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
S3_BUCKET=...
CORS_ORIGIN=https://your-frontend.vercel.app
```

### Vercel Notes

- MongoDB Atlas is recommended (serverless-friendly connection pooling)
- Redis/BullMQ is **optional** — queues are disabled when `REDIS_URL` / `REDIS_HOST` are unset
- Swagger is available at `https://your-app.vercel.app/api/docs`
- The serverless handler caches the NestJS app instance across invocations

## Docker

```bash
# Full stack (API + MongoDB + Redis)
docker compose up --build

# Production image only
docker build -t sims-backend .
docker run -p 3004:3004 --env-file .env sims-backend
```

## Project Structure

```
src/
├── modules/
│   ├── auth/          # JWT authentication
│   ├── users/         # User management
│   ├── roles/         # RBAC
│   ├── inventory/     # Item management
│   ├── warehouses/    # Warehouse operations
│   ├── stock/         # Stock movements (MongoDB transactions)
│   ├── suppliers/     # Vendor management
│   ├── procurement/   # Purchase requests & approval
│   ├── notifications/ # Alerts
│   ├── audit/         # Activity logging
│   ├── reports/       # Analytics
│   └── files/         # S3 uploads
├── common/            # Guards, filters, interceptors, DTOs
├── config/            # Environment configuration
├── queues/            # BullMQ (optional)
└── bootstrap.ts       # App bootstrap (local + serverless)
api/
└── index.ts           # Vercel serverless entry point
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run start:dev` | Local development with hot reload |
| `npm run build` | Compile TypeScript |
| `npm run start:prod` | Run compiled app |
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end API tests (uses in-memory MongoDB replica set) |
| `npm run seed` | Seed sample data |
| `npm run seed:clear` | Clear and re-seed sample data |
| `npm run lint` | ESLint |

## CI/CD

GitHub Actions workflow (`.github/workflows/ci.yml`):

1. Lint
2. Build
3. Unit tests
4. Docker build

## Security

- Helmet middleware
- Rate limiting (100 req/min)
- JWT expiration + refresh token rotation
- bcrypt password hashing (12 rounds)
- Input validation via `class-validator`
- Global RBAC permission guards

## License

UNLICENSED — Private project
