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
import { GalleryItem } from './entities/gallery-item.entity';

export class UpsertGalleryDto {
  @IsString() @IsNotEmpty() @MaxLength(220) title!: string;
  @IsOptional() @IsString() @MaxLength(1000) caption?: string | null;
  @IsOptional() @IsString() @MaxLength(120) category?: string;
  @IsString() @IsNotEmpty() @MaxLength(1024) imageUrl!: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) displayOrder?: number;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}

@Injectable()
export class GalleryService {
  constructor(
    @InjectRepository(GalleryItem)
    private readonly repo: Repository<GalleryItem>,
  ) {}

  findPublic(): Promise<GalleryItem[]> {
    return this.repo.find({
      where: { isPublished: true },
      order: { displayOrder: 'ASC', createdAt: 'DESC' },
    });
  }

  findAllAdmin(): Promise<GalleryItem[]> {
    return this.repo.find({ order: { displayOrder: 'ASC', createdAt: 'DESC' } });
  }

  create(dto: UpsertGalleryDto): Promise<GalleryItem> {
    const entity = this.repo.create({
      title: dto.title.trim(),
      caption: dto.caption ?? null,
      category: dto.category?.trim() || 'কার্যক্রম',
      imageUrl: dto.imageUrl.trim(),
      displayOrder: dto.displayOrder ?? 0,
      isPublished: dto.isPublished ?? true,
    });
    return this.repo.save(entity);
  }

  async update(id: string, dto: Partial<UpsertGalleryDto>): Promise<GalleryItem> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Gallery item not found');
    Object.assign(existing, dto);
    return this.repo.save(existing);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Gallery item not found');
    await this.repo.remove(existing);
  }
}

@ApiTags('Public - Gallery')
@Controller('public/gallery')
export class PublicGalleryController {
  constructor(private readonly service: GalleryService) {}

  @Get()
  async list() {
    return { message: 'Gallery retrieved successfully', data: await this.service.findPublic() };
  }
}

@ApiTags('Admin - Gallery')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/gallery')
export class AdminGalleryController {
  constructor(private readonly service: GalleryService) {}

  @Get()
  async list() {
    return { message: 'Gallery retrieved successfully', data: await this.service.findAllAdmin() };
  }

  @Post()
  async create(@Body() dto: UpsertGalleryDto) {
    return { message: 'Gallery item created successfully', data: await this.service.create(dto) };
  }

  @Patch(':id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: Partial<UpsertGalleryDto>) {
    return { message: 'Gallery item updated successfully', data: await this.service.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return { message: 'Gallery item deleted successfully', data: null };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([GalleryItem])],
  controllers: [PublicGalleryController, AdminGalleryController],
  providers: [GalleryService],
})
export class GalleryModule {}
