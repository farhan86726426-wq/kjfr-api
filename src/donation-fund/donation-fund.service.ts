import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import { RequestMetadata } from '../common/decorators/request-meta.decorator';
import { buildPaginationMeta } from '../common/dto/api-response.dto';
import { formatMoney, isPositiveMoney } from '../common/utils/decimal.util';
import { generateSlug } from '../common/utils/slug.util';
import { Donation, DonationStatus } from '../donation/entities/donation.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  AdminDonationFundQueryDto,
  AdminDonationFundResponseDto,
  CreateDonationFundDto,
  PublicDonationFundQueryDto,
  PublicDonationFundResponseDto,
  UpdateDonationFundDto,
  UpdateDonationFundStatusDto,
} from './dto/donation-fund.dto';
import { DonationFund } from './entities/donation-fund.entity';

const ALLOWED_SORT_FIELDS = new Set([
  'displayOrder',
  'createdAt',
  'title',
  'targetAmount',
]);

@Injectable()
export class DonationFundService {
  constructor(
    @InjectRepository(DonationFund)
    private readonly fundRepo: Repository<DonationFund>,
    @InjectRepository(Donation)
    private readonly donationRepo: Repository<Donation>,
    private readonly auditLogService: AuditLogService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async findPublicList(query: PublicDonationFundQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.fundRepo
      .createQueryBuilder('fund')
      .where('fund.isActive = :isActive', { isActive: true })
      .andWhere('fund.isPublished = :isPublished', { isPublished: true });

    if (query.donationEnabled !== undefined) {
      qb.andWhere('fund.isDonationEnabled = :isDonationEnabled', {
        isDonationEnabled: query.donationEnabled,
      });
    }

    if (query.search) {
      qb.andWhere(
        '(fund.title ILIKE :search OR fund.titleEn ILIKE :search OR fund.descriptionBn ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const sortField =
      query.sortBy && ALLOWED_SORT_FIELDS.has(query.sortBy)
        ? query.sortBy
        : 'displayOrder';
    const sortDir = query.sortOrder?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    qb.orderBy(`fund.${sortField}`, sortDir)
      .addOrderBy('fund.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    const totalsMap = await this.getVerifiedTotalsByFundIds(
      items.map((f) => f.id),
    );

    const data = items.map((fund) =>
      this.toPublicDto(fund, totalsMap.get(fund.id) || '0.00'),
    );

    return {
      data,
      message: 'Donation funds retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findPublicFeatured(limit = 4): Promise<PublicDonationFundResponseDto[]> {
    const cappedLimit = Math.min(Math.max(limit, 1), 4);
    const items = await this.fundRepo.find({
      where: {
        isActive: true,
        isPublished: true,
        isFeatured: true,
      },
      order: {
        displayOrder: 'ASC',
        createdAt: 'DESC',
      },
      take: cappedLimit,
    });

    const totalsMap = await this.getVerifiedTotalsByFundIds(
      items.map((f) => f.id),
    );

    return items.map((fund) =>
      this.toPublicDto(fund, totalsMap.get(fund.id) || '0.00'),
    );
  }

  async findPublicBySlug(slug: string): Promise<PublicDonationFundResponseDto> {
    const fund = await this.fundRepo.findOne({
      where: {
        slug,
        isActive: true,
        isPublished: true,
      },
    });

    if (!fund) {
      throw new NotFoundException('Donation fund not found');
    }

    const totalsMap = await this.getVerifiedTotalsByFundIds([fund.id]);
    return this.toPublicDto(fund, totalsMap.get(fund.id) || '0.00');
  }

  async findAdminList(query: AdminDonationFundQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.fundRepo.createQueryBuilder('fund');

    if (query.isActive !== undefined) {
      qb.andWhere('fund.isActive = :isActive', { isActive: query.isActive });
    }
    if (query.isPublished !== undefined) {
      qb.andWhere('fund.isPublished = :isPublished', {
        isPublished: query.isPublished,
      });
    }
    if (query.isDonationEnabled !== undefined) {
      qb.andWhere('fund.isDonationEnabled = :isDonationEnabled', {
        isDonationEnabled: query.isDonationEnabled,
      });
    }
    if (query.isFeatured !== undefined) {
      qb.andWhere('fund.isFeatured = :isFeatured', {
        isFeatured: query.isFeatured,
      });
    }
    if (query.search) {
      qb.andWhere(
        '(fund.title ILIKE :search OR fund.titleEn ILIKE :search OR fund.slug ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const sortField =
      query.sortBy && ALLOWED_SORT_FIELDS.has(query.sortBy)
        ? query.sortBy
        : 'displayOrder';
    const sortDir = query.sortOrder?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    qb.orderBy(`fund.${sortField}`, sortDir)
      .addOrderBy('fund.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    const totalsMap = await this.getVerifiedTotalsByFundIds(
      items.map((f) => f.id),
    );

    return {
      data: items.map((fund) =>
        this.toAdminDto(fund, totalsMap.get(fund.id) || '0.00'),
      ),
      message: 'Donation funds retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findAdminById(id: string): Promise<AdminDonationFundResponseDto> {
    const fund = await this.fundRepo.findOne({ where: { id } });
    if (!fund) {
      throw new NotFoundException('Donation fund not found');
    }
    const totalsMap = await this.getVerifiedTotalsByFundIds([fund.id]);
    return this.toAdminDto(fund, totalsMap.get(fund.id) || '0.00');
  }

  async create(
    dto: CreateDonationFundDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminDonationFundResponseDto> {
    if (dto.targetAmount !== undefined && dto.targetAmount !== null) {
      if (!isPositiveMoney(dto.targetAmount)) {
        throw new BadRequestException('targetAmount must be greater than zero');
      }
    }

    const slug = dto.slug?.trim() || generateSlug(dto.titleEn || dto.title);
    const existingSlug = await this.fundRepo.findOne({
      where: { slug },
      withDeleted: true,
    });
    if (existingSlug) {
      throw new ConflictException('Donation fund slug already exists');
    }

    const fund = this.fundRepo.create({
      slug,
      title: dto.title.trim(),
      titleEn: dto.titleEn?.trim() ?? null,
      shortDescription: dto.shortDescription ?? null,
      descriptionBn: dto.descriptionBn,
      imageUrl: dto.imageUrl ?? null,
      targetAmount:
        dto.targetAmount !== undefined && dto.targetAmount !== null
          ? formatMoney(dto.targetAmount)
          : null,
      displayOrder: dto.displayOrder ?? 0,
      isActive: dto.isActive ?? true,
      isPublished: dto.isPublished ?? false,
      isDonationEnabled: dto.isDonationEnabled ?? true,
      isFeatured: dto.isFeatured ?? false,
    });

    const saved = await this.fundRepo.save(fund);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'DONATION_FUND_CREATED',
      resourceType: 'DonationFund',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: { slug: saved.slug },
    });

    if (saved.isActive && saved.isPublished) {
      this.realtimeGateway.emitPublicContentUpdated('donation-funds', {
        id: saved.id,
        slug: saved.slug,
      });
    }

    return this.toAdminDto(saved, '0.00');
  }

  async update(
    id: string,
    dto: UpdateDonationFundDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminDonationFundResponseDto> {
    const fund = await this.fundRepo.findOne({ where: { id } });
    if (!fund) {
      throw new NotFoundException('Donation fund not found');
    }

    if (dto.slug && dto.slug !== fund.slug) {
      const existing = await this.fundRepo.findOne({
        where: { slug: dto.slug },
        withDeleted: true,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Donation fund slug already exists');
      }
      fund.slug = dto.slug;
    }

    if (dto.targetAmount !== undefined) {
      if (dto.targetAmount === null) {
        fund.targetAmount = null;
      } else if (!isPositiveMoney(dto.targetAmount)) {
        throw new BadRequestException('targetAmount must be greater than zero');
      } else {
        fund.targetAmount = formatMoney(dto.targetAmount);
      }
    }

    if (dto.title !== undefined) fund.title = dto.title.trim();
    if (dto.titleEn !== undefined) fund.titleEn = dto.titleEn?.trim() ?? null;
    if (dto.shortDescription !== undefined)
      fund.shortDescription = dto.shortDescription;
    if (dto.descriptionBn !== undefined) fund.descriptionBn = dto.descriptionBn;
    if (dto.imageUrl !== undefined) fund.imageUrl = dto.imageUrl;
    if (dto.displayOrder !== undefined) fund.displayOrder = dto.displayOrder;
    if (dto.isActive !== undefined) fund.isActive = dto.isActive;
    if (dto.isPublished !== undefined) fund.isPublished = dto.isPublished;
    if (dto.isDonationEnabled !== undefined)
      fund.isDonationEnabled = dto.isDonationEnabled;
    if (dto.isFeatured !== undefined) fund.isFeatured = dto.isFeatured;

    const saved = await this.fundRepo.save(fund);
    const totalsMap = await this.getVerifiedTotalsByFundIds([saved.id]);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'DONATION_FUND_UPDATED',
      resourceType: 'DonationFund',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    if (saved.isActive && saved.isPublished) {
      this.realtimeGateway.emitPublicContentUpdated('donation-funds', {
        id: saved.id,
        slug: saved.slug,
      });
    } else {
      this.realtimeGateway.emitPublicContentDeleted('donation-funds', {
        id: saved.id,
        slug: saved.slug,
      });
    }

    return this.toAdminDto(saved, totalsMap.get(saved.id) || '0.00');
  }

  async updateStatus(
    id: string,
    dto: UpdateDonationFundStatusDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminDonationFundResponseDto> {
    return this.update(id, dto, adminId, meta);
  }

  async remove(
    id: string,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<void> {
    const fund = await this.fundRepo.findOne({ where: { id } });
    if (!fund) {
      throw new NotFoundException('Donation fund not found');
    }

    await this.fundRepo.softDelete({ id });

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'DONATION_FUND_DELETED',
      resourceType: 'DonationFund',
      resourceId: id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    this.realtimeGateway.emitPublicContentDeleted('donation-funds', {
      id,
      slug: fund.slug,
    });
  }

  async getVerifiedTotalsByFundIds(
    fundIds: string[],
  ): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    if (fundIds.length === 0) {
      return map;
    }

    const rows = await this.donationRepo
      .createQueryBuilder('d')
      .select('d.fundId', 'fundId')
      .addSelect('COALESCE(SUM(d.amount), 0)', 'total')
      .where('d.fundId IN (:...fundIds)', { fundIds })
      .andWhere('d.status = :status', { status: DonationStatus.APPROVED })
      .groupBy('d.fundId')
      .getRawMany<{ fundId: string; total: string }>();

    for (const row of rows) {
      map.set(row.fundId, formatMoney(row.total || '0'));
    }

    return map;
  }

  private toPublicDto(
    fund: DonationFund,
    verifiedRaisedAmount: string,
  ): PublicDonationFundResponseDto {
    return {
      id: fund.id,
      slug: fund.slug,
      title: fund.title,
      titleEn: fund.titleEn,
      shortDescription: fund.shortDescription,
      descriptionBn: fund.descriptionBn,
      imageUrl: fund.imageUrl,
      targetAmount: fund.targetAmount ? formatMoney(fund.targetAmount) : null,
      verifiedRaisedAmount,
      isDonationEnabled: fund.isDonationEnabled,
      isFeatured: fund.isFeatured,
      displayOrder: fund.displayOrder,
    };
  }

  private toAdminDto(
    fund: DonationFund,
    verifiedRaisedAmount: string,
  ): AdminDonationFundResponseDto {
    return {
      ...this.toPublicDto(fund, verifiedRaisedAmount),
      isActive: fund.isActive,
      isPublished: fund.isPublished,
      createdAt: fund.createdAt,
      updatedAt: fund.updatedAt,
    };
  }
}
