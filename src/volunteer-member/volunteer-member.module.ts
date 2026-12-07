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
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { VolunteerMember } from './entities/volunteer-member.entity';

export class UpsertVolunteerMemberDto {
  @IsString() @IsNotEmpty() @MaxLength(180) fullName!: string;
  @IsString() @IsNotEmpty() @MaxLength(160) role!: string;
  @IsOptional() @IsString() @MaxLength(160) department?: string;
  @IsString() @IsNotEmpty() @MaxLength(4000) bio!: string;
  @IsOptional() @IsString() @MaxLength(1024) imageUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(80) tenure?: string | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) displayOrder?: number;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}

@Injectable()
export class VolunteerMemberService {
  constructor(
    @InjectRepository(VolunteerMember)
    private readonly repo: Repository<VolunteerMember>,
  ) {}

  findPublic(): Promise<VolunteerMember[]> {
    return this.repo.find({
      where: { isPublished: true },
      order: { displayOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  findAllAdmin(): Promise<VolunteerMember[]> {
    return this.repo.find({ order: { displayOrder: 'ASC', createdAt: 'ASC' } });
  }

  create(dto: UpsertVolunteerMemberDto): Promise<VolunteerMember> {
    const entity = this.repo.create({
      fullName: dto.fullName.trim(),
      role: dto.role.trim(),
      department: dto.department?.trim() || 'স্বেচ্ছাসেবী দল',
      bio: dto.bio.trim(),
      imageUrl: dto.imageUrl ?? null,
      tenure: dto.tenure ?? null,
      displayOrder: dto.displayOrder ?? 0,
      isPublished: dto.isPublished ?? true,
    });
    return this.repo.save(entity);
  }

  async update(
    id: string,
    dto: Partial<UpsertVolunteerMemberDto>,
  ): Promise<VolunteerMember> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Volunteer member not found');
    Object.assign(existing, dto);
    return this.repo.save(existing);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Volunteer member not found');
    await this.repo.remove(existing);
  }
}

@ApiTags('Public - Volunteer Members')
@Controller('public/volunteer-members')
export class PublicVolunteerMemberController {
  constructor(private readonly service: VolunteerMemberService) {}

  @Get()
  async list() {
    return {
      message: 'Volunteer members retrieved successfully',
      data: await this.service.findPublic(),
    };
  }
}

@ApiTags('Admin - Volunteer Members')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/volunteer-members')
export class AdminVolunteerMemberController {
  constructor(private readonly service: VolunteerMemberService) {}

  @Get()
  async list() {
    return {
      message: 'Volunteer members retrieved successfully',
      data: await this.service.findAllAdmin(),
    };
  }

  @Post()
  async create(@Body() dto: UpsertVolunteerMemberDto) {
    return {
      message: 'Volunteer member created successfully',
      data: await this.service.create(dto),
    };
  }

  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<UpsertVolunteerMemberDto>,
  ) {
    return {
      message: 'Volunteer member updated successfully',
      data: await this.service.update(id, dto),
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return { message: 'Volunteer member deleted successfully', data: null };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([VolunteerMember])],
  controllers: [PublicVolunteerMemberController, AdminVolunteerMemberController],
  providers: [VolunteerMemberService],
})
export class VolunteerMemberModule {}
