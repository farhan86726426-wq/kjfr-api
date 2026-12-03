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
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { ActivityService } from './activity.service';
import {
  AdminActivityQueryDto,
  CreateActivityDto,
  PublicActivityQueryDto,
  UpdateActivityDto,
  UpdateActivityStatusDto,
} from './dto/activity.dto';

@ApiTags('Public - Activities')
@Controller('public/activities')
export class PublicActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get()
  @ApiOperation({ summary: 'List published foundation activities' })
  findPublicList(@Query() query: PublicActivityQueryDto) {
    return this.activityService.findPublicList(query);
  }

  @Get('ongoing')
  @ApiOperation({ summary: 'List currently ongoing published activities' })
  findPublicOngoing(@Query() query: PaginationQueryDto) {
    return this.activityService.findPublicOngoing(query);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get published activity details by slug' })
  async findPublicBySlug(@Param('slug') slug: string) {
    const data = await this.activityService.findPublicBySlug(slug);
    return {
      message: 'Activity retrieved successfully',
      data,
    };
  }
}

@ApiTags('Admin - Activities')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/activities')
export class AdminActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get()
  @ApiOperation({ summary: 'List all activities for admin management' })
  findAdminList(@Query() query: AdminActivityQueryDto) {
    return this.activityService.findAdminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new activity' })
  async create(
    @Body() dto: CreateActivityDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.activityService.create(dto, admin.id, meta);
    return {
      message: 'Activity created successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get activity by ID' })
  async findAdminById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.activityService.findAdminById(id);
    return {
      message: 'Activity retrieved successfully',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an activity' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateActivityDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.activityService.update(id, dto, admin.id, meta);
    return {
      message: 'Activity updated successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete an activity' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    await this.activityService.remove(id, admin.id, meta);
    return {
      message: 'Activity deleted successfully',
      data: null,
    };
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update activity status and publication state' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateActivityStatusDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.activityService.updateStatus(
      id,
      dto,
      admin.id,
      meta,
    );
    return {
      message: 'Activity status updated successfully',
      data,
    };
  }
}
