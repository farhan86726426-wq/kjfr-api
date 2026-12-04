import {
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { Notice } from './entities/notice.entity';

export class UpsertNoticeDto {
  @IsString() @IsNotEmpty() @MaxLength(240) title!: string;
  @IsString() @IsNotEmpty() @MaxLength(2000) summary!: string;
  @IsString() @IsNotEmpty() @MaxLength(15000) details!: string;
  @IsOptional() @IsString() @MaxLength(120) category?: string;
  @IsOptional() @IsBoolean() isPinned?: boolean;
  @IsOptional() @IsBoolean() isPublished?: boolean;
  @IsOptional() @IsString() @MaxLength(120) actionLabel?: string | null;
  @IsOptional() @IsString() @MaxLength(512) actionHref?: string | null;
}

@Injectable()
export class NoticeService {
  constructor(
    @InjectRepository(Notice)
    private readonly repo: Repository<Notice>,
  ) {}

  findPublic(): Promise<Notice[]> {
    return this.repo.find({
      where: { isPublished: true },
      order: { isPinned: 'DESC', publishedAt: 'DESC' },
    });
  }

  findAllAdmin(): Promise<Notice[]> {
    return this.repo.find({
      order: { isPinned: 'DESC', publishedAt: 'DESC' },
    });
  }

  create(dto: UpsertNoticeDto): Promise<Notice> {
    const entity = this.repo.create({
      title: dto.title.trim(),
      summary: dto.summary.trim(),
      details: dto.details.trim(),
      category: dto.category?.trim() || 'জরুরি বিজ্ঞপ্তি',
      isPinned: dto.isPinned ?? false,
      isPublished: dto.isPublished ?? true,
      actionLabel: dto.actionLabel ?? null,
      actionHref: dto.actionHref ?? null,
    });
    return this.repo.save(entity);
  }

  async update(id: string, dto: Partial<UpsertNoticeDto>): Promise<Notice> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Notice not found');
    Object.assign(existing, dto);
    return this.repo.save(existing);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Notice not found');
    await this.repo.remove(existing);
  }
}

@ApiTags('Public - Notices')
@Controller('public/notices')
export class PublicNoticeController {
  constructor(private readonly service: NoticeService) {}

  @Get()
  async list() {
    return { message: 'Notices retrieved successfully', data: await this.service.findPublic() };
  }
}

@ApiTags('Admin - Notices')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/notices')
export class AdminNoticeController {
  constructor(private readonly service: NoticeService) {}

  @Get()
  async list() {
    return { message: 'Notices retrieved successfully', data: await this.service.findAllAdmin() };
  }

  @Post()
  async create(@Body() dto: UpsertNoticeDto) {
    return { message: 'Notice created successfully', data: await this.service.create(dto) };
  }

  @Patch(':id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: Partial<UpsertNoticeDto>) {
    return { message: 'Notice updated successfully', data: await this.service.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return { message: 'Notice deleted successfully', data: null };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Notice])],
  controllers: [PublicNoticeController, AdminNoticeController],
  providers: [NoticeService],
})
export class NoticeModule {}
