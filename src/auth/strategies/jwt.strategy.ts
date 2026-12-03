import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { AdminService } from '../../admin/admin.service';
import { ACCESS_TOKEN_COOKIE } from '../../common/constants/cookies.constant';
import { AdminRole } from '../../common/constants/roles.constant';
import { RefreshSession } from '../entities/refresh-session.entity';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: AdminRole;
  sid: string;
  type: 'access';
}

export interface AuthenticatedAdminContext {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  sessionId: string;
}

function cookieExtractor(req: Request): string | null {
  if (req && req.cookies && typeof req.cookies[ACCESS_TOKEN_COOKIE] === 'string') {
    return req.cookies[ACCESS_TOKEN_COOKIE];
  }
  return null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly adminService: AdminService,
    @InjectRepository(RefreshSession)
    private readonly sessionRepo: Repository<RefreshSession>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        cookieExtractor,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('jwt.accessSecret'),
    });
  }

  async validate(
    payload: AccessTokenPayload,
  ): Promise<AuthenticatedAdminContext> {
    if (
      !payload ||
      payload.type !== 'access' ||
      !payload.sub ||
      !payload.sid ||
      payload.role !== AdminRole.SUPER_ADMIN
    ) {
      throw new UnauthorizedException('Invalid access token');
    }

    const [admin, activeSession] = await Promise.all([
      this.adminService.findById(payload.sub),
      this.sessionRepo.findOne({
        where: {
          id: payload.sid,
          adminUserId: payload.sub,
          revokedAt: IsNull(),
          expiresAt: MoreThan(new Date()),
        },
      }),
    ]);

    if (
      !admin ||
      !admin.isActive ||
      admin.role !== AdminRole.SUPER_ADMIN ||
      !activeSession
    ) {
      throw new UnauthorizedException('Session expired or revoked');
    }

    return {
      id: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      role: admin.role,
      sessionId: activeSession.id,
    };
  }
}
