import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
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
import { UpsertHeroDto } from './dto/hero.dto';
import { HeroService } from './hero.service';

@ApiTags('Public - Hero')
@Controller('public/hero')
export class PublicHeroController {
  constructor(private readonly heroService: HeroService) {}

  @Get()
  @ApiOperation({ summary: 'Get active and published homepage hero content' })
  async getPublicHero() {
    const data = await this.heroService.getPublicHero();
    return {
      message: data
        ? 'Hero content retrieved successfully'
        : 'No active hero content available',
      data,
    };
  }
}

@ApiTags('Admin - Hero')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/hero')
export class AdminHeroController {
  constructor(private readonly heroService: HeroService) {}

  @Get()
  @ApiOperation({ summary: 'Get singleton hero content for admin editing' })
  async getAdminHero() {
    const data = await this.heroService.getAdminHero();
    return {
      message: 'Hero content retrieved successfully',
      data,
    };
  }

  @Patch()
  @ApiOperation({ summary: 'Create or update singleton homepage hero content' })
  async upsertAdminHero(
    @Body() dto: UpsertHeroDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.heroService.upsertAdminHero(dto, admin.id, meta);
    return {
      message: 'Hero content updated successfully',
      data,
    };
  }
}
