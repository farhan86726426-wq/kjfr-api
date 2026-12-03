import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import * as crypto from 'crypto';
import { Request } from 'express';
import { AuditLogService } from '../../audit-log/audit-log.service';
import {
  ACCESS_TOKEN_COOKIE,
  CSRF_HEADER_NAME,
  CSRF_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from '../../common/constants/cookies.constant';
import { extractRequestMetadata } from '../../common/decorators/request-meta.decorator';
import { SKIP_CSRF_KEY } from '../../common/decorators/skip-csrf.decorator';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(request.method.toUpperCase())) {
      return true;
    }

    // 1. Validate Origin / Referer header against CORS allowlist when present
    const allowedOrigins =
      this.configService.get<string[]>('cors.origins') || [];
    const originHeader = request.headers.origin;
    const refererHeader = request.headers.referer;

    if (originHeader) {
      if (!allowedOrigins.includes(originHeader)) {
        await this.logFailure(request, 'Invalid Origin header');
        throw new ForbiddenException('Request origin is not allowed');
      }
    } else if (refererHeader) {
      try {
        const refererOrigin = new URL(refererHeader).origin;
        if (!allowedOrigins.includes(refererOrigin)) {
          await this.logFailure(request, 'Invalid Referer header');
          throw new ForbiddenException('Request referer is not allowed');
        }
      } catch {
        await this.logFailure(request, 'Malformed Referer header');
        throw new ForbiddenException('Invalid referer header');
      }
    }

    // 2. Allow explicitly exempted endpoints (e.g., login before CSRF cookie is issued)
    const skipCsrf = this.reflector.getAllAndOverride<boolean>(SKIP_CSRF_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipCsrf) {
      return true;
    }

    // 3. Enforce double-submit CSRF token for cookie-authenticated requests
    const cookies = (request.cookies || {}) as Record<string, string>;
    const hasAuthCookie = Boolean(
      cookies[ACCESS_TOKEN_COOKIE] || cookies[REFRESH_TOKEN_COOKIE],
    );
    const hasBearerHeader =
      typeof request.headers.authorization === 'string' &&
      request.headers.authorization.startsWith('Bearer ');

    // Pure stateless Bearer API clients without auth cookies do not need CSRF token
    if (hasBearerHeader && !hasAuthCookie) {
      return true;
    }

    const isAdminRoute = (request.originalUrl || request.url).includes('/admin/');
    if (!hasAuthCookie && !isAdminRoute) {
      return true;
    }

    const cookieCsrf = cookies[CSRF_TOKEN_COOKIE];
    const headerCsrfRaw = request.headers[CSRF_HEADER_NAME];
    const headerCsrf =
      typeof headerCsrfRaw === 'string' ? headerCsrfRaw : undefined;

    if (
      !cookieCsrf ||
      !headerCsrf ||
      !this.constantTimeEqual(cookieCsrf, headerCsrf)
    ) {
      await this.logFailure(request, 'CSRF token mismatch or missing');
      throw new ForbiddenException('Invalid or missing CSRF token');
    }

    return true;
  }

  private constantTimeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) {
      return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
  }

  private async logFailure(request: Request, reason: string): Promise<void> {
    const meta = extractRequestMetadata(request);
    const user = (request as Request & { user?: { id?: string } }).user;
    await this.auditLogService.record({
      adminUserId: user?.id ?? null,
      action: 'CSRF_VALIDATION_FAILED',
      status: 'BLOCKED',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: { reason },
    });
  }
}
