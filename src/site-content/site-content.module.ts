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
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { SkipCsrf } from '../common/decorators/skip-csrf.decorator';
import {
  ContactMessage,
  SiteContentItem,
  SiteSettings,
} from './entities/site-content.entity';

export class UpdateSiteSettingsDto {
  @IsOptional() @IsString() @MaxLength(240) aboutHeading?: string | null;
  @IsOptional() @IsString() @MaxLength(5000) aboutIntro?: string | null;
  @IsOptional() @IsString() @MaxLength(8000) aboutBackground?: string | null;
  @IsOptional() @IsString() @MaxLength(5000) aboutPurpose?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) aboutImage1Url?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) aboutImage2Url?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) aboutImage3Url?: string | null;
  @IsOptional() @IsString() @MaxLength(3000) missionText?: string | null;
  @IsOptional() @IsString() @MaxLength(3000) visionText?: string | null;
  @IsOptional() @IsString() @MaxLength(5000) commitmentsText?: string | null;
  @IsOptional() @IsString() @MaxLength(160) founderName?: string | null;
  @IsOptional() @IsString() @MaxLength(160) founderRole?: string | null;
  @IsOptional() @IsString() @MaxLength(5000) founderBio?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) founderImageUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(15000) privacyPolicy?: string | null;
  @IsOptional() @IsString() @MaxLength(15000) donationPolicy?: string | null;
  @IsOptional() @IsString() @MaxLength(15000) qardPolicy?: string | null;
  @IsOptional() @IsString() @MaxLength(15000) qardLoanTerms?: string | null;
  @IsOptional() @IsString() @MaxLength(15000) qardSpecialConditions?: string | null;
  @IsOptional() @IsString() @MaxLength(15000) qardDeclaration?: string | null;
  @IsOptional() @IsString() @MaxLength(300) contactAddress?: string | null;
  @IsOptional() @IsString() @MaxLength(60) contactPhone?: string | null;
  @IsOptional() @IsString() @MaxLength(160) contactEmail?: string | null;
  @IsOptional() @IsString() @MaxLength(160) officeHours?: string | null;
  @IsOptional() @IsString() @MaxLength(512) facebookUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(512) youtubeUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) footerDescription?: string | null;
  @IsOptional() @IsString() @MaxLength(180) financialCard1PrimaryLabel?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard1Footer?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard2Row1Label?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard2Row2Label?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard2Footer?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard3Row1Label?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard3Row2Label?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard3Row3Label?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard3Footer?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard4Row1Label?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard4Row2Label?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard4Row3Label?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard4Row4Label?: string;
  @IsOptional() @IsString() @MaxLength(180) financialCard4Footer?: string;
  @IsOptional() @IsString() @MaxLength(180) financialReportButtonLabel?: string;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) financialCard1Amount?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) financialCard2Row1Value?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2147483647) financialCard2Row2Value?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) financialCard3Row1Value?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) financialCard3Row2Value?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) financialCard3Row3Value?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) financialCard4Row1Value?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) financialCard4Row2Value?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) financialCard4Row3Value?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2147483647) financialCard4Row4Value?: number | null;
}

export class UpsertSiteContentItemDto {
  @IsIn(['TIMELINE', 'CORE_VALUE', 'FAQ'])
  itemType!: 'TIMELINE' | 'CORE_VALUE' | 'FAQ';
  @IsString() @IsNotEmpty() @MaxLength(240) title!: string;
  @IsOptional() @IsString() @MaxLength(160) subtitle?: string | null;
  @IsString() @IsNotEmpty() @MaxLength(5000) content!: string;
  @IsOptional() @IsString() @MaxLength(120) category?: string | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) displayOrder?: number;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}

export class CreateContactMessageDto {
  @IsString() @IsNotEmpty() @MaxLength(160) fullName!: string;
  @IsString() @IsNotEmpty() @MaxLength(160) contactInfo!: string;
  @IsString() @IsNotEmpty() @MaxLength(200) subject!: string;
  @IsString() @IsNotEmpty() @MaxLength(5000) message!: string;
}

export class UpdateContactMessageDto {
  @IsOptional() @IsIn(['NEW', 'READ', 'REPLIED']) status?: 'NEW' | 'READ' | 'REPLIED';
  @IsOptional() @IsString() @MaxLength(2000) adminNotes?: string | null;
}

@Injectable()
export class SiteContentService {
  constructor(
    @InjectRepository(SiteSettings)
    private readonly settingsRepo: Repository<SiteSettings>,
    @InjectRepository(SiteContentItem)
    private readonly itemRepo: Repository<SiteContentItem>,
    @InjectRepository(ContactMessage)
    private readonly messageRepo: Repository<ContactMessage>,
  ) {}

  async getOrCreateSettings(): Promise<SiteSettings> {
    const existing = await this.settingsRepo.find({ take: 1 });
    if (existing.length > 0) return existing[0];
    const created = this.settingsRepo.create({});
    return this.settingsRepo.save(created);
  }

  async updateSettings(dto: UpdateSiteSettingsDto): Promise<SiteSettings> {
    const settings = await this.getOrCreateSettings();
    Object.assign(settings, dto);
    return this.settingsRepo.save(settings);
  }

  async getPublicBundle() {
    const [settings, items] = await Promise.all([
      this.getOrCreateSettings(),
      this.itemRepo.find({
        where: { isPublished: true },
        order: { displayOrder: 'ASC', createdAt: 'ASC' },
      }),
    ]);

    return {
      settings,
      timeline: items.filter((i) => i.itemType === 'TIMELINE'),
      coreValues: items.filter((i) => i.itemType === 'CORE_VALUE'),
      faqs: items.filter((i) => i.itemType === 'FAQ'),
    };
  }

  listAdminItems(itemType?: 'TIMELINE' | 'CORE_VALUE' | 'FAQ') {
    return this.itemRepo.find({
      where: itemType ? { itemType } : undefined,
      order: { itemType: 'ASC', displayOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  createItem(dto: UpsertSiteContentItemDto) {
    const entity = this.itemRepo.create({
      itemType: dto.itemType,
      title: dto.title.trim(),
      subtitle: dto.subtitle?.trim() || null,
      content: dto.content.trim(),
      category: dto.category?.trim() || null,
      displayOrder: dto.displayOrder ?? 0,
      isPublished: dto.isPublished ?? true,
    });
    return this.itemRepo.save(entity);
  }

  async updateItem(id: string, dto: Partial<UpsertSiteContentItemDto>) {
    const existing = await this.itemRepo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Content item not found');
    Object.assign(existing, dto);
    return this.itemRepo.save(existing);
  }

  async removeItem(id: string) {
    const existing = await this.itemRepo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Content item not found');
    await this.itemRepo.remove(existing);
  }

  createContactMessage(dto: CreateContactMessageDto) {
    const entity = this.messageRepo.create({
      fullName: dto.fullName.trim(),
      contactInfo: dto.contactInfo.trim(),
      subject: dto.subject.trim(),
      message: dto.message.trim(),
      status: 'NEW',
    });
    return this.messageRepo.save(entity);
  }

  listContactMessages() {
    return this.messageRepo.find({ order: { createdAt: 'DESC' } });
  }

  async updateContactMessage(id: string, dto: UpdateContactMessageDto) {
    const existing = await this.messageRepo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Contact message not found');
    Object.assign(existing, dto);
    return this.messageRepo.save(existing);
  }

  async removeContactMessage(id: string) {
    const existing = await this.messageRepo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Contact message not found');
    await this.messageRepo.remove(existing);
  }
}

@ApiTags('Public - Site Content & Contact')
@Controller('public')
export class PublicSiteContentController {
  constructor(private readonly service: SiteContentService) {}

  @Get('site-content')
  async getBundle() {
    return {
      message: 'Site content retrieved successfully',
      data: await this.service.getPublicBundle(),
    };
  }

  @Post('contact-messages')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @SkipCsrf()
  async submitMessage(@Body() dto: CreateContactMessageDto) {
    const saved = await this.service.createContactMessage(dto);
    return {
      message: 'Message submitted successfully',
      data: { id: saved.id, createdAt: saved.createdAt },
    };
  }
}

@ApiTags('Admin - Site Content & Contact')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin')
export class AdminSiteContentController {
  constructor(private readonly service: SiteContentService) {}

  @Get('site-content/settings')
  async getSettings() {
    return {
      message: 'Site settings retrieved successfully',
      data: await this.service.getOrCreateSettings(),
    };
  }

  @Patch('site-content/settings')
  async updateSettings(@Body() dto: UpdateSiteSettingsDto) {
    return {
      message: 'Site settings updated successfully',
      data: await this.service.updateSettings(dto),
    };
  }

  @Get('site-content/items')
  async listItems(@Query('type') type?: 'TIMELINE' | 'CORE_VALUE' | 'FAQ') {
    return {
      message: 'Site content items retrieved successfully',
      data: await this.service.listAdminItems(type),
    };
  }

  @Post('site-content/items')
  async createItem(@Body() dto: UpsertSiteContentItemDto) {
    return {
      message: 'Content item created successfully',
      data: await this.service.createItem(dto),
    };
  }

  @Patch('site-content/items/:id')
  async updateItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<UpsertSiteContentItemDto>,
  ) {
    return {
      message: 'Content item updated successfully',
      data: await this.service.updateItem(id, dto),
    };
  }

  @Delete('site-content/items/:id')
  async removeItem(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.removeItem(id);
    return { message: 'Content item deleted successfully', data: null };
  }

  @Get('contact-messages')
  async listMessages() {
    return {
      message: 'Contact messages retrieved successfully',
      data: await this.service.listContactMessages(),
    };
  }

  @Patch('contact-messages/:id')
  async updateMessage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateContactMessageDto,
  ) {
    return {
      message: 'Contact message updated successfully',
      data: await this.service.updateContactMessage(id, dto),
    };
  }

  @Delete('contact-messages/:id')
  async removeMessage(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.removeContactMessage(id);
    return { message: 'Contact message deleted successfully', data: null };
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([SiteSettings, SiteContentItem, ContactMessage]),
  ],
  controllers: [PublicSiteContentController, AdminSiteContentController],
  providers: [SiteContentService],
})
export class SiteContentModule {}
