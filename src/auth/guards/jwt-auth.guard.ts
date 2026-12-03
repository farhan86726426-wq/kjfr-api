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
export class JwtAuthGuard extends AuthGuard('jwt') {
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
      await this.auditLogService.record({
        action: 'UNAUTHORIZED_ACCESS',
        status: 'BLOCKED',
        httpMethod: meta.httpMethod,
        endpoint: meta.endpoint,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        metadata: {
          reason:
            error instanceof Error ? error.message : 'Authentication required',
        },
      });
      throw error instanceof UnauthorizedException
        ? error
        : new UnauthorizedException('Authentication required');
    }
  }
}
