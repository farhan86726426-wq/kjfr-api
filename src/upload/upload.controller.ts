import {
  Controller,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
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
import { AdminUploadImageQueryDto, UploadFolder } from './dto/upload.dto';
import { UploadService } from './upload.service';

const MAX_MULTER_BYTES = 10 * 1024 * 1024;

@ApiTags('Public - Uploads')
@Controller('public/uploads')
export class PublicUploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('payment-proof')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_MULTER_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary: 'Upload manual donation payment proof screenshot (JPEG/PNG/WebP/GIF)',
  })
  async uploadPaymentProof(
    @UploadedFile() file: Express.Multer.File,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.uploadService.uploadImage(
      file,
      UploadFolder.DONATION_PROOFS,
      null,
      meta,
    );
    return {
      message: 'Payment proof uploaded successfully',
      data,
    };
  }
}

@ApiTags('Admin - Uploads')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/uploads')
export class AdminUploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_MULTER_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary: 'Upload image to object storage for website sections',
  })
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Query() query: AdminUploadImageQueryDto,
    @CurrentAdmin() admin: AuthenticatedAdminContext,
    @RequestMeta() meta: RequestMetadata,
  ) {
    const data = await this.uploadService.uploadImage(
      file,
      query.folder ?? UploadFolder.GENERAL,
      admin.id,
      meta,
    );
    return {
      message: 'Image uploaded successfully',
      data,
    };
  }
}
