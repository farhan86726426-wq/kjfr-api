# Karye-Hasana-Foundation-Roumari (KJFR) — Backend API

Production-grade REST API backend built with **NestJS**, **TypeScript**, **TypeORM**, **Passport.js**, **Socket.IO**, and **Neon PostgreSQL**.

---

## 1. Architecture Overview

Modular feature-based NestJS architecture under `src/`:

| Module | Purpose |
| :--- | :--- |
| `AuthModule` | Super Admin login (`Passport Local`), `Passport JWT`, HttpOnly cookies, refresh token rotation, reuse detection, session revocation, CSRF guard |
| `AdminModule` | `AdminUser` entity (`SUPER_ADMIN` only) and safe profile serialization |
| `HeroModule` | Singleton homepage hero section management (public + admin) |
| `DonationFundModule` | Donation funds, featured homepage selection (max 4), dropdown filtering, verified raised totals |
| `PaymentMethodModule` | Manual payment instructions (bKash, Nagad, Rocket, Bank Transfer) |
| `DonationModule` | Manual donation submission (`PENDING`), duplicate transaction protection, admin approval/rejection, statistics |
| `BeneficiaryStoryModule` | Impact stories with consent enforcement before publishing identifiable info/photos, featured (max 4) |
| `ActivityModule` | Foundation activities (`ONGOING`, `COMPLETED`, `UPCOMING`, `ARCHIVED`) |
| `AdvisorModule` | Advisors management, featured (max 4) and paginated Advisors listing |
| `UploadModule` | S3-compatible object storage (`@aws-sdk/client-s3`) with magic-byte validation |
| `AuditLogModule` | Security & administrative audit trail with IP, User-Agent, Request ID, and sensitive-field redaction |
| `DashboardModule` | Live database-backed summary metrics (`GET /api/v1/admin/dashboard/summary`) |
| `DatabaseModule` | Neon PostgreSQL TypeORM configuration (`synchronize: false`) |
| `RealtimeModule` | Socket.IO gateway (`/realtime`) with public content-refresh events and authenticated admin room |
| `HealthModule` | Health check (`GET /api/v1/health`) verifying PostgreSQL connectivity |

---

## 2. Local Setup Instructions

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Fill in all required secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`, Neon URLs, S3 storage credentials, `CORS_ORIGINS`, and `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD`).

3. **Run database migrations**
   ```bash
   npm run build
   npm run migration:run
   ```

4. **Seed the initial Super Admin**
   ```bash
   npm run seed:admin
   ```
   > **Note:** There is no public registration endpoint. The initial `SUPER_ADMIN` is created strictly via this CLI seed script using `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`.

5. **Start the server**
   ```bash
   # Development
   npm run start:dev

   # Production
   npm run build
   npm run start:prod
   ```

6. **Swagger / OpenAPI Documentation**
   - Available at: `http://localhost:3000/api/v1/docs`

---

## 3. Neon PostgreSQL Connection Guide

Neon provides two connection strings:

1. **Pooled Connection (`DATABASE_URL`)** — used at **runtime** by NestJS (`DatabaseModule`):
   - Hostname contains `-pooler` (e.g., `ep-xxx-pooler.us-east-2.aws.neon.tech`).
   - Uses PgBouncer transaction pooling for scalable serverless/container concurrency.
   - Set `DB_SSL=true` and `DB_POOL_MAX=10` (tune based on container instances).

2. **Direct Unpooled Connection (`DIRECT_URL`)** — used by **TypeORM CLI migrations & seed scripts** (`src/database/data-source.ts`):
   - Hostname without `-pooler` (e.g., `ep-xxx.us-east-2.aws.neon.tech`).
   - Required for DDL statements and advisory locks during `npm run migration:run`.

---

## 4. Security & Authentication Flow

- **HttpOnly Cookies**: `login` and `refresh` set `rjf_access_token` (short-lived, ~15m) and `rjf_refresh_token` (scoped to `/${API_PREFIX}/admin/auth`, 7d) as `HttpOnly`, `Secure` (in production), and `SameSite` cookies.
- **CSRF Protection**:
  - `Origin` / `Referer` validation against `CORS_ORIGINS` on state-changing HTTP requests.
  - Double-submit CSRF token: `login` and `refresh` set `rjf_csrf_token` cookie and return `csrfToken` in JSON. Frontend must pass it in the `X-CSRF-Token` header for all cookie-authenticated `POST`, `PATCH`, `PUT`, `DELETE` requests.
- **Refresh Token Rotation & Reuse Detection**:
  - Refresh tokens are hashed with **Argon2id** in `refresh_sessions`.
  - Presenting an already-rotated/revoked refresh token immediately revokes the entire `token_family` and logs `AUTH_REFRESH_REUSE` in `audit_logs`.

---

## 5. API Endpoints Reference

Global prefix: `/api/v1`

Standard success envelope:
```json
{
  "success": true,
  "message": "Data retrieved successfully",
  "data": {},
  "meta": null
}
```

Standard error envelope:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```

### Public Endpoints (No Auth Required)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | API & database health check |
| `GET` | `/api/v1/public/hero` | Active & published singleton hero content |
| `GET` | `/api/v1/public/donation-funds` | Paginated active & published funds (`?donationEnabled=true` for donation dropdown) |
| `GET` | `/api/v1/public/donation-funds/featured?limit=4` | Up to 4 featured funds for homepage |
| `GET` | `/api/v1/public/donation-funds/:slug` | Single active & published fund details |
| `GET` | `/api/v1/public/payment-methods` | Active manual payment methods |
| `GET` | `/api/v1/public/payment-methods/:id` | Account info & payment instructions for selected method |
| `POST` | `/api/v1/public/donations` | Submit manual donation transfer (always created as `PENDING`, rate-limited) |
| `POST` | `/api/v1/public/uploads/payment-proof` | Upload optional payment screenshot (JPEG/PNG/WebP/GIF) |
| `GET` | `/api/v1/public/beneficiary-stories/featured?limit=4` | Up to 4 featured beneficiary stories |
| `GET` | `/api/v1/public/beneficiary-stories` | Paginated published beneficiary stories |
| `GET` | `/api/v1/public/beneficiary-stories/:slug` | Single published beneficiary story |
| `GET` | `/api/v1/public/activities` | Paginated published activities (excludes `ARCHIVED`) |
| `GET` | `/api/v1/public/activities/ongoing` | Currently `ONGOING` & published activities |
| `GET` | `/api/v1/public/activities/:slug` | Single published activity details |
| `GET` | `/api/v1/public/advisors` | Paginated active & published advisors |
| `GET` | `/api/v1/public/advisors/featured?limit=4` | Up to 4 featured advisors for homepage |
| `GET` | `/api/v1/public/advisors/:slug` | Single active & published advisor details |

### Admin Endpoints (`SUPER_ADMIN` Auth + CSRF Required on Mutations)

| Group | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/v1/admin/auth/login`, `POST /api/v1/admin/auth/refresh`, `POST /api/v1/admin/auth/logout`, `GET /api/v1/admin/auth/me`, `GET /api/v1/admin/auth/sessions`, `DELETE /api/v1/admin/auth/sessions/:id` |
| **Hero** | `GET /api/v1/admin/hero`, `PATCH /api/v1/admin/hero` |
| **Donation Funds** | `GET/POST /api/v1/admin/donation-funds`, `GET/PATCH/DELETE /api/v1/admin/donation-funds/:id`, `PATCH /api/v1/admin/donation-funds/:id/status` |
| **Payment Methods** | `GET/POST /api/v1/admin/payment-methods`, `GET/PATCH/DELETE /api/v1/admin/payment-methods/:id`, `PATCH /api/v1/admin/payment-methods/:id/status` |
| **Donations** | `GET /api/v1/admin/donations`, `GET /api/v1/admin/donations/statistics`, `GET /api/v1/admin/donations/:id`, `PATCH /api/v1/admin/donations/:id/status` |
| **Beneficiary Stories** | `GET/POST /api/v1/admin/beneficiary-stories`, `GET/PATCH/DELETE /api/v1/admin/beneficiary-stories/:id`, `PATCH /api/v1/admin/beneficiary-stories/:id/status` |
| **Activities** | `GET/POST /api/v1/admin/activities`, `GET/PATCH/DELETE /api/v1/admin/activities/:id`, `PATCH /api/v1/admin/activities/:id/status` |
| **Advisors** | `GET/POST /api/v1/admin/advisors`, `GET/PATCH/DELETE /api/v1/admin/advisors/:id`, `PATCH /api/v1/admin/advisors/:id/status` |
| **Uploads** | `POST /api/v1/admin/uploads/image?folder=...` |
| **Dashboard** | `GET /api/v1/admin/dashboard/summary` |
| **Audit Logs** | `GET /api/v1/admin/audit-logs` |

### Realtime WebSocket (`/realtime` namespace)

- **Public clients**: automatically join `public` room and receive non-sensitive refresh signals:
  - `public:content-updated` (`{ section, id?, slug?, timestamp }`)
  - `public:content-deleted` (`{ section, id?, slug?, timestamp }`)
- **Admin clients**: authenticated via `rjf_access_token` cookie or `auth.token` JWT (validated against active DB session) join `admin` room and receive:
  - `admin:donation-created`
  - `admin:donation-status-changed`

---

## 6. Testing

```bash
# Unit tests
npm test

# End-to-end integration tests (in-memory PostgreSQL via pg-mem)
npm run test:e2e
```

---

## 7. Production Deployment Checklist

1. Set `NODE_ENV=production`, `COOKIE_SECURE=true`, and configure `COOKIE_SAME_SITE` (`none` if frontend & API are on different top-level domains over HTTPS, or `lax`/`strict` on subdomains/same-site).
2. Set `TRUST_PROXY=true` when running behind a reverse proxy (Cloudflare, Nginx, Render, Railway, Cloud Run) so rate limiting and audit IP logging use the trusted client IP.
3. Configure `CORS_ORIGINS` strictly to your production public website and admin dashboard origins.
4. Configure the Render API service **Pre-Deploy Command** as `npm run migration:run:prod` and provide `DIRECT_URL` to the same production database. Do not rely on the Docker start command to update the schema: API startup intentionally keeps `synchronize` and `migrationsRun` disabled. Render must finish the pre-deploy command successfully before it rolls out the new API revision.
   - When `/api/v1/admin/financial-reports` and `/api/v1/admin/site-content/settings` both return 500 after a deploy, check the Render pre-deploy logs first. The financial homepage-card fields require migrations `1773900000000` through `1774200000000`; the site settings fields were added in `1773000000000` and later migrations. A missing column/table means the migration step did not run against the API's production database. Run the pre-deploy command once and retry the endpoints.
5. Build and run via Docker:
   ```bash
   docker build -t rjf-backend .
   docker run -p 3000:3000 --env-file .env rjf-backend
   ```
# Api-Karye-Hasana-Foundation-Roumari
