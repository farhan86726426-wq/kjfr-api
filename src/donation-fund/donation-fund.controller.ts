import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedAdminContext } from '../auth/strategies/jwt.strategy';
import { AdminRole } from '../common/constants/roles.constant';
import { CurrentAdmin } from '../common/decorators/current-admin.decorator';
import {
  RequestMeta,
  RequestMetadata,
} from '../common/decorators/request-meta.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { DonationFundService } from './donation-fund.service';
import {
  AdminDonationFundQueryDto,
  CreateDonationFundDto,
  FeaturedLimitQueryDto,
  PublicDonationFundQueryDto,
  UpdateDonationFundDto,
  UpdateDonationFundStatusDto,
} from './dto/donation-fund.dto';

@ApiTags('Public - Donation Funds')
@Controller('public/donation-funds')
export class PublicDonationFundController {
  constructor(private readonly donationFundService: DonationFundService) {}

  @Get()
  @ApiOperation({
    summary:
      'List active and published donation funds (filterable by donationEnabled)',
  })
  findPublicList(@Query() query: PublicDonationFundQueryDto) {
    return this.donationFundService.findPublicList(query);
  }

  @Get('featured')
  @ApiOperation({
    summary: 'List featured donation funds for homepage (max 4)',
  })
  async findPublicFeatured(@Query() query: FeaturedLimitQueryDto) {
    const data = await this.donationFundService.findPublicFeatured(query.limit);
    return {
      message: 'Featured donation funds retrieved successfully',
      data,
    };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get active and published donation fund by slug' })
  async findPublicBySlug(@Param('slug') slug: string) {
    const data = await this.donationFundService.findPublicBySlug(slug);
    return {
      message: 'Donation fund retrieved successfully',
      data,
    };
  }
}

@ApiTags('Admin - Donation Funds')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/donation-funds')
export class AdminDonationFundController {
  constructor(private readonly donationFundService: DonationFundService) {}

  @Get()
  @ApiOperation({ summary: 'List all donation funds for admin management' })
  findAdminList(@Query() query: AdminDonationFundQueryDto) {
    return this.donationFundService.findAdminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new donation fund' })
  async create(
    @Body() dto: CreateDonationFundDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.donationFundService.create(dto, admin.id, meta);
    return {
      message: 'Donation fund created successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get donation fund by ID' })
  async findAdminById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.donationFundService.findAdminById(id);
    return {
      message: 'Donation fund retrieved successfully',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a donation fund' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDonationFundDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.donationFundService.update(id, dto, admin.id, meta);
    return {
      message: 'Donation fund updated successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Archive/soft-delete a donation fund' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    await this.donationFundService.remove(id, admin.id, meta);
    return {
      message: 'Donation fund deleted successfully',
      data: null,
    };
  }

  @Patch(':id/status')
  @ApiOperation({
    summary:
      'Update donation fund active/published/donationEnabled/featured status',
  })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDonationFundStatusDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.donationFundService.updateStatus(
      id,
      dto,
      admin.id,
      meta,
    );
    return {
      message: 'Donation fund status updated successfully',
      data,
    };
  }
}
