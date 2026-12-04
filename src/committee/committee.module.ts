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
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { CommitteeMember } from './entities/committee-member.entity';

export class UpsertCommitteeDto {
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
export class CommitteeService {
  constructor(
    @InjectRepository(CommitteeMember)
    private readonly repo: Repository<CommitteeMember>,
  ) {}

  findPublic(): Promise<CommitteeMember[]> {
    return this.repo.find({
      where: { isPublished: true },
      order: { displayOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  findAllAdmin(): Promise<CommitteeMember[]> {
    return this.repo.find({ order: { displayOrder: 'ASC', createdAt: 'ASC' } });
  }

  create(dto: UpsertCommitteeDto): Promise<CommitteeMember> {
    const entity = this.repo.create({
      fullName: dto.fullName.trim(),
      role: dto.role.trim(),
      department: dto.department?.trim() || 'কার্যনির্বাহী পরিষদ',
      bio: dto.bio.trim(),
      imageUrl: dto.imageUrl ?? null,
      tenure: dto.tenure ?? null,
      displayOrder: dto.displayOrder ?? 0,
      isPublished: dto.isPublished ?? true,
    });
    return this.repo.save(entity);
  }

  async update(id: string, dto: Partial<UpsertCommitteeDto>): Promise<CommitteeMember> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Committee member not found');
    Object.assign(existing, dto);
    return this.repo.save(existing);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Committee member not found');
    await this.repo.remove(existing);
  }
}

@ApiTags('Public - Committee')
@Controller('public/committee-members')
export class PublicCommitteeController {
  constructor(private readonly service: CommitteeService) {}

  @Get()
  async list() {
    return {
      message: 'Committee members retrieved successfully',
      data: await this.service.findPublic(),
    };
  }
}

@ApiTags('Admin - Committee')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/committee-members')
export class AdminCommitteeController {
  constructor(private readonly service: CommitteeService) {}

  @Get()
  async list() {
    return {
      message: 'Committee members retrieved successfully',
      data: await this.service.findAllAdmin(),
    };
  }

  @Post()
  async create(@Body() dto: UpsertCommitteeDto) {
    return {
      message: 'Committee member created successfully',
      data: await this.service.create(dto),
    };
  }

  @Patch(':id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: Partial<UpsertCommitteeDto>) {
    return {
      message: 'Committee member updated successfully',
      data: await this.service.update(id, dto),
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return { message: 'Committee member deleted successfully', data: null };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([CommitteeMember])],
  controllers: [PublicCommitteeController, AdminCommitteeController],
  providers: [CommitteeService],
})
export class CommitteeModule {}
