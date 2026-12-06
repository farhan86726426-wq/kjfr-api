import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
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
import { DonationService } from './donation.service';
import {
  AdminDonationQueryDto,
  CreateAdminDonationDto,
  CreatePublicDonationDto,
  ReviewDonationStatusDto,
} from './dto/donation.dto';

@ApiTags('Public - Donations')
@Controller('public/donations')
export class PublicDonationController {
  constructor(private readonly donationService: DonationService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Submit manual donation transfer details for Super Admin verification (status starts as PENDING)',
  })
  async submit(
    @Body() dto: CreatePublicDonationDto,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.donationService.submitPublicDonation(dto, meta);
    return {
      message: 'Donation submitted successfully and is pending verification',
      data,
    };
  }

  @Get('approved')
  @ApiOperation({
    summary: 'List verified/approved donations as public contributors',
  })
  async findApprovedPublic(@Query('limit') limit?: string) {
    const parsedLimit = limit ? Number(limit) : 50;
    const data = await this.donationService.findPublicApproved(
      Number.isFinite(parsedLimit) ? parsedLimit : 50,
    );
    return {
      message: 'Approved donations retrieved successfully',
      data,
    };
  }
}

@ApiTags('Admin - Donations')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/donations')
export class AdminDonationController {
  constructor(private readonly donationService: DonationService) {}

  @Get()
  @ApiOperation({ summary: 'List all submitted donations with filtering' })
  findAdminList(@Query() query: AdminDonationQueryDto) {
    return this.donationService.findAdminList(query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a donation manually from admin panel' })
  async createManual(
    @Body() dto: CreateAdminDonationDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.donationService.createAdminDonation(dto, admin.id, meta);
    return {
      message: 'Donation created successfully',
      data,
    };
  }

  @Get('statistics')
  @ApiOperation({ summary: 'Get aggregated donation verification statistics' })
  async getStatistics() {
    const data = await this.donationService.getStatistics();
    return {
      message: 'Donation statistics retrieved successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get full donation details for verification' })
  async findAdminById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.donationService.findAdminById(id);
    return {
      message: 'Donation retrieved successfully',
      data,
    };
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Approve or reject a pending manual donation' })
  async reviewStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewDonationStatusDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.donationService.reviewDonationStatus(
      id,
      dto,
      admin.id,
      meta,
    );
    return {
      message: `Donation ${dto.status.toLowerCase()} successfully`,
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Permanently delete a donation record' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    await this.donationService.remove(id, admin.id, meta);
    return {
      message: 'Donation deleted permanently',
      data: null,
    };
  }
}
