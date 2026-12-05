import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpsertPartnerOrganizationDto } from './dto/partner-organization.dto';
import { PartnerOrganization } from './entities/partner-organization.entity';

@Injectable()
export class PartnerOrganizationService {
  constructor(
    @InjectRepository(PartnerOrganization)
    private readonly repo: Repository<PartnerOrganization>,
  ) {}

  findPublic(): Promise<PartnerOrganization[]> {
    return this.repo.find({
      where: { isPublished: true },
      order: { displayOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  findAllAdmin(): Promise<PartnerOrganization[]> {
    return this.repo.find({ order: { displayOrder: 'ASC', createdAt: 'ASC' } });
  }

  create(dto: UpsertPartnerOrganizationDto): Promise<PartnerOrganization> {
    const partner = this.repo.create({
      name: dto.name.trim(),
      shortDescription: dto.shortDescription.trim(),
      logoUrl: dto.logoUrl ?? null,
      websiteUrl: dto.websiteUrl ?? null,
      displayOrder: dto.displayOrder ?? 0,
      isPublished: dto.isPublished ?? true,
    });
    return this.repo.save(partner);
  }

  async update(
    id: string,
    dto: Partial<UpsertPartnerOrganizationDto>,
  ): Promise<PartnerOrganization> {
    const partner = await this.repo.findOne({ where: { id } });
    if (!partner) throw new NotFoundException('Partner organization not found');
    if (dto.name !== undefined) partner.name = dto.name.trim();
    if (dto.shortDescription !== undefined) {
      partner.shortDescription = dto.shortDescription.trim();
    }
    if (dto.logoUrl !== undefined) partner.logoUrl = dto.logoUrl;
    if (dto.websiteUrl !== undefined) partner.websiteUrl = dto.websiteUrl;
    if (dto.displayOrder !== undefined) partner.displayOrder = dto.displayOrder;
    if (dto.isPublished !== undefined) partner.isPublished = dto.isPublished;
    return this.repo.save(partner);
  }

  async remove(id: string): Promise<void> {
    const partner = await this.repo.findOne({ where: { id } });
    if (!partner) throw new NotFoundException('Partner organization not found');
    await this.repo.remove(partner);
  }
}
