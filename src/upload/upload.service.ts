import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { AuditLogService } from '../audit-log/audit-log.service';
import { RequestMetadata } from '../common/decorators/request-meta.decorator';
import { UploadFolder, UploadResponseDto } from './dto/upload.dto';

interface DetectedImageType {
  mimeType: string;
  extension: string;
}

/**
 * Validate image buffer via magic bytes instead of trusting client MIME type or filename.
 */
export function detectImageTypeFromBuffer(
  buffer: Buffer,
): DetectedImageType | null {
  if (!buffer || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: 'image/png', extension: 'png' };
  }

  // GIF: GIF87a or GIF89a
  const header6 = buffer.subarray(0, 6).toString('ascii');
  if (header6 === 'GIF87a' || header6 === 'GIF89a') {
    return { mimeType: 'image/gif', extension: 'gif' };
  }

  // WEBP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { mimeType: 'image/webp', extension: 'webp' };
  }

  return null;
}

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly s3Client: S3Client | null = null;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;
  private readonly maxFileSizeBytes: number;

  constructor(
    private readonly configService: ConfigService,
    private readonly auditLogService: AuditLogService,
  ) {
    this.bucket = this.configService.get<string>('storage.bucket', '');
    this.publicBaseUrl = this.configService.get<string>(
      'storage.publicBaseUrl',
      '',
    );
    this.maxFileSizeBytes = this.configService.get<number>(
      'storage.maxFileSizeBytes',
      5 * 1024 * 1024,
    );

    const endpoint = this.configService.get<string>('storage.endpoint', '');
    const accessKeyId = this.configService.get<string>('storage.accessKey', '');
    const secretAccessKey = this.configService.get<string>(
      'storage.secretKey',
      '',
    );

    if (endpoint && this.bucket && accessKeyId && secretAccessKey) {
      this.s3Client = new S3Client({
        endpoint,
        region: this.configService.get<string>('storage.region', 'auto'),
        forcePathStyle: this.configService.get<boolean>(
          'storage.forcePathStyle',
          false,
        ),
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
    } else {
      this.logger.warn(
        'Object storage is not configured; image uploads will be disabled until STORAGE_* env vars are set.',
      );
    }
  }

  async uploadImage(
    file: Express.Multer.File | undefined,
    folder: UploadFolder,
    adminId: string | null,
    meta: RequestMetadata,
  ): Promise<UploadResponseDto> {
    if (!this.s3Client || !this.publicBaseUrl) {
      throw new ServiceUnavailableException(
        'Object storage is not configured on the server',
      );
    }

    if (!file || !file.buffer || file.size === 0) {
      throw new BadRequestException('Image file is required');
    }

    if (file.size > this.maxFileSizeBytes) {
      throw new BadRequestException(
        `File size exceeds maximum limit of ${this.maxFileSizeBytes} bytes`,
      );
    }

    const detected = detectImageTypeFromBuffer(file.buffer);
    if (!detected) {
      throw new BadRequestException(
        'Unsupported or invalid image format. Allowed formats: JPEG, PNG, WebP, GIF',
      );
    }

    const safeFilename = `${crypto.randomUUID()}.${detected.extension}`;
    const key = `${folder}/${safeFilename}`;

    try {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: detected.mimeType,
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to upload object key=${key}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Failed to store uploaded image',
      );
    }

    const url = `${this.publicBaseUrl}/${key}`;

    await this.auditLogService.record({
      adminUserId: adminId,
      action: 'IMAGE_UPLOADED',
      resourceType: 'Upload',
      resourceId: key,
      status: 'SUCCESS',
      httpMethod: meta.httpMethod,
      endpoint: meta.endpoint,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: {
        folder,
        mimeType: detected.mimeType,
        size: file.size,
      },
    });

    return {
      key,
      url,
      mimeType: detected.mimeType,
      size: file.size,
    };
  }
}
