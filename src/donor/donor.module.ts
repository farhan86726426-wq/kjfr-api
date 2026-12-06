import {
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { Donor } from './entities/donor.entity';

export class UpsertDonorDto {
  @IsString() @IsNotEmpty() @MaxLength(180) name!: string;
  @IsOptional() @IsString() @MaxLength(120) tier?: string;
  @IsString() @IsNotEmpty() @MaxLength(160) contributionType!: string;
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,12}(?:\.\d{1,2})?$/)
  contributionAmount?: string | null;
  @IsOptional() @IsString() @MaxLength(80) paymentMethod?: string | null;
  @IsOptional() @IsString() @MaxLength(120) transactionId?: string | null;
  @IsOptional() @IsDateString({ strict: true }) contributionDate?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) imageUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(160) location?: string;
  @IsOptional() @IsString() @MaxLength(20) sinceYear?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) displayOrder?: number;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}

@Injectable()
export class DonorService {
  constructor(
    @InjectRepository(Donor)
    private readonly repo: Repository<Donor>,
  ) {}

  findPublic(): Promise<Donor[]> {
    return this.repo.find({
      where: { isPublished: true },
      order: { displayOrder: 'ASC', createdAt: 'DESC' },
    });
  }

  findAllAdmin(): Promise<Donor[]> {
    return this.repo.find({ order: { displayOrder: 'ASC', createdAt: 'DESC' } });
  }

  create(dto: UpsertDonorDto): Promise<Donor> {
    const entity = this.repo.create({
      name: dto.name.trim(),
      tier: dto.tier?.trim() || 'নিয়মিত দাতা',
      contributionType: dto.contributionType.trim(),
      contributionAmount: dto.contributionAmount?.trim() || null,
      paymentMethod: dto.paymentMethod?.trim() || null,
      transactionId: dto.transactionId?.trim() || null,
      contributionDate: dto.contributionDate || null,
      imageUrl: dto.imageUrl?.trim() || null,
      location: dto.location?.trim() || "",
      sinceYear: dto.sinceYear?.trim() ||"",
      displayOrder: dto.displayOrder ?? 0,
      isPublished: dto.isPublished ?? true,
    });
    return this.repo.save(entity);
  }

  async update(id: string, dto: Partial<UpsertDonorDto>): Promise<Donor> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Donor not found');
    Object.assign(existing, dto);
    return this.repo.save(existing);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Donor not found');
    await this.repo.remove(existing);
  }
}

@ApiTags('Public - Donors')
@Controller('public/donors')
export class PublicDonorController {
  constructor(private readonly service: DonorService) {}

  @Get()
  async list() {
    return { message: 'Donors retrieved successfully', data: await this.service.findPublic() };
  }
}

@ApiTags('Admin - Donors')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/donors')
export class AdminDonorController {
  constructor(private readonly service: DonorService) {}

  @Get()
  async list() {
    return { message: 'Donors retrieved successfully', data: await this.service.findAllAdmin() };
  }

  @Post()
  async create(@Body() dto: UpsertDonorDto) {
    return { message: 'Donor created successfully', data: await this.service.create(dto) };
  }

  @Patch(':id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: Partial<UpsertDonorDto>) {
    return { message: 'Donor updated successfully', data: await this.service.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return { message: 'Donor deleted successfully', data: null };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Donor])],
  controllers: [PublicDonorController, AdminDonorController],
  providers: [DonorService],
})
export class DonorModule {}
