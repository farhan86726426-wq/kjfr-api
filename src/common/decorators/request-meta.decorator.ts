import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export interface RequestMetadata {
  ipAddress: string;
  userAgent: string;
  requestId: string;
  endpoint: string;
  httpMethod: string;
}

export function extractRequestMetadata(req: Request): RequestMetadata {
  const ipAddress = req.ip || req.socket?.remoteAddress || 'unknown';
  const rawUa = req.headers['user-agent'];
  const userAgent =
    typeof rawUa === 'string' ? rawUa.slice(0, 500) : 'unknown';
  const requestId =
    (req as Request & { requestId?: string }).requestId || 'unknown';

  return {
    ipAddress,
    userAgent,
    requestId,
    endpoint: req.originalUrl || req.url,
    httpMethod: req.method,
  };
}

export const RequestMeta = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestMetadata => {
    const req = ctx.switchToHttp().getRequest<Request>();
    return extractRequestMetadata(req);
  },
);
