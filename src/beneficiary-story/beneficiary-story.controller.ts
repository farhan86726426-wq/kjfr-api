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
import { BeneficiaryStoryService } from './beneficiary-story.service';
import {
  AdminBeneficiaryStoryQueryDto,
  CreateBeneficiaryStoryDto,
  StoryFeaturedQueryDto,
  UpdateBeneficiaryStoryDto,
  UpdateBeneficiaryStoryStatusDto,
} from './dto/beneficiary-story.dto';

@ApiTags('Public - Beneficiary Stories')
@Controller('public/beneficiary-stories')
export class PublicBeneficiaryStoryController {
  constructor(private readonly storyService: BeneficiaryStoryService) {}

  @Get('featured')
  @ApiOperation({
    summary: 'List featured beneficiary stories for homepage (max 4)',
  })
  async findFeatured(@Query() query: StoryFeaturedQueryDto) {
    const data = await this.storyService.findPublicFeatured(query.limit);
    return {
      message: 'Featured beneficiary stories retrieved successfully',
      data,
    };
  }

  @Get()
  @ApiOperation({ summary: 'List active and published beneficiary stories' })
  findPublicList(@Query() query: PaginationQueryDto) {
    return this.storyService.findPublicList(query);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get active and published beneficiary story by slug' })
  async findPublicBySlug(@Param('slug') slug: string) {
    const data = await this.storyService.findPublicBySlug(slug);
    return {
      message: 'Beneficiary story retrieved successfully',
      data,
    };
  }
}

@ApiTags('Admin - Beneficiary Stories')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/beneficiary-stories')
export class AdminBeneficiaryStoryController {
  constructor(private readonly storyService: BeneficiaryStoryService) {}

  @Get()
  @ApiOperation({ summary: 'List all beneficiary stories for admin management' })
  findAdminList(@Query() query: AdminBeneficiaryStoryQueryDto) {
    return this.storyService.findAdminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a beneficiary story' })
  async create(
    @Body() dto: CreateBeneficiaryStoryDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.storyService.create(dto, admin.id, meta);
    return {
      message: 'Beneficiary story created successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get beneficiary story by ID' })
  async findAdminById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.storyService.findAdminById(id);
    return {
      message: 'Beneficiary story retrieved successfully',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a beneficiary story' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBeneficiaryStoryDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.storyService.update(id, dto, admin.id, meta);
    return {
      message: 'Beneficiary story updated successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a beneficiary story' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    await this.storyService.remove(id, admin.id, meta);
    return {
      message: 'Beneficiary story deleted successfully',
      data: null,
    };
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update beneficiary story active/published/featured status' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBeneficiaryStoryStatusDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.storyService.updateStatus(id, dto, admin.id, meta);
    return {
      message: 'Beneficiary story status updated successfully',
      data,
    };
  }
}
