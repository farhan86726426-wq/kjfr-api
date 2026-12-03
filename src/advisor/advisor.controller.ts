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
import { AdvisorService } from './advisor.service';
import {
  AdminAdvisorQueryDto,
  AdvisorFeaturedQueryDto,
  CreateAdvisorDto,
  UpdateAdvisorDto,
  UpdateAdvisorStatusDto,
} from './dto/advisor.dto';

@ApiTags('Public - Advisors')
@Controller('public/advisors')
export class PublicAdvisorController {
  constructor(private readonly advisorService: AdvisorService) {}

  @Get()
  @ApiOperation({ summary: 'List all active and published advisors with pagination' })
  findPublicList(@Query() query: PaginationQueryDto) {
    return this.advisorService.findPublicList(query);
  }

  @Get('featured')
  @ApiOperation({ summary: 'List featured advisors for homepage (max 4)' })
  async findPublicFeatured(@Query() query: AdvisorFeaturedQueryDto) {
    const data = await this.advisorService.findPublicFeatured(query.limit);
    return {
      message: 'Featured advisors retrieved successfully',
      data,
    };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get active and published advisor by slug' })
  async findPublicBySlug(@Param('slug') slug: string) {
    const data = await this.advisorService.findPublicBySlug(slug);
    return {
      message: 'Advisor retrieved successfully',
      data,
    };
  }
}

@ApiTags('Admin - Advisors')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/advisors')
export class AdminAdvisorController {
  constructor(private readonly advisorService: AdvisorService) {}

  @Get()
  @ApiOperation({ summary: 'List all advisors for admin management' })
  findAdminList(@Query() query: AdminAdvisorQueryDto) {
    return this.advisorService.findAdminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create an advisor' })
  async create(
    @Body() dto: CreateAdvisorDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.advisorService.create(dto, admin.id, meta);
    return {
      message: 'Advisor created successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get advisor by ID' })
  async findAdminById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.advisorService.findAdminById(id);
    return {
      message: 'Advisor retrieved successfully',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an advisor' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdvisorDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.advisorService.update(id, dto, admin.id, meta);
    return {
      message: 'Advisor updated successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete an advisor' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    await this.advisorService.remove(id, admin.id, meta);
    return {
      message: 'Advisor deleted successfully',
      data: null,
    };
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update advisor active/published/featured status' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdvisorStatusDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.advisorService.updateStatus(
      id,
      dto,
      admin.id,
      meta,
    );
    return {
      message: 'Advisor status updated successfully',
      data,
    };
  }
}
