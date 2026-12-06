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
import { Throttle } from '@nestjs/throttler';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { SkipCsrf } from '../common/decorators/skip-csrf.decorator';
import { QardApplication } from './entities/qard-application.entity';

export class CreateQardApplicationDto {
  @IsString() @IsNotEmpty() @MaxLength(160) applicantName!: string;
  @IsString() @IsNotEmpty() @MaxLength(30) mobileNumber!: string;
  @IsString() @IsNotEmpty() @MaxLength(160) purposeCategory!: string;
  @Transform(({ value }) => String(value ?? '').replace(/,/g, '').trim())
  @Matches(/^\d+(\.\d{1,2})?$/)
  requestedAmount!: string;
  @IsString() @IsNotEmpty() @MaxLength(1000) address!: string;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
}

export class UpdateQardStatusDto {
  @IsIn(['PENDING', 'APPROVED', 'REJECTED']) status!: 'PENDING' | 'APPROVED' | 'REJECTED';
  @IsOptional() @IsString() @MaxLength(1000) adminNotes?: string | null;
}

@Injectable()
export class QardApplicationService {
  constructor(
    @InjectRepository(QardApplication)
    private readonly repo: Repository<QardApplication>,
  ) {}

  findAllAdmin(): Promise<QardApplication[]> {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  create(dto: CreateQardApplicationDto): Promise<QardApplication> {
    const referenceCode = `QRD-${Date.now().toString(36).toUpperCase()}`;
    const entity = this.repo.create({
      referenceCode,
      applicantName: dto.applicantName.trim(),
      mobileNumber: dto.mobileNumber.trim(),
      purposeCategory: dto.purposeCategory.trim(),
      requestedAmount: dto.requestedAmount,
      address: dto.address.trim(),
      notes: dto.notes ?? null,
      status: 'PENDING',
    });
    return this.repo.save(entity);
  }

  async trackByCode(code: string) {
    const normalized = code.trim().toUpperCase();
    const item = await this.repo.findOne({
      where: { referenceCode: normalized },
    });
    if (!item) {
      throw new NotFoundException('Application tracking code not found');
    }
    return {
      referenceCode: item.referenceCode,
      purposeCategory: item.purposeCategory,
      requestedAmount: item.requestedAmount,
      status: item.status,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  async updateStatus(id: string, dto: UpdateQardStatusDto): Promise<QardApplication> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Qard application not found');
    existing.status = dto.status;
    if (dto.adminNotes !== undefined) {
      existing.adminNotes = dto.adminNotes;
    }
    return this.repo.save(existing);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Qard application not found');
    await this.repo.remove(existing);
  }
}

@ApiTags('Public - Qard Applications')
@Controller('public/qard-applications')
export class PublicQardApplicationController {
  constructor(private readonly service: QardApplicationService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @SkipCsrf()
  async create(@Body() dto: CreateQardApplicationDto) {
    return {
      message: 'Qard application submitted successfully',
      data: await this.service.create(dto),
    };
  }

  @Get('track/:code')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async track(@Param('code') code: string) {
    return {
      message: 'Application tracking status retrieved successfully',
      data: await this.service.trackByCode(code),
    };
  }
}

@ApiTags('Admin - Qard Applications')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/qard-applications')
export class AdminQardApplicationController {
  constructor(private readonly service: QardApplicationService) {}

  @Get()
  async list() {
    return {
      message: 'Qard applications retrieved successfully',
      data: await this.service.findAllAdmin(),
    };
  }

  @Patch(':id/status')
  async updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateQardStatusDto) {
    return {
      message: 'Qard application status updated successfully',
      data: await this.service.updateStatus(id, dto),
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return {
      message: 'Qard application deleted permanently',
      data: null,
    };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([QardApplication])],
  controllers: [PublicQardApplicationController, AdminQardApplicationController],
  providers: [QardApplicationService],
})
export class QardApplicationModule {}
