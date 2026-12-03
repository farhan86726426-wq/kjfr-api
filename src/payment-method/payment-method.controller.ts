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
import {
  AdminPaymentMethodQueryDto,
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto,
  UpdatePaymentMethodStatusDto,
} from './dto/payment-method.dto';
import { PaymentMethodService } from './payment-method.service';

@ApiTags('Public - Payment Methods')
@Controller('public/payment-methods')
export class PublicPaymentMethodController {
  constructor(private readonly paymentMethodService: PaymentMethodService) {}

  @Get()
  @ApiOperation({ summary: 'List active manual payment methods' })
  async findPublicAll() {
    const data = await this.paymentMethodService.findPublicAll();
    return {
      message: 'Payment methods retrieved successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get payment instructions and account info for a payment method',
  })
  async findPublicById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.paymentMethodService.findPublicById(id);
    return {
      message: 'Payment method retrieved successfully',
      data,
    };
  }
}

@ApiTags('Admin - Payment Methods')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/payment-methods')
export class AdminPaymentMethodController {
  constructor(private readonly paymentMethodService: PaymentMethodService) {}

  @Get()
  @ApiOperation({ summary: 'List all payment methods for admin management' })
  findAdminList(@Query() query: AdminPaymentMethodQueryDto) {
    return this.paymentMethodService.findAdminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new manual payment method' })
  async create(
    @Body() dto: CreatePaymentMethodDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.paymentMethodService.create(dto, admin.id, meta);
    return {
      message: 'Payment method created successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get payment method by ID' })
  async findAdminById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.paymentMethodService.findAdminById(id);
    return {
      message: 'Payment method retrieved successfully',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update payment method details/instructions' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePaymentMethodDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.paymentMethodService.update(id, dto, admin.id, meta);
    return {
      message: 'Payment method updated successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a payment method' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    await this.paymentMethodService.remove(id, admin.id, meta);
    return {
      message: 'Payment method deleted successfully',
      data: null,
    };
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Activate or deactivate a payment method' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePaymentMethodStatusDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.paymentMethodService.updateStatus(
      id,
      dto,
      admin.id,
      meta,
    );
    return {
      message: 'Payment method status updated successfully',
      data,
    };
  }
}
