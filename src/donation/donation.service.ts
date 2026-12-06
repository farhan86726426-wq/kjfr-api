import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import { RequestMetadata } from '../common/decorators/request-meta.decorator';
import { buildPaginationMeta } from '../common/dto/api-response.dto';
import { formatMoney, isPositiveMoney } from '../common/utils/decimal.util';
import { DonationFund } from '../donation-fund/entities/donation-fund.entity';
import { FinancialEntry } from '../financial-report/entities/financial-entry.entity';
import { PaymentMethod } from '../payment-method/entities/payment-method.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  AdminDonationQueryDto,
  AdminDonationResponseDto,
  CreateAdminDonationDto,
  CreatePublicDonationDto,
  PublicApprovedDonationDto,
  PublicDonationReceiptDto,
  ReviewDonationStatusDto,
} from './dto/donation.dto';
import { Donation, DonationStatus } from './entities/donation.entity';

const ALLOWED_SORT_FIELDS = new Set(['createdAt', 'amount', 'status', 'reviewedAt']);

@Injectable()
export class DonationService {
  constructor(
    @InjectRepository(Donation)
    private readonly donationRepo: Repository<Donation>,
    @InjectRepository(DonationFund)
    private readonly fundRepo: Repository<DonationFund>,
    @InjectRepository(PaymentMethod)
    private readonly paymentMethodRepo: Repository<PaymentMethod>,
    private readonly dataSource: DataSource,
    private readonly auditLogService: AuditLogService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async submitPublicDonation(
    dto: CreatePublicDonationDto,
    meta: RequestMetadata,
  ): Promise<PublicDonationReceiptDto> {
    if (!isPositiveMoney(dto.amount)) {
      throw new BadRequestException('Donation amount must be greater than zero');
    }

    const normalizedAmount = formatMoney(dto.amount);
    const normalizedTxId = dto.transactionId.trim();

    const saved = await this.dataSource.transaction(async (manager) => {
      const fund = await manager.getRepository(DonationFund).findOne({
        where: {
          id: dto.fundId,
          isActive: true,
          isPublished: true,
          isDonationEnabled: true,
        },
      });
      if (!fund) {
        throw new BadRequestException(
          'Selected donation fund is unavailable or donations are disabled',
        );
      }

      const paymentMethod = await manager.getRepository(PaymentMethod).findOne({
        where: {
          id: dto.paymentMethodId,
          isActive: true,
        },
      });
      if (!paymentMethod) {
        throw new BadRequestException(
          'Selected payment method is not available',
        );
      }

      const duplicate = await manager
        .getRepository(Donation)
        .createQueryBuilder('d')
        .where('d.paymentMethodId = :paymentMethodId', {
          paymentMethodId: dto.paymentMethodId,
        })
        .andWhere('LOWER(d.transactionId) = LOWER(:txId)', {
          txId: normalizedTxId,
        })
        .andWhere('d.status IN (:...statuses)', {
          statuses: [DonationStatus.PENDING, DonationStatus.APPROVED],
        })
        .getOne();

      if (duplicate) {
        throw new ConflictException(
          'A donation with this transaction reference has already been submitted',
        );
      }

      const donation = manager.getRepository(Donation).create({
        fundId: fund.id,
        paymentMethodId: paymentMethod.id,
        donorName: dto.donorName?.trim() || null,
        donorMobile: dto.donorMobile.trim(),
        amount: normalizedAmount,
        senderAccountNumber: dto.senderAccountNumber.trim(),
        transactionId: normalizedTxId,
        paymentScreenshotUrl: dto.paymentScreenshotUrl ?? null,
        donorNotes: dto.donorNotes ?? null,
        status: DonationStatus.PENDING,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });

      return manager.getRepository(Donation).save(donation);
    });

    await this.auditLogService.record({
      action: 'DONATION_SUBMITTED',
      resourceType: 'Donation',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: {
        fundId: saved.fundId,
        paymentMethodId: saved.paymentMethodId,
        amount: saved.amount,
      },
    });

    this.realtimeGateway.emitAdminDonationCreated({
      id: saved.id,
      fundId: saved.fundId,
      amount: saved.amount,
      status: saved.status,
      createdAt: saved.createdAt,
    });

    return {
      id: saved.id,
      fundId: saved.fundId,
      paymentMethodId: saved.paymentMethodId,
      amount: formatMoney(saved.amount),
      status: saved.status,
      createdAt: saved.createdAt,
    };
  }

  async createAdminDonation(
    dto: CreateAdminDonationDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminDonationResponseDto> {
    if (!isPositiveMoney(dto.amount)) {
      throw new BadRequestException('Donation amount must be greater than zero');
    }

    const normalizedAmount = formatMoney(dto.amount);
    const status = dto.status ?? DonationStatus.APPROVED;
    const txId =
      dto.transactionId?.trim() ||
      `ADM-${Date.now().toString(36).toUpperCase()}`;
    const senderAcc = dto.senderAccountNumber?.trim() || dto.donorMobile.trim();

    const saved = await this.dataSource.transaction(async (manager) => {
      const fund = await manager.getRepository(DonationFund).findOne({
        where: { id: dto.fundId },
      });
      if (!fund) {
        throw new BadRequestException('Selected donation fund not found');
      }

      const paymentMethod = await manager.getRepository(PaymentMethod).findOne({
        where: { id: dto.paymentMethodId },
      });
      if (!paymentMethod) {
        throw new BadRequestException('Selected payment method not found');
      }

      const donation = manager.getRepository(Donation).create({
        fundId: fund.id,
        paymentMethodId: paymentMethod.id,
        donorName: dto.donorName.trim(),
        donorMobile: dto.donorMobile.trim(),
        amount: normalizedAmount,
        senderAccountNumber: senderAcc,
        transactionId: txId,
        paymentScreenshotUrl: dto.paymentScreenshotUrl ?? null,
        donorNotes: dto.donorNotes?.trim() || null,
        adminNotes: dto.adminNotes?.trim() || null,
        status,
        reviewedById: status === DonationStatus.APPROVED ? adminId : null,
        reviewedAt: status === DonationStatus.APPROVED ? new Date() : null,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });

      const created = await manager.getRepository(Donation).save(donation);
      created.fund = fund;
      created.paymentMethod = paymentMethod;

      if (status === DonationStatus.APPROVED) {
        await this.ensureFinancialIncomeEntry(manager, created);
      }

      return created;
    });

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'ADMIN_DONATION_CREATED',
      resourceType: 'Donation',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: {
        fundId: saved.fundId,
        amount: saved.amount,
        donationStatus: saved.status,
      },
    });

    if (saved.status === DonationStatus.APPROVED) {
      this.realtimeGateway.emitPublicContentUpdated('donation-funds', {
        id: saved.fundId,
      });
    }

    return this.toAdminDto(saved);
  }

  async findPublicApproved(limit = 50): Promise<PublicApprovedDonationDto[]> {
    const capped = Math.min(Math.max(limit, 1), 100);
    const rows = await this.donationRepo.find({
      where: { status: DonationStatus.APPROVED },
      relations: { fund: true, paymentMethod: true },
      order: { reviewedAt: 'DESC', createdAt: 'DESC' },
      take: capped,
    });

    return rows.map((d) => ({
      id: d.id,
      donorName: d.donorName?.trim() || 'সম্মানিত দাতা',
      amount: formatMoney(d.amount),
      fundTitle: d.fund?.title ?? null,
      paymentMethodName: d.paymentMethod?.name ?? null,
      transactionId: d.transactionId,
      contributionDate: (d.reviewedAt ?? d.createdAt).toISOString().slice(0, 10),
    }));
  }

  async findAdminList(query: AdminDonationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.donationRepo
      .createQueryBuilder('d')
      .leftJoinAndSelect('d.fund', 'fund')
      .leftJoinAndSelect('d.paymentMethod', 'pm');

    if (query.status) {
      qb.andWhere('d.status = :status', { status: query.status });
    }
    if (query.fundId) {
      qb.andWhere('d.fundId = :fundId', { fundId: query.fundId });
    }
    if (query.paymentMethodId) {
      qb.andWhere('d.paymentMethodId = :paymentMethodId', {
        paymentMethodId: query.paymentMethodId,
      });
    }
    if (query.search) {
      qb.andWhere(
        '(d.transactionId ILIKE :search OR d.donorMobile ILIKE :search OR d.donorName ILIKE :search OR d.senderAccountNumber ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const sortField =
      query.sortBy && ALLOWED_SORT_FIELDS.has(query.sortBy)
        ? query.sortBy
        : 'createdAt';
    const sortDir = query.sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    qb.orderBy(`d.${sortField}`, sortDir)
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      data: items.map((d) => this.toAdminDto(d)),
      message: 'Donations retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findAdminById(id: string): Promise<AdminDonationResponseDto> {
    const donation = await this.donationRepo.findOne({
      where: { id },
      relations: ['fund', 'paymentMethod'],
    });
    if (!donation) {
      throw new NotFoundException('Donation not found');
    }
    return this.toAdminDto(donation);
  }

  async reviewDonationStatus(
    id: string,
    dto: ReviewDonationStatusDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminDonationResponseDto> {
    const updated = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Donation);
      const donation = await repo.findOne({
        where: { id },
        relations: ['fund', 'paymentMethod'],
      });
      if (!donation) {
        throw new NotFoundException('Donation not found');
      }

      if (donation.status !== DonationStatus.PENDING) {
        throw new ConflictException(
          `Donation has already been ${donation.status.toLowerCase()}`,
        );
      }

      donation.status = dto.status;
      donation.adminNotes = dto.adminNotes ?? donation.adminNotes;
      donation.reviewedById = adminId;
      donation.reviewedAt = new Date();

      const savedDonation = await repo.save(donation);
      if (savedDonation.status === DonationStatus.APPROVED) {
        await this.ensureFinancialIncomeEntry(manager, savedDonation);
      }
      return savedDonation;
    });

    await this.auditLogService.record({
      adminUserId: adminId,
      action:
        updated.status === DonationStatus.APPROVED
          ? 'DONATION_APPROVED'
          : 'DONATION_REJECTED',
      resourceType: 'Donation',
      resourceId: updated.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: {
        fundId: updated.fundId,
        amount: formatMoney(updated.amount),
        decision: updated.status,
      },
    });

    this.realtimeGateway.emitAdminDonationStatusChanged({
      id: updated.id,
      status: updated.status,
      reviewedAt: updated.reviewedAt,
    });

    if (updated.status === DonationStatus.APPROVED) {
      this.realtimeGateway.emitPublicContentUpdated('donation-funds', {
        id: updated.fundId,
      });
    }

    return this.toAdminDto(updated);
  }

  async remove(
    id: string,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<void> {
    const existing = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Donation);
      const donation = await repo.findOne({ where: { id } });
      if (!donation) {
        throw new NotFoundException('Donation not found');
      }

      const entryRepo = manager.getRepository(FinancialEntry);
      const refCode = `DON-${donation.id.slice(0, 8).toUpperCase()}`;
      await entryRepo.delete({ reference: refCode });
      await repo.delete({ id });
      return donation;
    });

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'DONATION_DELETED',
      resourceType: 'Donation',
      resourceId: id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: {
        fundId: existing.fundId,
        amount: formatMoney(existing.amount),
      },
    });

    this.realtimeGateway.emitAdminDonationStatusChanged({
      id,
      status: existing.status,
      reviewedAt: existing.reviewedAt,
    });
    this.realtimeGateway.emitPublicContentUpdated('donation-funds', {
      id: existing.fundId,
    });
  }

  async getStatistics() {
    const [
      totalSubmitted,
      totalApproved,
      totalPending,
      totalRejected,
      verifiedAmountRow,
      byStatusRows,
    ] = await Promise.all([
      this.donationRepo.count(),
      this.donationRepo.count({ where: { status: DonationStatus.APPROVED } }),
      this.donationRepo.count({ where: { status: DonationStatus.PENDING } }),
      this.donationRepo.count({ where: { status: DonationStatus.REJECTED } }),
      this.donationRepo
        .createQueryBuilder('d')
        .select('COALESCE(SUM(d.amount), 0)', 'total')
        .where('d.status = :status', { status: DonationStatus.APPROVED })
        .getRawOne<{ total: string }>(),
      this.donationRepo
        .createQueryBuilder('d')
        .select('d.fundId', 'fundId')
        .addSelect('COALESCE(SUM(d.amount), 0)', 'verifiedAmount')
        .addSelect('COUNT(d.id)', 'approvedCount')
        .where('d.status = :status', { status: DonationStatus.APPROVED })
        .groupBy('d.fundId')
        .getRawMany<{
          fundId: string;
          verifiedAmount: string;
          approvedCount: string;
        }>(),
    ]);

    const fundIds = byStatusRows.map((r) => r.fundId);
    const funds =
      fundIds.length > 0
        ? await this.fundRepo.find({
            where: { id: In(fundIds) },
            withDeleted: true,
          })
        : [];
    const fundTitleMap = new Map(funds.map((f) => [f.id, f.title]));

    return {
      totalSubmitted,
      totalApproved,
      totalPending,
      totalRejected,
      totalVerifiedAmount: formatMoney(verifiedAmountRow?.total || '0'),
      verifiedByFund: byStatusRows.map((row) => ({
        fundId: row.fundId,
        fundTitle: fundTitleMap.get(row.fundId) || null,
        approvedCount: Number(row.approvedCount),
        verifiedAmount: formatMoney(row.verifiedAmount || '0'),
      })),
    };
  }

  private async ensureFinancialIncomeEntry(
    manager: DataSource['manager'],
    donation: Donation,
  ): Promise<void> {
    const entryRepo = manager.getRepository(FinancialEntry);
    const refCode = `DON-${donation.id.slice(0, 8).toUpperCase()}`;
    const existing = await entryRepo.findOne({ where: { reference: refCode } });
    if (existing) return;

    const donorLabel = donation.donorName?.trim() || 'সম্মানিত দাতা';
    const fundTitle = donation.fund?.title || 'সাধারণ অনুদান তহবিল';
    const dateStr = (donation.reviewedAt ?? donation.createdAt ?? new Date())
      .toISOString()
      .slice(0, 10);

    const entry = entryRepo.create({
      date: dateStr,
      type: 'income',
      category: 'অনুদান',
      title: `${fundTitle} — ${donorLabel}`,
      amount: formatMoney(donation.amount),
      fundName: fundTitle,
      reference: refCode,
      isPublished: true,
    });
    await entryRepo.save(entry);
  }

  private toAdminDto(d: Donation): AdminDonationResponseDto {
    return {
      id: d.id,
      fundId: d.fundId,
      fundTitle: d.fund?.title ?? null,
      paymentMethodId: d.paymentMethodId,
      paymentMethodName: d.paymentMethod?.name ?? null,
      donorName: d.donorName,
      donorMobile: d.donorMobile,
      amount: formatMoney(d.amount),
      senderAccountNumber: d.senderAccountNumber,
      transactionId: d.transactionId,
      paymentScreenshotUrl: d.paymentScreenshotUrl,
      donorNotes: d.donorNotes,
      status: d.status,
      adminNotes: d.adminNotes,
      reviewedById: d.reviewedById,
      reviewedAt: d.reviewedAt,
      ipAddress: d.ipAddress,
      userAgent: d.userAgent,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    };
  }
}
