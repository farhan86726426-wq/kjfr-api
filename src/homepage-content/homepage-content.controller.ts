import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { UpsertHomepageContentDto } from './dto/homepage-content.dto';
import { HomepageContentService } from './homepage-content.service';

@ApiTags('Public - Homepage')
@Controller('public/homepage/content')
export class PublicHomepageContentController {
  constructor(private readonly service: HomepageContentService) {}

  @Get()
  @ApiOperation({ summary: 'Get published homepage section copy and values' })
  async getContent() {
    const data = await this.service.findPublic();
    return {
      message: data
        ? 'Homepage content retrieved successfully'
        : 'No homepage content available',
      data,
    };
  }
}

@ApiTags('Admin - Homepage')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/homepage/content')
export class AdminHomepageContentController {
  constructor(private readonly service: HomepageContentService) {}

  @Get()
  @ApiOperation({ summary: 'Get homepage section content for admin editing' })
  async getContent() {
    const record = await this.service.findAdmin();
    return {
      message: 'Homepage content retrieved successfully',
      data: record?.content ?? null,
    };
  }

  @Patch()
  @ApiOperation({ summary: 'Create or update homepage section content' })
  async updateContent(@Body() dto: UpsertHomepageContentDto) {
    const record = await this.service.upsert(dto);
    return {
      message: 'Homepage content updated successfully',
      data: record.content,
    };
  }
}
