import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { AuditLogService } from '../../audit-log/audit-log.service';
import { extractRequestMetadata } from '../../common/decorators/request-meta.decorator';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {
  constructor(private readonly auditLogService: AuditLogService) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const result = (await super.canActivate(context)) as boolean;
      return result;
    } catch (error) {
      const req = context.switchToHttp().getRequest<Request>();
      const meta = extractRequestMetadata(req);
      const email =
        typeof req.body?.email === 'string'
          ? req.body.email.slice(0, 120)
          : undefined;
      await this.auditLogService.record({
        action: 'AUTH_LOGIN_FAILED',
        resourceType: 'AdminUser',
        status: 'FAILURE',
        httpMethod: meta.httpMethod,
        endpoint: meta.endpoint,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        metadata: {
          email: email || null,
          reason:
            error instanceof Error ? error.message : 'Invalid credentials',
        },
      });
      throw error instanceof UnauthorizedException
        ? error
        : new UnauthorizedException('Invalid email or password');
    }
  }
}
