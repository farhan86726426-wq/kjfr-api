import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import { RequestMetadata } from '../common/decorators/request-meta.decorator';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  AdminHeroResponseDto,
  PublicHeroResponseDto,
  UpsertHeroDto,
} from './dto/hero.dto';
import { HeroContent } from './entities/hero-content.entity';

const HERO_SINGLETON_KEY = 'homepage';

@Injectable()
export class HeroService {
  constructor(
    @InjectRepository(HeroContent)
    private readonly heroRepo: Repository<HeroContent>,
    private readonly auditLogService: AuditLogService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async getPublicHero(): Promise<PublicHeroResponseDto | null> {
    const hero = await this.heroRepo.findOne({
      where: {
        singletonKey: HERO_SINGLETON_KEY,
        isActive: true,
        isPublished: true,
      },
    });

    if (!hero) {
      return null;
    }

    return {
      id: hero.id,
      headingBn: hero.headingBn,
      headingEn: hero.headingEn,
      subtitle: hero.subtitle,
      description: hero.description,
      founderName: hero.founderName,
      founderTitle: hero.founderTitle,
      founderOrganization: hero.founderOrganization,
      imageUrl: hero.imageUrl,
      mobileImageUrl: hero.mobileImageUrl,
      desktopWidthPx: hero.desktopWidthPx,
      desktopHeightPx: hero.desktopHeightPx,
      mobileWidthPx: hero.mobileWidthPx,
      mobileHeightPx: hero.mobileHeightPx,
      primaryButtonText: hero.primaryButtonText,
      primaryButtonUrl: hero.primaryButtonUrl,
      secondaryButtonText: hero.secondaryButtonText,
      secondaryButtonUrl: hero.secondaryButtonUrl,
      updatedAt: hero.updatedAt,
    };
  }

  async getAdminHero(): Promise<AdminHeroResponseDto | null> {
    const hero = await this.heroRepo.findOne({
      where: { singletonKey: HERO_SINGLETON_KEY },
    });

    if (!hero) {
      return null;
    }

    return this.toAdminDto(hero);
  }

  async upsertAdminHero(
    dto: UpsertHeroDto,
    adminId: string,
    meta: RequestMetadata,
  ): Promise<AdminHeroResponseDto> {
    let hero = await this.heroRepo.findOne({
      where: { singletonKey: HERO_SINGLETON_KEY },
    });

    if (!hero) {
      hero = this.heroRepo.create({
        singletonKey: HERO_SINGLETON_KEY,
        headingBn: dto.headingBn,
        headingEn: dto.headingEn ?? null,
        subtitle: dto.subtitle ?? null,
        description: dto.description ?? null,
        founderName: dto.founderName ?? null,
        founderTitle: dto.founderTitle ?? null,
        founderOrganization: dto.founderOrganization ?? null,
        imageUrl: dto.imageUrl ?? null,
        mobileImageUrl: dto.mobileImageUrl ?? null,
        desktopWidthPx: dto.desktopWidthPx ?? null,
        desktopHeightPx: dto.desktopHeightPx ?? null,
        mobileWidthPx: dto.mobileWidthPx ?? null,
        mobileHeightPx: dto.mobileHeightPx ?? null,
        primaryButtonText: dto.primaryButtonText ?? null,
        primaryButtonUrl: dto.primaryButtonUrl ?? null,
        secondaryButtonText: dto.secondaryButtonText ?? null,
        secondaryButtonUrl: dto.secondaryButtonUrl ?? null,
        isActive: dto.isActive ?? true,
        isPublished: dto.isPublished ?? true,
      });
    } else {
      hero.headingBn = dto.headingBn;
      if (dto.headingEn !== undefined) hero.headingEn = dto.headingEn;
      if (dto.subtitle !== undefined) hero.subtitle = dto.subtitle;
      if (dto.description !== undefined) hero.description = dto.description;
      if (dto.founderName !== undefined) hero.founderName = dto.founderName;
      if (dto.founderTitle !== undefined) hero.founderTitle = dto.founderTitle;
      if (dto.founderOrganization !== undefined)
        hero.founderOrganization = dto.founderOrganization;
      if (dto.imageUrl !== undefined) hero.imageUrl = dto.imageUrl;
      if (dto.mobileImageUrl !== undefined)
        hero.mobileImageUrl = dto.mobileImageUrl;
      if (dto.desktopWidthPx !== undefined)
        hero.desktopWidthPx = dto.desktopWidthPx;
      if (dto.desktopHeightPx !== undefined)
        hero.desktopHeightPx = dto.desktopHeightPx;
      if (dto.mobileWidthPx !== undefined)
        hero.mobileWidthPx = dto.mobileWidthPx;
      if (dto.mobileHeightPx !== undefined)
        hero.mobileHeightPx = dto.mobileHeightPx;
      if (dto.primaryButtonText !== undefined)
        hero.primaryButtonText = dto.primaryButtonText;
      if (dto.primaryButtonUrl !== undefined)
        hero.primaryButtonUrl = dto.primaryButtonUrl;
      if (dto.secondaryButtonText !== undefined)
        hero.secondaryButtonText = dto.secondaryButtonText;
      if (dto.secondaryButtonUrl !== undefined)
        hero.secondaryButtonUrl = dto.secondaryButtonUrl;
      if (dto.isActive !== undefined) hero.isActive = dto.isActive;
      if (dto.isPublished !== undefined) hero.isPublished = dto.isPublished;
    }

    const saved = await this.heroRepo.save(hero);

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'HERO_UPDATED',
      resourceType: 'HeroContent',
      resourceId: saved.id,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: {
        isActive: saved.isActive,
        isPublished: saved.isPublished,
      },
    });

    if (saved.isActive && saved.isPublished) {
      this.realtimeGateway.emitPublicContentUpdated('hero', { id: saved.id });
    } else {
      this.realtimeGateway.emitPublicContentDeleted('hero', { id: saved.id });
    }

    return this.toAdminDto(saved);
  }

  private toAdminDto(hero: HeroContent): AdminHeroResponseDto {
    return {
      id: hero.id,
      headingBn: hero.headingBn,
      headingEn: hero.headingEn,
      subtitle: hero.subtitle,
      description: hero.description,
      founderName: hero.founderName,
      founderTitle: hero.founderTitle,
      founderOrganization: hero.founderOrganization,
      imageUrl: hero.imageUrl,
      mobileImageUrl: hero.mobileImageUrl,
      desktopWidthPx: hero.desktopWidthPx,
      desktopHeightPx: hero.desktopHeightPx,
      mobileWidthPx: hero.mobileWidthPx,
      mobileHeightPx: hero.mobileHeightPx,
      primaryButtonText: hero.primaryButtonText,
      primaryButtonUrl: hero.primaryButtonUrl,
      secondaryButtonText: hero.secondaryButtonText,
      secondaryButtonUrl: hero.secondaryButtonUrl,
      isActive: hero.isActive,
      isPublished: hero.isPublished,
      createdAt: hero.createdAt,
      updatedAt: hero.updatedAt,
    };
  }
}
