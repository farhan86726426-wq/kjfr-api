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
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { CurrentAdmin } from '../common/decorators/current-admin.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedAdminContext } from '../auth/strategies/jwt.strategy';
import { AdminService } from './admin.service';
import {
  CreateAdminUserDto,
  UpdateAdminUserDto,
  UpdateMyProfileDto,
} from './dto/admin-profile.dto';

@ApiTags('Admin - Users & Profile')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/users')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  async list() {
    return {
      message: 'Admin users retrieved successfully',
      data: await this.adminService.listAll(),
    };
  }

  @Patch('me')
  async updateMe(
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @Body() dto: UpdateMyProfileDto,
  ) {
    return {
      message: 'Profile updated successfully',
      data: await this.adminService.updateMyProfile(admin.id, dto),
    };
  }

  @Post()
  async create(@Body() dto: CreateAdminUserDto) {
    return {
      message: 'Admin user created successfully',
      data: await this.adminService.createAdmin(dto),
    };
  }

  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdminUserDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
  ) {
    return {
      message: 'Admin user updated successfully',
      data: await this.adminService.updateAdmin(id, dto, admin.id),
    };
  }

  @Delete(':id')
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
  ) {
    await this.adminService.deleteAdmin(id, admin.id);
    return {
      message: 'Admin user deleted successfully',
      data: null,
    };
  }
}
