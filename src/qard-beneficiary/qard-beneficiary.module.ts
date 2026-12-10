import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { QardBeneficiary } from './entities/qard-beneficiary.entity';

export class UpsertQardBeneficiaryDto {
  @IsString() @IsNotEmpty() @MaxLength(180) fullName!: string;
  @IsOptional() @IsString() @MaxLength(1024) imageUrl?: string | null;
  @IsString() @Matches(/^\d{1,12}(?:\.\d{1,2})?$/) assistanceAmount!: string;
  @IsString() @IsNotEmpty() @MaxLength(180) assistanceType!: string;
  @IsOptional() @IsString() @MaxLength(180) location?: string | null;
  @IsOptional() @IsString() description?: string | null;
  @IsOptional() @IsDateString({ strict: true }) supportDate?: string | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) displayOrder?: number;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}

@Injectable()
export class QardBeneficiaryService {
  constructor(@InjectRepository(QardBeneficiary) private readonly repo: Repository<QardBeneficiary>) {}
  findPublic(): Promise<QardBeneficiary[]> { return this.repo.find({ where: { isPublished: true }, order: { displayOrder: 'ASC', createdAt: 'DESC' } }); }
  findAdmin(): Promise<QardBeneficiary[]> { return this.repo.find({ order: { displayOrder: 'ASC', createdAt: 'DESC' } }); }
  create(dto: UpsertQardBeneficiaryDto): Promise<QardBeneficiary> { return this.repo.save(this.repo.create({ ...dto, fullName: dto.fullName.trim(), assistanceType: dto.assistanceType.trim(), assistanceAmount: dto.assistanceAmount, imageUrl: dto.imageUrl?.trim() || null, location: dto.location?.trim() || null, description: dto.description?.trim() || null, supportDate: dto.supportDate || null, displayOrder: dto.displayOrder ?? 0, isPublished: dto.isPublished ?? true })); }
  async update(id: string, dto: Partial<UpsertQardBeneficiaryDto>): Promise<QardBeneficiary> {
    const item = await this.repo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Qard beneficiary not found');
    Object.assign(item, dto);
    if (dto.fullName !== undefined) item.fullName = dto.fullName.trim();
    if (dto.assistanceType !== undefined) item.assistanceType = dto.assistanceType.trim();
    return this.repo.save(item);
  }
  async remove(id: string): Promise<void> { const item = await this.repo.findOne({ where: { id } }); if (!item) throw new NotFoundException('Qard beneficiary not found'); await this.repo.remove(item); }
}

@ApiTags('Public - Qard Beneficiaries')
@Controller('public/qard-beneficiaries')
export class PublicQardBeneficiaryController {
  constructor(private readonly service: QardBeneficiaryService) {}
  @Get() async list() { return { message: 'Qard beneficiaries retrieved successfully', data: await this.service.findPublic() }; }
}

@ApiTags('Admin - Qard Beneficiaries')
@ApiCookieAuth() @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/qard-beneficiaries')
export class AdminQardBeneficiaryController {
  constructor(private readonly service: QardBeneficiaryService) {}
  @Get() async list() { return { message: 'Qard beneficiaries retrieved successfully', data: await this.service.findAdmin() }; }
  @Post() async create(@Body() dto: UpsertQardBeneficiaryDto) { return { message: 'Qard beneficiary created successfully', data: await this.service.create(dto) }; }
  @Patch(':id') async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: Partial<UpsertQardBeneficiaryDto>) { return { message: 'Qard beneficiary updated successfully', data: await this.service.update(id, dto) }; }
  @Delete(':id') async remove(@Param('id', ParseUUIDPipe) id: string) { await this.service.remove(id); return { message: 'Qard beneficiary deleted successfully', data: null }; }
}

@Module({ imports: [TypeOrmModule.forFeature([QardBeneficiary])], controllers: [PublicQardBeneficiaryController, AdminQardBeneficiaryController], providers: [QardBeneficiaryService] })
export class QardBeneficiaryModule {}
