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
import { generateSlug } from '../common/utils/slug.util';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  AdminActivityQueryDto,
  AdminActivityResponseDto,
  CreateActivityDto,
  PublicActivityQueryDto,
  PublicActivityResponseDto,
  UpdateActivityDto,
  UpdateActivityStatusDto,
} from './dto/activity.dto';
import { Activity, ActivityStatus } from './entities/activity.entity';

const ALLOWED_SORT_FIELDS = new Set([
  'displayOrder',
  'createdAt',
  'startDate',
  'title',
]);

@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
    private readonly auditLogService: AuditLogService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async findPublicList(query: PublicActivityQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.activityRepo
      .createQueryBuilder('activity')
      .where('activity.isPublished = :isPublished', { isPublished: true })
      .andWhere('activity.status != :archived', {
        archived: ActivityStatus.ARCHIVED,
      });

    if (query.status) {
      qb.andWhere('activity.status = :status', { status: query.status });
    }
    if (query.search) {
      qb.andWhere(
        '(activity.title ILIKE :search OR activity.shortDescription ILIKE :search OR activity.location ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const sortField =
      query.sortBy && ALLOWED_SORT_FIELDS.has(query.sortBy)
        ? query.sortBy
        : 'displayOrder';
    const sortDir = query.sortOrder?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    qb.orderBy(`activity.${sortField}`, sortDir)
      .addOrderBy('activity.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      data: items.map((a) => this.toPublicDto(a)),
      message: 'Activities retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findPublicOngoing(query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const [items, totalItems] = await this.activityRepo.findAndCount({
      where: {
        isPublished: true,
        status: ActivityStatus.ONGOING,
      },
      order: {
        displayOrder: 'ASC',
        createdAt: 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: items.map((a) => this.toPublicDto(a)),
      message: 'Ongoing activities retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findPublicBySlug(slug: string): Promise<PublicActivityResponseDto> {
    const activity = await this.activityRepo
      .createQueryBuilder('activity')
      .where('activity.slug = :slug', { slug })
      .andWhere('activity.isPublished = :isPublished', { isPublished: true })
      .andWhere('activity.status != :archived', {
        archived: ActivityStatus.ARCHIVED,
      })
      .getOne();

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }
    return this.toPublicDto(activity);
  }

  async findAdminList(query: AdminActivityQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.activityRepo.createQueryBuilder('activity');
    if (query.status) {
      qb.andWhere('activity.status = :status', { status: query.status });
    }
    if (query.isPublished !== undefined) {
      qb.andWhere('activity.isPublished = :isPublished', {
        isPublished: query.isPublished,
      });
    }
    if (query.search) {
      qb.andWhere(
        '(activity.title ILIKE :search OR activity.location ILIKE :search OR activity.slug ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const sortField =
      query.sortBy && ALLOWED_SORT_FIELDS.has(query.sortBy)
        ? query.sortBy
        : 'displayOrder';
    const sortDir = query.sortOrder?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    qb.orderBy(`activity.${sortField}`, sortDir)
      .addOrderBy('activity.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      data: items.map((a) => this.toAdminDto(a)),
      message: 'Activities retrieved successfully',
      meta: buildPaginationMeta(totalItems, page, limit),
    };
  }

  async findAdminById(id: string): Promise<AdminActivityResponseDto> {
    const activity = await this.activityRepo.findOne({ where: { id } });
    if (!activity) {
      throw new NotFoundException('Activity not found');
    }
    return this.toAdminDto(activity);
  }

  async create(
    dto: CreateActivityDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminActivityResponseDto> {
    const startDate = dto.startDate ? new Date(dto.startDate) : null;
    const endDate = dto.endDate ? new Date(dto.endDate) : null;
    if (startDate && endDate && endDate < startDate) {
      throw new BadRequestException('endDate cannot be before startDate');
    }

    const slug = dto.slug?.trim() || generateSlug(dto.title);
    const existing = await this.activityRepo.findOne({
      where: { slug },
      withDeleted: true,
    });
    if (existing) {
      throw new ConflictException('Activity slug already exists');
    }

    const activity = this.activityRepo.create({
      slug,
      title: dto.title.trim(),
      category: dto.category?.trim() || null,
      shortDescription: dto.shortDescription ?? null,
      description: dto.description,
      coverImageUrl: dto.coverImageUrl ?? null,
      additionalImages: dto.additionalImages ?? [],
      location: dto.location ?? null,
      beneficiaryCount: dto.beneficiaryCount ?? null,
      fundId: dto.fundId?.trim() || null,
      beneficiariesNote: dto.beneficiariesNote?.trim() || null,
      monitoringNote: dto.monitoringNote?.trim() || null,
      startDate,
      endDate,
      status: dto.status ?? ActivityStatus.ONGOING,
      isPublished: dto.isPublished ?? false,
      displayOrder: dto.displayOrder ?? 0,
    });

    const saved = await this.activityRepo.save(activity);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'ACTIVITY_CREATED',
      resourceType: 'Activity',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: { slug: saved.slug, status: saved.status },
    });

    if (saved.isPublished && saved.status !== ActivityStatus.ARCHIVED) {
      this.realtimeGateway.emitPublicContentUpdated('activities', {
        id: saved.id,
        slug: saved.slug,
      });
    }

    return this.toAdminDto(saved);
  }

  async update(
    id: string,
    dto: UpdateActivityDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminActivityResponseDto> {
    const activity = await this.activityRepo.findOne({ where: { id } });
    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    if (dto.slug && dto.slug !== activity.slug) {
      const existing = await this.activityRepo.findOne({
        where: { slug: dto.slug },
        withDeleted: true,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Activity slug already exists');
      }
      activity.slug = dto.slug;
    }

    if (dto.title !== undefined) activity.title = dto.title.trim();
    if (dto.category !== undefined)
      activity.category = dto.category?.trim() || null;
    if (dto.shortDescription !== undefined)
      activity.shortDescription = dto.shortDescription;
    if (dto.description !== undefined) activity.description = dto.description;
    if (dto.coverImageUrl !== undefined)
      activity.coverImageUrl = dto.coverImageUrl;
    if (dto.additionalImages !== undefined)
      activity.additionalImages = dto.additionalImages;
    if (dto.location !== undefined) activity.location = dto.location;
    if (dto.beneficiaryCount !== undefined)
      activity.beneficiaryCount = dto.beneficiaryCount;
    if (dto.fundId !== undefined)
      activity.fundId = dto.fundId?.trim() || null;
    if (dto.beneficiariesNote !== undefined)
      activity.beneficiariesNote = dto.beneficiariesNote?.trim() || null;
    if (dto.monitoringNote !== undefined)
      activity.monitoringNote = dto.monitoringNote?.trim() || null;
    if (dto.startDate !== undefined)
      activity.startDate = dto.startDate ? new Date(dto.startDate) : null;
    if (dto.endDate !== undefined)
      activity.endDate = dto.endDate ? new Date(dto.endDate) : null;
    if (
      activity.startDate &&
      activity.endDate &&
      activity.endDate < activity.startDate
    ) {
      throw new BadRequestException('endDate cannot be before startDate');
    }
    if (dto.status !== undefined) activity.status = dto.status;
    if (dto.isPublished !== undefined) activity.isPublished = dto.isPublished;
    if (dto.displayOrder !== undefined)
      activity.displayOrder = dto.displayOrder;

    const saved = await this.activityRepo.save(activity);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'ACTIVITY_UPDATED',
      resourceType: 'Activity',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    if (saved.isPublished && saved.status !== ActivityStatus.ARCHIVED) {
      this.realtimeGateway.emitPublicContentUpdated('activities', {
        id: saved.id,
        slug: saved.slug,
      });
    } else {
      this.realtimeGateway.emitPublicContentDeleted('activities', {
        id: saved.id,
        slug: saved.slug,
      });
    }

    return this.toAdminDto(saved);
  }

  async updateStatus(
    id: string,
    dto: UpdateActivityStatusDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminActivityResponseDto> {
    return this.update(id, dto, adminId, meta);
  }

  async remove(
    id: string,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<void> {
    const activity = await this.activityRepo.findOne({ where: { id } });
    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    await this.activityRepo.softDelete({ id });

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'ACTIVITY_DELETED',
      resourceType: 'Activity',
      resourceId: id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    this.realtimeGateway.emitPublicContentDeleted('activities', {
      id,
      slug: activity.slug,
    });
  }

  private toPublicDto(a: Activity): PublicActivityResponseDto {
    return {
      id: a.id,
      slug: a.slug,
      title: a.title,
      category: a.category,
      shortDescription: a.shortDescription,
      description: a.description,
      coverImageUrl: a.coverImageUrl,
      additionalImages: a.additionalImages || [],
      location: a.location,
      beneficiaryCount: a.beneficiaryCount,
      fundId: a.fundId,
      beneficiariesNote: a.beneficiariesNote,
      monitoringNote: a.monitoringNote,
      startDate: a.startDate,
      endDate: a.endDate,
      status: a.status,
      displayOrder: a.displayOrder,
      createdAt: a.createdAt,
    };
  }

  private toAdminDto(a: Activity): AdminActivityResponseDto {
    return {
      ...this.toPublicDto(a),
      isPublished: a.isPublished,
      updatedAt: a.updatedAt,
    };
  }
}
