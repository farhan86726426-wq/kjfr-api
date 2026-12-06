import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { IsSafeUrl } from '../common/validators/is-safe-url.validator';
import { FounderProfile } from './entities/founder-profile.entity';

const SINGLETON_KEY = 'founder';

export class UpsertFounderDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  fullName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  roleTitle?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  organization?: string | null;

  @IsOptional()
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(1024)
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  shortBio?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  fullBio?: string | null;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

@Injectable()
export class FounderService {
  constructor(
    @InjectRepository(FounderProfile)
    private readonly repo: Repository<FounderProfile>,
  ) {}

  async getPublic(): Promise<FounderProfile | null> {
    return this.repo.findOne({
      where: { singletonKey: SINGLETON_KEY, isPublished: true },
    });
  }

  async getAdmin(): Promise<FounderProfile | null> {
    return this.repo.findOne({ where: { singletonKey: SINGLETON_KEY } });
  }

  async upsert(dto: UpsertFounderDto): Promise<FounderProfile> {
    let existing = await this.getAdmin();
    if (!existing) {
      existing = this.repo.create({
        singletonKey: SINGLETON_KEY,
        fullName: dto.fullName.trim(),
        roleTitle: dto.roleTitle?.trim() || 'প্রতিষ্ঠাতা ও চেয়ারম্যান',
        organization: dto.organization?.trim() || null,
        imageUrl: dto.imageUrl?.trim() || null,
        shortBio: dto.shortBio?.trim() || null,
        fullBio: dto.fullBio?.trim() || null,
        isPublished: dto.isPublished ?? true,
      });
    } else {
      existing.fullName = dto.fullName.trim();
      if (dto.roleTitle !== undefined) {
        existing.roleTitle = dto.roleTitle?.trim() || 'প্রতিষ্ঠাতা ও চেয়ারম্যান';
      }
      if (dto.organization !== undefined) {
        existing.organization = dto.organization?.trim() || null;
      }
      if (dto.imageUrl !== undefined) {
        existing.imageUrl = dto.imageUrl?.trim() || null;
      }
      if (dto.shortBio !== undefined) {
        existing.shortBio = dto.shortBio?.trim() || null;
      }
      if (dto.fullBio !== undefined) {
        existing.fullBio = dto.fullBio?.trim() || null;
      }
      if (dto.isPublished !== undefined) {
        existing.isPublished = dto.isPublished;
      }
    }
    return this.repo.save(existing);
  }
}

@ApiTags('Public - Founder & Chairman')
@Controller('public/founder')
export class PublicFounderController {
  constructor(private readonly service: FounderService) {}

  @Get()
  async getPublic() {
    return {
      message: 'Founder profile retrieved successfully',
      data: await this.service.getPublic(),
    };
  }
}

@ApiTags('Admin - Founder & Chairman')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/founder')
export class AdminFounderController {
  constructor(private readonly service: FounderService) {}

  @Get()
  async getAdmin() {
    return {
      message: 'Founder profile retrieved successfully',
      data: await this.service.getAdmin(),
    };
  }

  @Patch()
  async upsert(@Body() dto: UpsertFounderDto) {
    return {
      message: 'Founder profile updated successfully',
      data: await this.service.upsert(dto),
    };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([FounderProfile])],
  controllers: [PublicFounderController, AdminFounderController],
  providers: [FounderService],
})
export class FounderModule {}
