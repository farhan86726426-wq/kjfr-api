// Set test environment variables before importing AppModule (ConfigModule validates at import time)
process.env.NODE_ENV = 'test';
process.env.PORT = '3000';
process.env.API_PREFIX = 'api/v1';
process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/rjf_test';
process.env.JWT_ACCESS_SECRET =
  'test-access-secret-minimum-32-characters-long-1234';
process.env.JWT_REFRESH_SECRET =
  'test-refresh-secret-minimum-32-characters-long-5678';
process.env.ACCESS_TOKEN_EXPIRES_IN = '15m';
process.env.REFRESH_TOKEN_EXPIRES_IN = '7d';
process.env.COOKIE_SECRET = 'test-cookie-secret-at-least-32-characters-long';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';
process.env.FRONTEND_URL = 'http://localhost:3001';
process.env.ADMIN_FRONTEND_URL = 'http://localhost:3002';
process.env.CORS_ORIGINS = 'http://localhost:3001,http://localhost:3002';
process.env.THROTTLE_TTL_MS = '60000';
process.env.THROTTLE_LIMIT = '500';
process.env.STORAGE_ENDPOINT = 'https://s3.example.org';
process.env.STORAGE_BUCKET = 'rjf-test';
process.env.STORAGE_ACCESS_KEY = 'test-access';
process.env.STORAGE_SECRET_KEY = 'test-secret';
process.env.STORAGE_PUBLIC_BASE_URL = 'https://cdn.example.org';

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import * as cookieParser from 'cookie-parser';
import * as crypto from 'crypto';
import helmet from 'helmet';
import { DataType, newDb } from 'pg-mem';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AdminUser } from '../src/admin/entities/admin-user.entity';
import { AppModule } from '../src/app.module';
import { AdminRole } from '../src/common/constants/roles.constant';
import { ALL_ENTITIES } from '../src/database/database.module';
import { UploadService } from '../src/upload/upload.service';

describe('RJF Backend API (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let adminEmail: string;
  let adminPassword: string;

  const mockUploadService = {
    uploadImage: jest.fn().mockResolvedValue({
      key: 'hero/mock-uuid.png',
      url: 'https://cdn.example.org/hero/mock-uuid.png',
      mimeType: 'image/png',
      size: 128,
    }),
  };

  function setTestEnv() {
    process.env.NODE_ENV = 'test';
    process.env.PORT = '3000';
    process.env.API_PREFIX = 'api/v1';
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/rjf_test';
    process.env.JWT_ACCESS_SECRET =
      'test-access-secret-minimum-32-characters-long-1234';
    process.env.JWT_REFRESH_SECRET =
      'test-refresh-secret-minimum-32-characters-long-5678';
    process.env.ACCESS_TOKEN_EXPIRES_IN = '15m';
    process.env.REFRESH_TOKEN_EXPIRES_IN = '7d';
    process.env.COOKIE_SECRET = 'test-cookie-secret-at-least-32-characters-long';
    process.env.COOKIE_SECURE = 'false';
    process.env.COOKIE_SAME_SITE = 'lax';
    process.env.FRONTEND_URL = 'http://localhost:3001';
    process.env.ADMIN_FRONTEND_URL = 'http://localhost:3002';
    process.env.CORS_ORIGINS = 'http://localhost:3001,http://localhost:3002';
    process.env.THROTTLE_TTL_MS = '60000';
    process.env.THROTTLE_LIMIT = '500';
    process.env.STORAGE_ENDPOINT = 'https://s3.example.org';
    process.env.STORAGE_BUCKET = 'rjf-test';
    process.env.STORAGE_ACCESS_KEY = 'test-access';
    process.env.STORAGE_SECRET_KEY = 'test-secret';
    process.env.STORAGE_PUBLIC_BASE_URL = 'https://cdn.example.org';
  }

  beforeAll(async () => {
    setTestEnv();

    const db = newDb({ autoCreateForeignKeyIndices: true });
    db.public.registerFunction({
      name: 'current_database',
      implementation: () => 'rjf_test',
    });
    db.public.registerFunction({
      name: 'version',
      implementation: () => 'PostgreSQL 16.0',
    });
    db.public.registerFunction({
      name: 'gen_random_uuid',
      returns: DataType.uuid,
      implementation: () => crypto.randomUUID(),
      impure: true,
    });
    db.public.registerFunction({
      name: 'uuid_generate_v4',
      returns: DataType.uuid,
      implementation: () => crypto.randomUUID(),
      impure: true,
    });

    dataSource = await db.adapters.createTypeormDataSource({
      type: 'postgres',
      entities: ALL_ENTITIES,
    });
    await dataSource.initialize();
    await dataSource.synchronize();

    adminEmail = 'superadmin@example.org';
    adminPassword = 'SuperStrongPassword!2026';
    const passwordHash = await argon2.hash(adminPassword, {
      type: argon2.argon2id,
    });

    await dataSource.getRepository(AdminUser).save({
      email: adminEmail,
      passwordHash,
      fullName: 'RJF Super Admin',
      role: AdminRole.SUPER_ADMIN,
      isActive: true,
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DataSource)
      .useValue(dataSource)
      .overrideProvider(UploadService)
      .useValue(mockUploadService)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(helmet());
    app.use(cookieParser(process.env.COOKIE_SECRET));
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: false },
      }),
    );
    await app.init();
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  function extractCookies(res: request.Response): Record<string, string> {
    const raw = res.headers['set-cookie'];
    const map: Record<string, string> = {};
    if (!Array.isArray(raw)) return map;
    for (const entry of raw) {
      const [pair] = entry.split(';');
      const eq = pair.indexOf('=');
      if (eq > -1) {
        map[pair.slice(0, eq).trim()] = decodeURIComponent(
          pair.slice(eq + 1).trim(),
        );
      }
    }
    return map;
  }

  function toCookieHeader(cookies: Record<string, string>): string {
    return Object.entries(cookies)
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
      .join('; ');
  }

  describe('Health & Unauthorized Access Protection', () => {
    it('GET /api/v1/health returns ok', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ok');
      expect(res.body.data.database).toBe('up');
    });

    it('blocks unauthenticated access to all protected admin endpoints', async () => {
      const adminEndpoints = [
        ['get', '/api/v1/admin/auth/me'],
        ['get', '/api/v1/admin/auth/sessions'],
        ['get', '/api/v1/admin/hero'],
        ['get', '/api/v1/admin/donation-funds'],
        ['get', '/api/v1/admin/payment-methods'],
        ['get', '/api/v1/admin/donations'],
        ['get', '/api/v1/admin/donations/statistics'],
        ['get', '/api/v1/admin/beneficiary-stories'],
        ['get', '/api/v1/admin/activities'],
        ['get', '/api/v1/admin/advisors'],
        ['get', '/api/v1/admin/dashboard/summary'],
        ['get', '/api/v1/admin/audit-logs'],
      ] as const;

      for (const [method, path] of adminEndpoints) {
        const res = await request(app.getHttpServer())[method](path);
        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
      }
    });
  });

  describe('Authentication, CSRF, Token Rotation, Reuse Detection & Logout', () => {
    let cookies: Record<string, string> = {};
    let csrfToken = '';

    it('rejects incorrect password with 401', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/admin/auth/login')
        .send({ email: adminEmail, password: 'WrongPassword123!' })
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it('logs in Super Admin, sets HttpOnly cookies, and never exposes passwordHash', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/admin/auth/login')
        .set('Origin', 'http://localhost:3002')
        .send({ email: adminEmail, password: adminPassword })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.admin.email).toBe(adminEmail);
      expect(res.body.data.admin.role).toBe(AdminRole.SUPER_ADMIN);
      expect(res.body.data.admin.passwordHash).toBeUndefined();
      expect(res.body.data.csrfToken).toBeDefined();

      cookies = extractCookies(res);
      expect(cookies.rjf_access_token).toBeDefined();
      expect(cookies.rjf_refresh_token).toBeDefined();
      expect(cookies.rjf_csrf_token).toBeDefined();
      csrfToken = res.body.data.csrfToken;
    });

    it('validates access token on GET /admin/auth/me and lists sessions', async () => {
      const meRes = await request(app.getHttpServer())
        .get('/api/v1/admin/auth/me')
        .set('Cookie', toCookieHeader(cookies))
        .expect(200);
      expect(meRes.body.data.email).toBe(adminEmail);

      const sessionsRes = await request(app.getHttpServer())
        .get('/api/v1/admin/auth/sessions')
        .set('Cookie', toCookieHeader(cookies))
        .expect(200);
      expect(sessionsRes.body.data.length).toBeGreaterThanOrEqual(1);
      expect(sessionsRes.body.data[0].tokenHash).toBeUndefined();
    });

    it('enforces CSRF protection on cookie-authenticated state-changing requests', async () => {
      await request(app.getHttpServer())
        .patch('/api/v1/admin/hero')
        .set('Cookie', toCookieHeader(cookies))
        .send({ headingBn: 'Test' })
        .expect(403);

      await request(app.getHttpServer())
        .patch('/api/v1/admin/hero')
        .set('Cookie', toCookieHeader(cookies))
        .set('Origin', 'https://evil.example.com')
        .set('x-csrf-token', csrfToken)
        .send({ headingBn: 'Test' })
        .expect(403);
    });

    it('rotates refresh token and detects refresh token reuse by revoking token family', async () => {
      const oldCookies = { ...cookies };

      const refreshRes = await request(app.getHttpServer())
        .post('/api/v1/admin/auth/refresh')
        .set('Cookie', toCookieHeader(oldCookies))
        .set('x-csrf-token', oldCookies.rjf_csrf_token)
        .expect(200);

      const rotatedCookies = extractCookies(refreshRes);
      expect(rotatedCookies.rjf_refresh_token).toBeDefined();
      expect(rotatedCookies.rjf_refresh_token).not.toBe(
        oldCookies.rjf_refresh_token,
      );

      // Replay the OLD refresh token -> reuse detected -> 401 and family revoked
      await request(app.getHttpServer())
        .post('/api/v1/admin/auth/refresh')
        .set('Cookie', toCookieHeader(oldCookies))
        .set('x-csrf-token', oldCookies.rjf_csrf_token)
        .expect(401);

      // Now even the rotated session in that family must be revoked!
      await request(app.getHttpServer())
        .get('/api/v1/admin/auth/me')
        .set('Cookie', toCookieHeader(rotatedCookies))
        .expect(401);
    });

    it('revokes session on logout and rejects subsequent access', async () => {
      const loginRes = await request(app.getHttpServer())
        .post('/api/v1/admin/auth/login')
        .send({ email: adminEmail, password: adminPassword })
        .expect(200);
      const freshCookies = extractCookies(loginRes);

      await request(app.getHttpServer())
        .post('/api/v1/admin/auth/logout')
        .set('Cookie', toCookieHeader(freshCookies))
        .set('x-csrf-token', freshCookies.rjf_csrf_token)
        .expect(200);

      await request(app.getHttpServer())
        .get('/api/v1/admin/auth/me')
        .set('Cookie', toCookieHeader(freshCookies))
        .expect(401);
    });
  });

  describe('Content Modules, Manual Donation Workflow, Validation & Privacy', () => {
    let adminCookies: Record<string, string> = {};
    let csrf = '';
    let activeFundId = '';
    let disabledFundId = '';
    let bkashMethodId = '';
    let pendingDonationId = '';
    let rejectedDonationId = '';

    beforeAll(async () => {
      const loginRes = await request(app.getHttpServer())
        .post('/api/v1/admin/auth/login')
        .send({ email: adminEmail, password: adminPassword })
        .expect(200);
      adminCookies = extractCookies(loginRes);
      csrf = adminCookies.rjf_csrf_token;
    });

    it('rejects non-whitelisted DTO properties (mass assignment protection) and unsafe URL schemes', async () => {
      const res = await request(app.getHttpServer())
        .patch('/api/v1/admin/hero')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          headingBn: 'রৌমারী জনকল্যাণ ফাউন্ডেশন',
          unexpectedRoleOverride: 'SUPER_ADMIN',
        })
        .expect(400);

      expect(res.body.success).toBe(false);

      await request(app.getHttpServer())
        .patch('/api/v1/admin/hero')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          headingBn: 'রৌমারী জনকল্যাণ ফাউন্ডেশন',
          primaryButtonUrl: 'javascript:alert(1)',
        })
        .expect(400);
    });

    it('manages singleton Hero content and hides unpublished hero publicly', async () => {
      // Unpublished hero should NOT appear publicly
      await request(app.getHttpServer())
        .patch('/api/v1/admin/hero')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          headingBn: 'খসড়া শিরোনাম',
          isActive: true,
          isPublished: false,
        })
        .expect(200);

      const hiddenRes = await request(app.getHttpServer())
        .get('/api/v1/public/hero')
        .expect(200);
      expect(hiddenRes.body.data).toBeNull();

      // Publish hero
      await request(app.getHttpServer())
        .patch('/api/v1/admin/hero')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          headingBn: 'মানবতার সেবায় রৌমারী জনকল্যাণ',
          headingEn: 'Serving Humanity Together',
          subtitle: 'Transparency & Welfare',
          isActive: true,
          isPublished: true,
        })
        .expect(200);

      const publicRes = await request(app.getHttpServer())
        .get('/api/v1/public/hero')
        .expect(200);
      expect(publicRes.body.data.headingBn).toBe(
        'মানবতার সেবায় রৌমারী জনকল্যাণ',
      );
      expect(publicRes.body.data.isPublished).toBeUndefined();
    });

    it('manages donation funds: max 4 featured, active+published+donationEnabled filtering, pagination', async () => {
      // Create 5 featured funds + 1 donation-disabled fund + 1 unpublished fund
      for (let i = 1; i <= 5; i++) {
        const res = await request(app.getHttpServer())
          .post('/api/v1/admin/donation-funds')
          .set('Cookie', toCookieHeader(adminCookies))
          .set('x-csrf-token', csrf)
          .send({
            title: `Fund ${i}`,
            descriptionBn: `তহবিল বিবরণ ${i}`,
            targetAmount: '100000.00',
            displayOrder: i,
            isActive: true,
            isPublished: true,
            isDonationEnabled: true,
            isFeatured: true,
          })
          .expect(201);
        if (i === 1) activeFundId = res.body.data.id;
      }

      const disabledRes = await request(app.getHttpServer())
        .post('/api/v1/admin/donation-funds')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          title: 'Closed Fund',
          descriptionBn: 'বন্ধ তহবিল',
          isActive: true,
          isPublished: true,
          isDonationEnabled: false,
          isFeatured: false,
        })
        .expect(201);
      disabledFundId = disabledRes.body.data.id;

      await request(app.getHttpServer())
        .post('/api/v1/admin/donation-funds')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          title: 'Draft Fund',
          descriptionBn: 'খসড়া তহবিল',
          isActive: true,
          isPublished: false,
          isDonationEnabled: true,
          isFeatured: true,
        })
        .expect(201);

      const featuredRes = await request(app.getHttpServer())
        .get('/api/v1/public/donation-funds/featured?limit=4')
        .expect(200);
      expect(featuredRes.body.data).toHaveLength(4);

      const dropdownRes = await request(app.getHttpServer())
        .get('/api/v1/public/donation-funds?donationEnabled=true&page=1&limit=3')
        .expect(200);
      expect(dropdownRes.body.data).toHaveLength(3);
      expect(dropdownRes.body.meta.totalItems).toBe(5);
    });

    it('completes manual donation workflow, duplicate protection, verification & financial precision', async () => {
      const pmRes = await request(app.getHttpServer())
        .post('/api/v1/admin/payment-methods')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          type: 'BKASH',
          name: 'bKash Merchant',
          accountNumber: '01700000000',
          accountHolderName: 'RJF Foundation',
          instructions: 'Use Send Money / Payment',
          isActive: true,
        })
        .expect(201);
      bkashMethodId = pmRes.body.data.id;

      const publicPmRes = await request(app.getHttpServer())
        .get(`/api/v1/public/payment-methods/${bkashMethodId}`)
        .expect(200);
      expect(publicPmRes.body.data.accountNumber).toBe('01700000000');

      // Cannot donate to donation-disabled fund
      await request(app.getHttpServer())
        .post('/api/v1/public/donations')
        .send({
          fundId: disabledFundId,
          paymentMethodId: bkashMethodId,
          donorMobile: '01711112222',
          amount: '500.00',
          senderAccountNumber: '01711112222',
          transactionId: 'TXDISABLED1',
        })
        .expect(400);

      // Submit valid donation -> starts as PENDING
      const sub1 = await request(app.getHttpServer())
        .post('/api/v1/public/donations')
        .send({
          fundId: activeFundId,
          paymentMethodId: bkashMethodId,
          donorName: 'Karim',
          donorMobile: '01711112222',
          amount: '1500.50',
          senderAccountNumber: '01711112222',
          transactionId: 'TRX-UNIQUE-001',
        })
        .expect(201);
      expect(sub1.body.data.status).toBe('PENDING');
      expect(sub1.body.data.donorMobile).toBeUndefined();
      pendingDonationId = sub1.body.data.id;

      // Duplicate transaction ID blocked
      await request(app.getHttpServer())
        .post('/api/v1/public/donations')
        .send({
          fundId: activeFundId,
          paymentMethodId: bkashMethodId,
          donorMobile: '01799998888',
          amount: '1500.50',
          senderAccountNumber: '01799998888',
          transactionId: 'trx-unique-001',
        })
        .expect(409);

      // Submit 2nd donation to be rejected
      const sub2 = await request(app.getHttpServer())
        .post('/api/v1/public/donations')
        .send({
          fundId: activeFundId,
          paymentMethodId: bkashMethodId,
          donorMobile: '01733334444',
          amount: '900.00',
          senderAccountNumber: '01733334444',
          transactionId: 'TRX-UNIQUE-002',
        })
        .expect(201);
      rejectedDonationId = sub2.body.data.id;

      // Before approval, verified total must remain 0.00
      const summaryBefore = await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard/summary')
        .set('Cookie', toCookieHeader(adminCookies))
        .expect(200);
      expect(summaryBefore.body.data.totalVerifiedDonationAmount).toBe('0.00');
      expect(summaryBefore.body.data.totalPendingDonations).toBe(2);

      // Approve 1st, Reject 2nd
      await request(app.getHttpServer())
        .patch(`/api/v1/admin/donations/${pendingDonationId}/status`)
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({ status: 'APPROVED', adminNotes: 'Verified in bKash app' })
        .expect(200);

      await request(app.getHttpServer())
        .patch(`/api/v1/admin/donations/${rejectedDonationId}/status`)
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({ status: 'REJECTED', adminNotes: 'No matching transaction' })
        .expect(200);

      // Verify summary calculates exact approved total
      const summaryAfter = await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard/summary')
        .set('Cookie', toCookieHeader(adminCookies))
        .expect(200);
      expect(summaryAfter.body.data.totalDonationsSubmitted).toBe(2);
      expect(summaryAfter.body.data.totalApprovedDonations).toBe(1);
      expect(summaryAfter.body.data.totalRejectedDonations).toBe(1);
      expect(summaryAfter.body.data.totalPendingDonations).toBe(0);
      expect(summaryAfter.body.data.totalVerifiedDonationAmount).toBe(
        '1500.50',
      );
    });

    it('enforces beneficiary consent before publishing identifiable info & caps featured at 4', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/admin/beneficiary-stories')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          title: 'Story Without Consent',
          beneficiaryName: 'John Doe',
          hasConsent: false,
          shortDescription: 'Short',
          fullDescription: 'Full',
          isPublished: true,
        })
        .expect(400);

      for (let i = 1; i <= 5; i++) {
        await request(app.getHttpServer())
          .post('/api/v1/admin/beneficiary-stories')
          .set('Cookie', toCookieHeader(adminCookies))
          .set('x-csrf-token', csrf)
          .send({
            title: `Impact Story ${i}`,
            beneficiaryName: `Beneficiary ${i}`,
            hasConsent: true,
            shortDescription: `Short ${i}`,
            fullDescription: `Full ${i}`,
            isActive: true,
            isPublished: true,
            isFeatured: true,
            displayOrder: i,
          })
          .expect(201);
      }

      const featuredStories = await request(app.getHttpServer())
        .get('/api/v1/public/beneficiary-stories/featured?limit=4')
        .expect(200);
      expect(featuredStories.body.data).toHaveLength(4);
    });

    it('filters ongoing activities and excludes archived/unpublished activities publicly', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/admin/activities')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          title: 'Winter Blanket Distribution',
          description: 'Ongoing winter drive',
          status: 'ONGOING',
          isPublished: true,
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/v1/admin/activities')
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .send({
          title: 'Old Archived Activity',
          description: 'Should not appear publicly',
          status: 'ARCHIVED',
          isPublished: true,
        })
        .expect(201);

      const ongoingRes = await request(app.getHttpServer())
        .get('/api/v1/public/activities/ongoing')
        .expect(200);
      expect(ongoingRes.body.data).toHaveLength(1);
      expect(ongoingRes.body.data[0].title).toBe('Winter Blanket Distribution');

      const allPublicRes = await request(app.getHttpServer())
        .get('/api/v1/public/activities')
        .expect(200);
      expect(
        allPublicRes.body.data.every(
          (a: { status: string }) => a.status !== 'ARCHIVED',
        ),
      ).toBe(true);
    });

    it('selects up to 4 featured advisors on homepage and paginates all active advisors', async () => {
      for (let i = 1; i <= 5; i++) {
        await request(app.getHttpServer())
          .post('/api/v1/admin/advisors')
          .set('Cookie', toCookieHeader(adminCookies))
          .set('x-csrf-token', csrf)
          .send({
            fullName: `Advisor ${i}`,
            designation: 'Senior Advisor',
            shortBiography: `Bio ${i}`,
            isActive: true,
            isPublished: true,
            isFeatured: true,
            displayOrder: i,
          })
          .expect(201);
      }

      const featured = await request(app.getHttpServer())
        .get('/api/v1/public/advisors/featured?limit=4')
        .expect(200);
      expect(featured.body.data).toHaveLength(4);

      const page1 = await request(app.getHttpServer())
        .get('/api/v1/public/advisors?page=1&limit=3')
        .expect(200);
      expect(page1.body.data).toHaveLength(3);
      expect(page1.body.meta.totalItems).toBe(5);
      expect(page1.body.meta.hasNextPage).toBe(true);
    });

    it('enforces rate limiting on throttled public donation endpoint', async () => {
      // Donation POST has @Throttle({ default: { limit: 10, ttl: 60000 } })
      const statuses: number[] = [];
      for (let i = 0; i < 12; i++) {
        const res = await request(app.getHttpServer())
          .post('/api/v1/public/donations')
          .send({
            fundId: activeFundId,
            paymentMethodId: bkashMethodId,
            donorMobile: '01755556666',
            amount: '100.00',
            senderAccountNumber: '01755556666',
            transactionId: `RATE-TEST-${i}`,
          });
        statuses.push(res.status);
      }
      expect(statuses).toContain(429);
    });

    it('retrieves detail pages by slug, donation statistics, audit logs, and revokes specific session by ID', async () => {
      const fundsRes = await request(app.getHttpServer())
        .get('/api/v1/public/donation-funds')
        .expect(200);
      const firstSlug = fundsRes.body.data[0].slug;

      const fundDetail = await request(app.getHttpServer())
        .get(`/api/v1/public/donation-funds/${firstSlug}`)
        .expect(200);
      expect(fundDetail.body.data.slug).toBe(firstSlug);

      const statsRes = await request(app.getHttpServer())
        .get('/api/v1/admin/donations/statistics')
        .set('Cookie', toCookieHeader(adminCookies))
        .expect(200);
      expect(statsRes.body.data.totalVerifiedAmount).toBe('1500.50');

      const auditRes = await request(app.getHttpServer())
        .get('/api/v1/admin/audit-logs?limit=20')
        .set('Cookie', toCookieHeader(adminCookies))
        .expect(200);
      expect(auditRes.body.data.length).toBeGreaterThan(0);

      // Revoke specific session by ID
      const sessionsRes = await request(app.getHttpServer())
        .get('/api/v1/admin/auth/sessions')
        .set('Cookie', toCookieHeader(adminCookies))
        .expect(200);
      const currentSession = sessionsRes.body.data.find(
        (s: { isCurrent: boolean }) => s.isCurrent,
      );
      expect(currentSession).toBeDefined();

      await request(app.getHttpServer())
        .delete(`/api/v1/admin/auth/sessions/${currentSession.id}`)
        .set('Cookie', toCookieHeader(adminCookies))
        .set('x-csrf-token', csrf)
        .expect(200);

      await request(app.getHttpServer())
        .get('/api/v1/admin/auth/me')
        .set('Cookie', toCookieHeader(adminCookies))
        .expect(401);
    });
  });
});
