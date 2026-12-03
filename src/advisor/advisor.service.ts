import {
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
import { generateSlug } from '../common/utils/slug.util';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  AdminAdvisorQueryDto,
  AdminAdvisorResponseDto,
  CreateAdvisorDto,
  PublicAdvisorResponseDto,
  UpdateAdvisorDto,
  UpdateAdvisorStatusDto,
} from './dto/advisor.dto';
import { Advisor } from './entities/advisor.entity';

const ALLOWED_SORT_FIELDS = new Set(['displayOrder', 'createdAt', 'fullName']);

@Injectable()
export class AdvisorService {
  constructor(
    @InjectRepository(Advisor)
    private readonly advisorRepo: Repository<Advisor>,
    private readonly auditLogService: AuditLogService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async findPublicList(query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.advisorRepo
      .createQueryBuilder('advisor')
      .where('advisor.isActive = :isActive', { isActive: true })
      .andWhere('advisor.isPublished = :isPublished', { isPublished: true });

    if (query.search) {
      qb.andWhere(
        '(advisor.fullName ILIKE :search OR advisor.designation ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const sortField =
      query.sortBy && ALLOWED_SORT_FIELDS.has(query.sortBy)
        ? query.sortBy
        : 'displayOrder';
    const sortDir = query.sortOrder?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    qb.orderBy(`advisor.${sortField}`, sortDir)
      .addOrderBy('advisor.createdAt', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      data: items.map((a) => this.toPublicDto(a)),
      message: 'Advisors retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findPublicFeatured(limit = 4): Promise<PublicAdvisorResponseDto[]> {
    const cappedLimit = Math.min(Math.max(limit, 1), 4);
    const items = await this.advisorRepo.find({
      where: {
        isActive: true,
        isPublished: true,
        isFeatured: true,
      },
      order: {
        displayOrder: 'ASC',
        createdAt: 'ASC',
      },
      take: cappedLimit,
    });
    return items.map((a) => this.toPublicDto(a));
  }

  async findPublicBySlug(slug: string): Promise<PublicAdvisorResponseDto> {
    const advisor = await this.advisorRepo.findOne({
      where: {
        slug,
        isActive: true,
        isPublished: true,
      },
    });
    if (!advisor) {
      throw new NotFoundException('Advisor not found');
    }
    return this.toPublicDto(advisor);
  }

  async findAdminList(query: AdminAdvisorQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.advisorRepo.createQueryBuilder('advisor');
    if (query.isActive !== undefined) {
      qb.andWhere('advisor.isActive = :isActive', { isActive: query.isActive });
    }
    if (query.isPublished !== undefined) {
      qb.andWhere('advisor.isPublished = :isPublished', {
        isPublished: query.isPublished,
      });
    }
    if (query.isFeatured !== undefined) {
      qb.andWhere('advisor.isFeatured = :isFeatured', {
        isFeatured: query.isFeatured,
      });
    }
    if (query.search) {
      qb.andWhere(
        '(advisor.fullName ILIKE :search OR advisor.designation ILIKE :search OR advisor.slug ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const sortField =
      query.sortBy && ALLOWED_SORT_FIELDS.has(query.sortBy)
        ? query.sortBy
        : 'displayOrder';
    const sortDir = query.sortOrder?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    qb.orderBy(`advisor.${sortField}`, sortDir)
      .addOrderBy('advisor.createdAt', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      data: items.map((a) => this.toAdminDto(a)),
      message: 'Advisors retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findAdminById(id: string): Promise<AdminAdvisorResponseDto> {
    const advisor = await this.advisorRepo.findOne({ where: { id } });
    if (!advisor) {
      throw new NotFoundException('Advisor not found');
    }
    return this.toAdminDto(advisor);
  }

  async create(
    dto: CreateAdvisorDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminAdvisorResponseDto> {
    const slug = dto.slug?.trim() || generateSlug(dto.fullName);
    const existing = await this.advisorRepo.findOne({
      where: { slug },
      withDeleted: true,
    });
    if (existing) {
      throw new ConflictException('Advisor slug already exists');
    }

    const advisor = this.advisorRepo.create({
      slug,
      fullName: dto.fullName.trim(),
      designation: dto.designation.trim(),
      profileImageUrl: dto.profileImageUrl ?? null,
      shortBiography: dto.shortBiography,
      detailedBiography: dto.detailedBiography ?? null,
      contactEmail: dto.contactEmail?.trim() ?? null,
      contactPhone: dto.contactPhone?.trim() ?? null,
      displayOrder: dto.displayOrder ?? 0,
      isActive: dto.isActive ?? true,
      isFeatured: dto.isFeatured ?? false,
      isPublished: dto.isPublished ?? false,
    });

    const saved = await this.advisorRepo.save(advisor);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'ADVISOR_CREATED',
      resourceType: 'Advisor',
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
      this.realtimeGateway.emitPublicContentUpdated('advisors', {
        id: saved.id,
        slug: saved.slug,
      });
    }

    return this.toAdminDto(saved);
  }

  async update(
    id: string,
    dto: UpdateAdvisorDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminAdvisorResponseDto> {
    const advisor = await this.advisorRepo.findOne({ where: { id } });
    if (!advisor) {
      throw new NotFoundException('Advisor not found');
    }

    if (dto.slug && dto.slug !== advisor.slug) {
      const existing = await this.advisorRepo.findOne({
        where: { slug: dto.slug },
        withDeleted: true,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Advisor slug already exists');
      }
      advisor.slug = dto.slug;
    }

    if (dto.fullName !== undefined) advisor.fullName = dto.fullName.trim();
    if (dto.designation !== undefined)
      advisor.designation = dto.designation.trim();
    if (dto.profileImageUrl !== undefined)
      advisor.profileImageUrl = dto.profileImageUrl;
    if (dto.shortBiography !== undefined)
      advisor.shortBiography = dto.shortBiography;
    if (dto.detailedBiography !== undefined)
      advisor.detailedBiography = dto.detailedBiography;
    if (dto.contactEmail !== undefined)
      advisor.contactEmail = dto.contactEmail?.trim() ?? null;
    if (dto.contactPhone !== undefined)
      advisor.contactPhone = dto.contactPhone?.trim() ?? null;
    if (dto.displayOrder !== undefined)
      advisor.displayOrder = dto.displayOrder;
    if (dto.isActive !== undefined) advisor.isActive = dto.isActive;
    if (dto.isFeatured !== undefined) advisor.isFeatured = dto.isFeatured;
    if (dto.isPublished !== undefined) advisor.isPublished = dto.isPublished;

    const saved = await this.advisorRepo.save(advisor);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'ADVISOR_UPDATED',
      resourceType: 'Advisor',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    if (saved.isActive && saved.isPublished) {
      this.realtimeGateway.emitPublicContentUpdated('advisors', {
        id: saved.id,
        slug: saved.slug,
      });
    } else {
      this.realtimeGateway.emitPublicContentDeleted('advisors', {
        id: saved.id,
        slug: saved.slug,
      });
    }

    return this.toAdminDto(saved);
  }

  async updateStatus(
    id: string,
    dto: UpdateAdvisorStatusDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminAdvisorResponseDto> {
    return this.update(id, dto, adminId, meta);
  }

  async remove(
    id: string,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<void> {
    const advisor = await this.advisorRepo.findOne({ where: { id } });
    if (!advisor) {
      throw new NotFoundException('Advisor not found');
    }

    await this.advisorRepo.softDelete({ id });

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'ADVISOR_DELETED',
      resourceType: 'Advisor',
      resourceId: id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    this.realtimeGateway.emitPublicContentDeleted('advisors', {
      id,
      slug: advisor.slug,
    });
  }

  private toPublicDto(a: Advisor): PublicAdvisorResponseDto {
    return {
      id: a.id,
      slug: a.slug,
      fullName: a.fullName,
      designation: a.designation,
      profileImageUrl: a.profileImageUrl,
      shortBiography: a.shortBiography,
      detailedBiography: a.detailedBiography,
      contactEmail: a.contactEmail,
      contactPhone: a.contactPhone,
      displayOrder: a.displayOrder,
      isFeatured: a.isFeatured,
    };
  }

  private toAdminDto(a: Advisor): AdminAdvisorResponseDto {
    return {
      ...this.toPublicDto(a),
      isActive: a.isActive,
      isPublished: a.isPublished,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    };
  }
}
