import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AdminUser } from '../admin/entities/admin-user.entity';
import { REFRESH_TOKEN_COOKIE } from '../common/constants/cookies.constant';
import { AdminRole } from '../common/constants/roles.constant';
import { CurrentAdmin } from '../common/decorators/current-admin.decorator';
import {
  RequestMeta,
  RequestMetadata,
} from '../common/decorators/request-meta.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { SkipCsrf } from '../common/decorators/skip-csrf.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { AuthenticatedAdminContext } from './strategies/jwt.strategy';

@ApiTags('Admin - Auth')
@Controller('admin/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @SkipCsrf()
  @UseGuards(LocalAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Super Admin login (sets HttpOnly auth cookies)' })
  @ApiBody({ type: LoginDto })
  async login(
    @Body() _dto: LoginDto,
    @Req() req: Request & { user: AdminUser },
    @RequestMeta() meta: RequestMetadata,
    @Res({ passthrough: true }) res: Response,
  ) {
    const data = await this.authService.login(req.user, meta, res);
    return {
      message: 'Login successful',
      data,
    };
  }

  @Post('refresh')
  @SkipCsrf()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Rotate refresh token from HttpOnly cookie and issue fresh tokens',
  })
  async refresh(
    @Req() req: Request,
    @RequestMeta() meta: RequestMetadata,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE] as
      | string
      | undefined;
    const data = await this.authService.refresh(rawRefreshToken, meta, res);
    return {
      message: 'Token refreshed successfully',
      data,
    };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AdminRole.SUPER_ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and revoke current refresh session' })
  async logout(
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(admin.id, admin.sessionId, meta, res);
    return {
      message: 'Logged out successfully',
      data: null,
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AdminRole.SUPER_ADMIN)
  @ApiCookieAuth()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current Super Admin profile' })
  async me(@CurrentAdmin() admin: AuthenticatedAdminContext) {
    const data = await this.authService.getProfile(admin.id);
    return {
      message: 'Admin profile retrieved successfully',
      data,
    };
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AdminRole.SUPER_ADMIN)
  @ApiCookieAuth()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List active Super Admin refresh sessions' })
  async listSessions(@CurrentAdmin() admin: AuthenticatedAdminContext) {
    const data = await this.authService.listSessions(admin.id, admin.sessionId);
    return {
      message: 'Active sessions retrieved successfully',
      data,
    };
  }

  @Delete('sessions/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AdminRole.SUPER_ADMIN)
  @ApiCookieAuth()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke a specific Super Admin refresh session' })
  async revokeSession(
    @Param('id', ParseUUIDPipe) sessionId: string,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.revokeSession(
      admin.id,
      sessionId,
      admin.sessionId,
      meta,
      res,
    );
    return {
      message: 'Session revoked successfully',
      data: null,
    };
  }
}
