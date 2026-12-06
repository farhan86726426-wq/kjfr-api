import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { CookieOptions, Response } from 'express';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { AdminService } from '../admin/admin.service';
import { AdminUser } from '../admin/entities/admin-user.entity';
import { AuditLogService } from '../audit-log/audit-log.service';
import {
  ACCESS_TOKEN_COOKIE,
  CSRF_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from '../common/constants/cookies.constant';
import { AdminRole } from '../common/constants/roles.constant';
import { RequestMetadata } from '../common/decorators/request-meta.decorator';
import { AuthResponseDto, SessionResponseDto } from './dto/auth.dto';
import { RefreshSession } from './entities/refresh-session.entity';
import { AccessTokenPayload } from './strategies/jwt.strategy';

interface RefreshTokenPayload {
  sub: string;
  sid: string;
  family: string;
  jti: string;
  type: 'refresh';
}

export function parseDurationToMs(duration: string): number {
  const match = /^(\d+)(ms|s|m|h|d)$/i.exec(duration.trim());
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }
  const value = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly adminService: AdminService,
    private readonly auditLogService: AuditLogService,
    private readonly dataSource: DataSource,
    @InjectRepository(RefreshSession)
    private readonly sessionRepo: Repository<RefreshSession>,
  ) {}

  async login(
    admin: AdminUser,
    meta: RequestMetadata,
    res: Response,
  ): Promise<AuthResponseDto> {
    const sessionId = crypto.randomUUID();
    const tokenFamily = crypto.randomUUID();

    const { accessToken, refreshToken, refreshExpiresAt } =
      await this.issueTokenPair(admin, sessionId, tokenFamily);

    const tokenHash = await argon2.hash(refreshToken, {
      type: argon2.argon2id,
    });

    const session = this.sessionRepo.create({
      id: sessionId,
      adminUserId: admin.id,
      tokenFamily,
      tokenHash,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
      expiresAt: refreshExpiresAt,
    });

    await this.sessionRepo.save(session);
    await this.adminService.updateLastLogin(admin.id);

    const csrfToken = this.generateCsrfToken();
    this.setAuthCookies(res, accessToken, refreshToken, csrfToken);

    await this.auditLogService.record({
      adminUserId: admin.id,
      action: 'AUTH_LOGIN_SUCCESS',
      resourceType: 'RefreshSession',
      resourceId: sessionId,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return {
      admin: this.adminService.toProfileDto(admin),
      csrfToken,
      accessToken,
      accessTokenExpiresIn: this.configService.getOrThrow<string>(
        'jwt.accessExpiresIn',
      ),
    };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta: RequestMetadata,
    res: Response,
  ): Promise<AuthResponseDto> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        rawRefreshToken,
        {
          secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
        },
      );
    } catch {
      this.clearAuthCookies(res);
      await this.auditLogService.record({
        action: 'AUTH_REFRESH_INVALID',
        status: 'FAILURE',
        httpMethod: meta.httpMethod,
        endpoint: meta.endpoint,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        metadata: { reason: 'JWT verification failed' },
      });
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (
      payload.type !== 'refresh' ||
      !payload.sid ||
      !payload.sub ||
      !payload.family
    ) {
      this.clearAuthCookies(res);
      throw new UnauthorizedException('Malformed refresh token');
    }

    const existingSession = await this.sessionRepo
      .createQueryBuilder('session')
      .addSelect('session.tokenHash')
      .where('session.id = :id', { id: payload.sid })
      .getOne();

    if (!existingSession) {
      this.clearAuthCookies(res);
      throw new UnauthorizedException('Refresh session not found');
    }

    // Refresh token reuse detection: if already revoked, revoke entire token family!
    if (existingSession.revokedAt !== null) {
      await this.revokeTokenFamily(
        existingSession.tokenFamily,
        'REFRESH_TOKEN_REUSE_DETECTED',
      );
      this.clearAuthCookies(res);
      await this.auditLogService.record({
        adminUserId: existingSession.adminUserId,
        action: 'AUTH_REFRESH_REUSE',
        resourceType: 'RefreshSession',
        resourceId: existingSession.id,
        status: 'BLOCKED',
        httpMethod: meta.httpMethod,
        endpoint: meta.endpoint,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        metadata: { tokenFamily: existingSession.tokenFamily },
      });
      throw new UnauthorizedException(
        'Refresh token reuse detected; session family revoked',
      );
    }

    if (existingSession.expiresAt <= new Date()) {
      await this.sessionRepo.update(
        { id: existingSession.id },
        { revokedAt: new Date(), revokedReason: 'EXPIRED' },
      );
      this.clearAuthCookies(res);
      throw new UnauthorizedException('Refresh session has expired');
    }

    const tokenMatches = await argon2.verify(
      existingSession.tokenHash,
      rawRefreshToken,
    );
    if (!tokenMatches) {
      await this.revokeTokenFamily(
        existingSession.tokenFamily,
        'REFRESH_TOKEN_HASH_MISMATCH',
      );
      this.clearAuthCookies(res);
      await this.auditLogService.record({
        adminUserId: existingSession.adminUserId,
        action: 'AUTH_REFRESH_REUSE',
        resourceType: 'RefreshSession',
        resourceId: existingSession.id,
        status: 'BLOCKED',
        httpMethod: meta.httpMethod,
        endpoint: meta.endpoint,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        metadata: { reason: 'Token hash mismatch' },
      });
      throw new UnauthorizedException('Invalid refresh token');
    }

    const admin = await this.adminService.findById(existingSession.adminUserId);
    if (!admin || !admin.isActive || admin.role !== AdminRole.SUPER_ADMIN) {
      await this.revokeTokenFamily(
        existingSession.tokenFamily,
        'ADMIN_INACTIVE',
      );
      this.clearAuthCookies(res);
      throw new UnauthorizedException('Administrator account is inactive');
    }

    const newSessionId = crypto.randomUUID();
    const { accessToken, refreshToken, refreshExpiresAt } =
      await this.issueTokenPair(
        admin,
        newSessionId,
        existingSession.tokenFamily,
      );
    const newTokenHash = await argon2.hash(refreshToken, {
      type: argon2.argon2id,
    });

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(RefreshSession);
      const updateResult = await repo.update(
        { id: existingSession.id, revokedAt: IsNull() },
        {
          revokedAt: new Date(),
          revokedReason: 'ROTATED',
          replacedBySessionId: newSessionId,
        },
      );

      if (!updateResult.affected) {
        throw new UnauthorizedException('Refresh session already rotated');
      }

      const nextSession = repo.create({
        id: newSessionId,
        adminUserId: admin.id,
        tokenFamily: existingSession.tokenFamily,
        tokenHash: newTokenHash,
        userAgent: meta.userAgent,
        ipAddress: meta.ipAddress,
        expiresAt: refreshExpiresAt,
      });
      await repo.save(nextSession);
    });

    const csrfToken = this.generateCsrfToken();
    this.setAuthCookies(res, accessToken, refreshToken, csrfToken);

    await this.auditLogService.record({
      adminUserId: admin.id,
      action: 'AUTH_REFRESH_SUCCESS',
      resourceType: 'RefreshSession',
      resourceId: newSessionId,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return {
      admin: this.adminService.toProfileDto(admin),
      csrfToken,
      accessToken,
      accessTokenExpiresIn: this.configService.getOrThrow<string>(
        'jwt.accessExpiresIn',
      ),
    };
  }

  async logout(
    adminId: string,
    sessionId: string,
    meta: RequestMetadata,
    res: Response,
  ): Promise<void> {
    await this.sessionRepo.update(
      { id: sessionId, adminUserId: adminId, revokedAt: IsNull() },
      { revokedAt: new Date(), revokedReason: 'LOGOUT' },
    );

    this.clearAuthCookies(res);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'AUTH_LOGOUT',
      resourceType: 'RefreshSession',
      resourceId: sessionId,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });
  }

  async getProfile(adminId: string) {
    const admin = await this.adminService.findById(adminId);
    if (!admin) {
      throw new UnauthorizedException('Administrator not found');
    }
    return this.adminService.toProfileDto(admin);
  }

  async listSessions(
    adminId: string,
    currentSessionId: string,
  ): Promise<SessionResponseDto[]> {
    const sessions = await this.sessionRepo.find({
      where: {
        adminUserId: adminId,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC' },
    });

    return sessions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.id === currentSessionId,
    }));
  }

  async revokeSession(
    adminId: string,
    targetSessionId: string,
    currentSessionId: string,
    meta: RequestMetadata,
    res: Response,
  ): Promise<void> {
    const session = await this.sessionRepo.findOne({
      where: { id: targetSessionId, adminUserId: adminId },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    if (!session.revokedAt) {
      await this.sessionRepo.update(
        { id: targetSessionId, adminUserId: adminId },
        { revokedAt: new Date(), revokedReason: 'MANUAL_REVOCATION' },
      );
    }

    if (targetSessionId === currentSessionId) {
      this.clearAuthCookies(res);
    }

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'AUTH_SESSION_REVOKED',
      resourceType: 'RefreshSession',
      resourceId: targetSessionId,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });
  }

  private async revokeTokenFamily(
    tokenFamily: string,
    reason: string,
  ): Promise<void> {
    await this.sessionRepo.update(
      { tokenFamily, revokedAt: IsNull() },
      { revokedAt: new Date(), revokedReason: reason },
    );
  }

  private async issueTokenPair(
    admin: AdminUser,
    sessionId: string,
    tokenFamily: string,
  ) {
    const accessExpiresIn = this.configService.getOrThrow<string>(
      'jwt.accessExpiresIn',
    );
    const refreshExpiresIn = this.configService.getOrThrow<string>(
      'jwt.refreshExpiresIn',
    );

    const accessPayload: AccessTokenPayload = {
      sub: admin.id,
      email: admin.email,
      role: admin.role,
      sid: sessionId,
      type: 'access',
    };

    const refreshPayload: RefreshTokenPayload = {
      sub: admin.id,
      sid: sessionId,
      family: tokenFamily,
      jti: crypto.randomUUID(),
      type: 'refresh',
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
        expiresIn: accessExpiresIn as JwtSignOptions['expiresIn'],
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
        expiresIn: refreshExpiresIn as JwtSignOptions['expiresIn'],
      }),
    ]);

    const refreshExpiresAt = new Date(
      Date.now() + parseDurationToMs(refreshExpiresIn),
    );

    return { accessToken, refreshToken, refreshExpiresAt };
  }

  private generateCsrfToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private baseCookieOptions(): CookieOptions {
    const secure = this.configService.get<boolean>('cookie.secure', false);
    const sameSite = this.configService.get<'strict' | 'lax' | 'none'>(
      'cookie.sameSite',
      'lax',
    );
    const domain = this.configService.get<string>('cookie.domain');

    return {
      secure,
      sameSite,
      ...(domain ? { domain } : {}),
    };
  }

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
    csrfToken: string,
  ): void {
    const base = this.baseCookieOptions();
    const apiPrefix = this.configService.get<string>('apiPrefix', 'api/v1');
    const accessMs = parseDurationToMs(
      this.configService.getOrThrow<string>('jwt.accessExpiresIn'),
    );
    const refreshMs = parseDurationToMs(
      this.configService.getOrThrow<string>('jwt.refreshExpiresIn'),
    );

    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      ...base,
      httpOnly: true,
      path: '/',
      maxAge: accessMs,
    });

    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      ...base,
      httpOnly: true,
      path: `/${apiPrefix}/admin/auth`,
      maxAge: refreshMs,
    });

    res.cookie(CSRF_TOKEN_COOKIE, csrfToken, {
      ...base,
      httpOnly: false,
      path: '/',
      maxAge: refreshMs,
    });
  }

  private clearAuthCookies(res: Response): void {
    const base = this.baseCookieOptions();
    const apiPrefix = this.configService.get<string>('apiPrefix', 'api/v1');

    res.clearCookie(ACCESS_TOKEN_COOKIE, {
      ...base,
      httpOnly: true,
      path: '/',
    });
    res.clearCookie(REFRESH_TOKEN_COOKIE, {
      ...base,
      httpOnly: true,
      path: `/${apiPrefix}/admin/auth`,
    });
    res.clearCookie(CSRF_TOKEN_COOKIE, {
      ...base,
      httpOnly: false,
      path: '/',
    });
  }
}
