import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { buildPaginationMeta } from '../common/dto/api-response.dto';
import { AuditLogQueryDto, AuditLogResponseDto } from './dto/audit-log.dto';
import { AuditLog } from './entities/audit-log.entity';

export interface CreateAuditLogInput {
  adminUserId?: string | null;
  action: string;
  resourceType?: string | null;
  resourceId?: string | null;
  status: 'SUCCESS' | 'FAILURE' | 'BLOCKED';
  httpMethod?: string | null;
  endpoint?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
  metadata?: Record<string, unknown> | null;
}

const SENSITIVE_KEY_PATTERN =
  /password|token|secret|authorization|cookie|hash|credential/i;

function sanitizeMetadata(
  input: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  if (!input) {
    return null;
  }
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      clean[key] = '[REDACTED]';
    } else if (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    ) {
      clean[key] = sanitizeMetadata(value as Record<string, unknown>);
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepo: Repository<AuditLog>,
  ) {}

  async record(input: CreateAuditLogInput): Promise<void> {
    try {
      const log = this.auditLogRepo.create({
        adminUserId: input.adminUserId ?? null,
        action: input.action,
        resourceType: input.resourceType ?? null,
        resourceId: input.resourceId ?? null,
        status: input.status,
        httpMethod: input.httpMethod ?? null,
        endpoint: input.endpoint ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
        requestId: input.requestId ?? null,
        metadata: sanitizeMetadata(input.metadata),
      });
      await this.auditLogRepo.save(log);
    } catch (error) {
      this.logger.error(
        `Failed to persist audit log for action=${input.action}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  async findAll(query: AuditLogQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.auditLogRepo.createQueryBuilder('log');

    if (query.action) {
      qb.andWhere('log.action = :action', { action: query.action });
    }
    if (query.status) {
      qb.andWhere('log.status = :status', { status: query.status });
    }
    if (query.resourceType) {
      qb.andWhere('log.resourceType = :resourceType', {
        resourceType: query.resourceType,
      });
    }
    if (query.adminUserId) {
      qb.andWhere('log.adminUserId = :adminUserId', {
        adminUserId: query.adminUserId,
      });
    }
    if (query.search) {
      qb.andWhere(
        '(log.action ILIKE :search OR log.endpoint ILIKE :search OR log.ipAddress ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    qb.orderBy('log.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    const data: AuditLogResponseDto[] = items.map((item) => ({
      id: item.id,
      adminUserId: item.adminUserId,
      action: item.action,
      resourceType: item.resourceType,
      resourceId: item.resourceId,
      status: item.status,
      httpMethod: item.httpMethod,
      endpoint: item.endpoint,
      ipAddress: item.ipAddress,
      userAgent: item.userAgent,
      requestId: item.requestId,
      metadata: item.metadata,
      createdAt: item.createdAt,
    }));

    return {
      data,
      message: 'Audit logs retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }
}
