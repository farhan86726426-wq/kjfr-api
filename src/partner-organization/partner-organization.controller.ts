import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { UpsertPartnerOrganizationDto } from './dto/partner-organization.dto';
import { PartnerOrganizationService } from './partner-organization.service';

@ApiTags('Public - Partners')
@Controller('public/partners')
export class PublicPartnerOrganizationController {
  constructor(private readonly service: PartnerOrganizationService) {}

  @Get()
  @ApiOperation({ summary: 'List published partner organizations' })
  async list() {
    return {
      message: 'Partner organizations retrieved successfully',
      data: await this.service.findPublic(),
    };
  }
}

@ApiTags('Admin - Partners')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/partners')
export class AdminPartnerOrganizationController {
  constructor(private readonly service: PartnerOrganizationService) {}

  @Get()
  async list() {
    return {
      message: 'Partner organizations retrieved successfully',
      data: await this.service.findAllAdmin(),
    };
  }

  @Post()
  async create(@Body() dto: UpsertPartnerOrganizationDto) {
    return {
      message: 'Partner organization created successfully',
      data: await this.service.create(dto),
    };
  }

  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<UpsertPartnerOrganizationDto>,
  ) {
    return {
      message: 'Partner organization updated successfully',
      data: await this.service.update(id, dto),
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return { message: 'Partner organization deleted successfully', data: null };
  }
}

