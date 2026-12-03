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
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { formatMoney, isPositiveMoney } from '../common/utils/decimal.util';
import { generateSlug } from '../common/utils/slug.util';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  AdminBeneficiaryStoryQueryDto,
  AdminBeneficiaryStoryResponseDto,
  CreateBeneficiaryStoryDto,
  PublicBeneficiaryStoryResponseDto,
  UpdateBeneficiaryStoryDto,
  UpdateBeneficiaryStoryStatusDto,
} from './dto/beneficiary-story.dto';
import { BeneficiaryStory } from './entities/beneficiary-story.entity';

const ALLOWED_SORT_FIELDS = new Set(['displayOrder', 'createdAt', 'title']);

@Injectable()
export class BeneficiaryStoryService {
  constructor(
    @InjectRepository(BeneficiaryStory)
    private readonly storyRepo: Repository<BeneficiaryStory>,
    private readonly auditLogService: AuditLogService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async findPublicFeatured(
    limit = 4,
  ): Promise<PublicBeneficiaryStoryResponseDto[]> {
    const cappedLimit = Math.min(Math.max(limit, 1), 4);
    const items = await this.storyRepo.find({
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
    return items.map((s) => this.toPublicDto(s));
  }

  async findPublicList(query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.storyRepo
      .createQueryBuilder('story')
      .where('story.isActive = :isActive', { isActive: true })
      .andWhere('story.isPublished = :isPublished', { isPublished: true });

    if (query.search) {
      qb.andWhere(
        '(story.title ILIKE :search OR story.shortDescription ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const sortField =
      query.sortBy && ALLOWED_SORT_FIELDS.has(query.sortBy)
        ? query.sortBy
        : 'displayOrder';
    const sortDir = query.sortOrder?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    qb.orderBy(`story.${sortField}`, sortDir)
      .addOrderBy('story.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      data: items.map((s) => this.toPublicDto(s)),
      message: 'Beneficiary stories retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findPublicBySlug(
    slug: string,
  ): Promise<PublicBeneficiaryStoryResponseDto> {
    const story = await this.storyRepo.findOne({
      where: {
        slug,
        isActive: true,
        isPublished: true,
      },
    });
    if (!story) {
      throw new NotFoundException('Beneficiary story not found');
    }
    return this.toPublicDto(story);
  }

  async findAdminList(query: AdminBeneficiaryStoryQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.storyRepo.createQueryBuilder('story');

    if (query.isActive !== undefined) {
      qb.andWhere('story.isActive = :isActive', { isActive: query.isActive });
    }
    if (query.isPublished !== undefined) {
      qb.andWhere('story.isPublished = :isPublished', {
        isPublished: query.isPublished,
      });
    }
    if (query.isFeatured !== undefined) {
      qb.andWhere('story.isFeatured = :isFeatured', {
        isFeatured: query.isFeatured,
      });
    }
    if (query.search) {
      qb.andWhere(
        '(story.title ILIKE :search OR story.beneficiaryName ILIKE :search OR story.slug ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const sortField =
      query.sortBy && ALLOWED_SORT_FIELDS.has(query.sortBy)
        ? query.sortBy
        : 'displayOrder';
    const sortDir = query.sortOrder?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    qb.orderBy(`story.${sortField}`, sortDir)
      .addOrderBy('story.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      data: items.map((s) => this.toAdminDto(s)),
      message: 'Beneficiary stories retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findAdminById(id: string): Promise<AdminBeneficiaryStoryResponseDto> {
    const story = await this.storyRepo.findOne({ where: { id } });
    if (!story) {
      throw new NotFoundException('Beneficiary story not found');
    }
    return this.toAdminDto(story);
  }

  async create(
    dto: CreateBeneficiaryStoryDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminBeneficiaryStoryResponseDto> {
    if (dto.assistanceAmount !== undefined && dto.assistanceAmount !== null) {
      if (!isPositiveMoney(dto.assistanceAmount)) {
        throw new BadRequestException(
          'assistanceAmount must be greater than zero',
        );
      }
    }

    const hasConsent = dto.hasConsent ?? false;
    const isPublished = dto.isPublished ?? false;
    this.validateConsentBeforePublish({
      isPublished,
      hasConsent,
      beneficiaryName: dto.beneficiaryName ?? null,
      coverImageUrl: dto.coverImageUrl ?? null,
      additionalImages: dto.additionalImages ?? [],
    });

    const slug = dto.slug?.trim() || generateSlug(dto.title);
    const existing = await this.storyRepo.findOne({
      where: { slug },
      withDeleted: true,
    });
    if (existing) {
      throw new ConflictException('Beneficiary story slug already exists');
    }

    const story = this.storyRepo.create({
      slug,
      title: dto.title.trim(),
      beneficiaryName: dto.beneficiaryName?.trim() ?? null,
      hasConsent,
      shortDescription: dto.shortDescription,
      fullDescription: dto.fullDescription,
      coverImageUrl: dto.coverImageUrl ?? null,
      additionalImages: dto.additionalImages ?? [],
      assistanceInfo: dto.assistanceInfo ?? null,
      assistanceAmount:
        dto.assistanceAmount !== undefined && dto.assistanceAmount !== null
          ? formatMoney(dto.assistanceAmount)
          : null,
      isActive: dto.isActive ?? true,
      isPublished,
      isFeatured: dto.isFeatured ?? false,
      displayOrder: dto.displayOrder ?? 0,
    });

    const saved = await this.storyRepo.save(story);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'BENEFICIARY_STORY_CREATED',
      resourceType: 'BeneficiaryStory',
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
      this.realtimeGateway.emitPublicContentUpdated('beneficiary-stories', {
        id: saved.id,
        slug: saved.slug,
      });
    }

    return this.toAdminDto(saved);
  }

  async update(
    id: string,
    dto: UpdateBeneficiaryStoryDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminBeneficiaryStoryResponseDto> {
    const story = await this.storyRepo.findOne({ where: { id } });
    if (!story) {
      throw new NotFoundException('Beneficiary story not found');
    }

    if (dto.slug && dto.slug !== story.slug) {
      const existing = await this.storyRepo.findOne({
        where: { slug: dto.slug },
        withDeleted: true,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Beneficiary story slug already exists');
      }
      story.slug = dto.slug;
    }

    if (dto.assistanceAmount !== undefined) {
      if (dto.assistanceAmount === null) {
        story.assistanceAmount = null;
      } else if (!isPositiveMoney(dto.assistanceAmount)) {
        throw new BadRequestException(
          'assistanceAmount must be greater than zero',
        );
      } else {
        story.assistanceAmount = formatMoney(dto.assistanceAmount);
      }
    }

    if (dto.title !== undefined) story.title = dto.title.trim();
    if (dto.beneficiaryName !== undefined)
      story.beneficiaryName = dto.beneficiaryName?.trim() ?? null;
    if (dto.hasConsent !== undefined) story.hasConsent = dto.hasConsent;
    if (dto.shortDescription !== undefined)
      story.shortDescription = dto.shortDescription;
    if (dto.fullDescription !== undefined)
      story.fullDescription = dto.fullDescription;
    if (dto.coverImageUrl !== undefined)
      story.coverImageUrl = dto.coverImageUrl;
    if (dto.additionalImages !== undefined)
      story.additionalImages = dto.additionalImages;
    if (dto.assistanceInfo !== undefined)
      story.assistanceInfo = dto.assistanceInfo;
    if (dto.isActive !== undefined) story.isActive = dto.isActive;
    if (dto.isPublished !== undefined) story.isPublished = dto.isPublished;
    if (dto.isFeatured !== undefined) story.isFeatured = dto.isFeatured;
    if (dto.displayOrder !== undefined) story.displayOrder = dto.displayOrder;

    this.validateConsentBeforePublish({
      isPublished: story.isPublished,
      hasConsent: story.hasConsent,
      beneficiaryName: story.beneficiaryName,
      coverImageUrl: story.coverImageUrl,
      additionalImages: story.additionalImages || [],
    });

    const saved = await this.storyRepo.save(story);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'BENEFICIARY_STORY_UPDATED',
      resourceType: 'BeneficiaryStory',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    if (saved.isActive && saved.isPublished) {
      this.realtimeGateway.emitPublicContentUpdated('beneficiary-stories', {
        id: saved.id,
        slug: saved.slug,
      });
    } else {
      this.realtimeGateway.emitPublicContentDeleted('beneficiary-stories', {
        id: saved.id,
        slug: saved.slug,
      });
    }

    return this.toAdminDto(saved);
  }

  async updateStatus(
    id: string,
    dto: UpdateBeneficiaryStoryStatusDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminBeneficiaryStoryResponseDto> {
    return this.update(id, dto, adminId, meta);
  }

  async remove(
    id: string,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<void> {
    const story = await this.storyRepo.findOne({ where: { id } });
    if (!story) {
      throw new NotFoundException('Beneficiary story not found');
    }

    await this.storyRepo.softDelete({ id });

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'BENEFICIARY_STORY_DELETED',
      resourceType: 'BeneficiaryStory',
      resourceId: id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    this.realtimeGateway.emitPublicContentDeleted('beneficiary-stories', {
      id,
      slug: story.slug,
    });
  }

  private validateConsentBeforePublish(params: {
    isPublished: boolean;
    hasConsent: boolean;
    beneficiaryName: string | null;
    coverImageUrl: string | null;
    additionalImages: string[];
  }): void {
    const hasIdentifiableInfo = Boolean(
      params.beneficiaryName ||
        params.coverImageUrl ||
        params.additionalImages.length > 0,
    );
    if (params.isPublished && hasIdentifiableInfo && !params.hasConsent) {
      throw new BadRequestException(
        'Beneficiary consent is required before publishing identifiable information or photographs',
      );
    }
  }

  private toPublicDto(
    story: BeneficiaryStory,
  ): PublicBeneficiaryStoryResponseDto {
    return {
      id: story.id,
      slug: story.slug,
      title: story.title,
      beneficiaryName: story.hasConsent ? story.beneficiaryName : null,
      shortDescription: story.shortDescription,
      fullDescription: story.fullDescription,
      coverImageUrl: story.hasConsent ? story.coverImageUrl : null,
      additionalImages: story.hasConsent ? story.additionalImages || [] : [],
      assistanceInfo: story.assistanceInfo,
      assistanceAmount: story.assistanceAmount
        ? formatMoney(story.assistanceAmount)
        : null,
      isFeatured: story.isFeatured,
      displayOrder: story.displayOrder,
      createdAt: story.createdAt,
    };
  }

  private toAdminDto(
    story: BeneficiaryStory,
  ): AdminBeneficiaryStoryResponseDto {
    return {
      id: story.id,
      slug: story.slug,
      title: story.title,
      beneficiaryName: story.beneficiaryName,
      hasConsent: story.hasConsent,
      shortDescription: story.shortDescription,
      fullDescription: story.fullDescription,
      coverImageUrl: story.coverImageUrl,
      additionalImages: story.additionalImages || [],
      assistanceInfo: story.assistanceInfo,
      assistanceAmount: story.assistanceAmount
        ? formatMoney(story.assistanceAmount)
        : null,
      isActive: story.isActive,
      isPublished: story.isPublished,
      isFeatured: story.isFeatured,
      displayOrder: story.displayOrder,
      createdAt: story.createdAt,
      updatedAt: story.updatedAt,
    };
  }
}
