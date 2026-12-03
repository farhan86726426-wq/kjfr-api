import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import { RequestMetadata } from '../common/decorators/request-meta.decorator';
import { buildPaginationMeta } from '../common/dto/api-response.dto';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  AdminPaymentMethodQueryDto,
  AdminPaymentMethodResponseDto,
  CreatePaymentMethodDto,
  PublicPaymentMethodResponseDto,
  UpdatePaymentMethodDto,
  UpdatePaymentMethodStatusDto,
} from './dto/payment-method.dto';
import { PaymentMethod } from './entities/payment-method.entity';

@Injectable()
export class PaymentMethodService {
  constructor(
    @InjectRepository(PaymentMethod)
    private readonly paymentMethodRepo: Repository<PaymentMethod>,
    private readonly auditLogService: AuditLogService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async findPublicAll(): Promise<PublicPaymentMethodResponseDto[]> {
    const items = await this.paymentMethodRepo.find({
      where: { isActive: true },
      order: { displayOrder: 'ASC', createdAt: 'ASC' },
    });
    return items.map((item) => this.toPublicDto(item));
  }

  async findPublicById(id: string): Promise<PublicPaymentMethodResponseDto> {
    const item = await this.paymentMethodRepo.findOne({
      where: { id, isActive: true },
    });
    if (!item) {
      throw new NotFoundException('Payment method not found');
    }
    return this.toPublicDto(item);
  }

  async findAdminList(query: AdminPaymentMethodQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.paymentMethodRepo.createQueryBuilder('pm');
    if (query.type) {
      qb.andWhere('pm.type = :type', { type: query.type });
    }
    if (query.isActive !== undefined) {
      qb.andWhere('pm.isActive = :isActive', { isActive: query.isActive });
    }
    if (query.search) {
      qb.andWhere(
        '(pm.name ILIKE :search OR pm.accountHolderName ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    qb.orderBy('pm.displayOrder', 'ASC')
      .addOrderBy('pm.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      data: items.map((item) => this.toAdminDto(item)),
      message: 'Payment methods retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findAdminById(id: string): Promise<AdminPaymentMethodResponseDto> {
    const item = await this.paymentMethodRepo.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException('Payment method not found');
    }
    return this.toAdminDto(item);
  }

  async create(
    dto: CreatePaymentMethodDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminPaymentMethodResponseDto> {
    const entity = this.paymentMethodRepo.create({
      type: dto.type,
      name: dto.name.trim(),
      accountNumber: dto.accountNumber.trim(),
      accountHolderName: dto.accountHolderName.trim(),
      bankName: dto.bankName ?? null,
      branchName: dto.branchName ?? null,
      routingNumber: dto.routingNumber ?? null,
      instructions: dto.instructions ?? null,
      additionalNotes: dto.additionalNotes ?? null,
      logoUrl: dto.logoUrl ?? null,
      displayOrder: dto.displayOrder ?? 0,
      isActive: dto.isActive ?? true,
    });

    const saved = await this.paymentMethodRepo.save(entity);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'PAYMENT_METHOD_CREATED',
      resourceType: 'PaymentMethod',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: { type: saved.type, name: saved.name },
    });

    if (saved.isActive) {
      this.realtimeGateway.emitPublicContentUpdated('payment-methods', {
        id: saved.id,
      });
    }

    return this.toAdminDto(saved);
  }

  async update(
    id: string,
    dto: UpdatePaymentMethodDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminPaymentMethodResponseDto> {
    const item = await this.paymentMethodRepo.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException('Payment method not found');
    }

    if (dto.type !== undefined) item.type = dto.type;
    if (dto.name !== undefined) item.name = dto.name.trim();
    if (dto.accountNumber !== undefined)
      item.accountNumber = dto.accountNumber.trim();
    if (dto.accountHolderName !== undefined)
      item.accountHolderName = dto.accountHolderName.trim();
    if (dto.bankName !== undefined) item.bankName = dto.bankName;
    if (dto.branchName !== undefined) item.branchName = dto.branchName;
    if (dto.routingNumber !== undefined) item.routingNumber = dto.routingNumber;
    if (dto.instructions !== undefined) item.instructions = dto.instructions;
    if (dto.additionalNotes !== undefined)
      item.additionalNotes = dto.additionalNotes;
    if (dto.logoUrl !== undefined) item.logoUrl = dto.logoUrl;
    if (dto.displayOrder !== undefined) item.displayOrder = dto.displayOrder;
    if (dto.isActive !== undefined) item.isActive = dto.isActive;

    const saved = await this.paymentMethodRepo.save(item);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'PAYMENT_METHOD_UPDATED',
      resourceType: 'PaymentMethod',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    if (saved.isActive) {
      this.realtimeGateway.emitPublicContentUpdated('payment-methods', {
        id: saved.id,
      });
    } else {
      this.realtimeGateway.emitPublicContentDeleted('payment-methods', {
        id: saved.id,
      });
    }

    return this.toAdminDto(saved);
  }

  async updateStatus(
    id: string,
    dto: UpdatePaymentMethodStatusDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminPaymentMethodResponseDto> {
    return this.update(id, { isActive: dto.isActive }, adminId, meta);
  }

  async remove(
    id: string,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<void> {
    const item = await this.paymentMethodRepo.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException('Payment method not found');
    }

    await this.paymentMethodRepo.softDelete({ id });

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'PAYMENT_METHOD_DELETED',
      resourceType: 'PaymentMethod',
      resourceId: id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    this.realtimeGateway.emitPublicContentDeleted('payment-methods', { id });
  }

  private toPublicDto(item: PaymentMethod): PublicPaymentMethodResponseDto {
    return {
      id: item.id,
      type: item.type,
      name: item.name,
      accountNumber: item.accountNumber,
      accountHolderName: item.accountHolderName,
      bankName: item.bankName,
      branchName: item.branchName,
      routingNumber: item.routingNumber,
      instructions: item.instructions,
      additionalNotes: item.additionalNotes,
      logoUrl: item.logoUrl,
      displayOrder: item.displayOrder,
    };
  }

  private toAdminDto(item: PaymentMethod): AdminPaymentMethodResponseDto {
    return {
      ...this.toPublicDto(item),
      isActive: item.isActive,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }
}
