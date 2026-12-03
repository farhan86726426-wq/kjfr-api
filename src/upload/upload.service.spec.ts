import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditLogService } from '../audit-log/audit-log.service';
import { UploadFolder } from './dto/upload.dto';
import { detectImageTypeFromBuffer, UploadService } from './upload.service';

describe('UploadService & Magic-Byte Validation', () => {
  const mockAuditLogService = {
    record: jest.fn().mockResolvedValue(undefined),
  } as unknown as AuditLogService;

  const storageValues: Record<string, unknown> = {
    'storage.bucket': 'test-bucket',
    'storage.publicBaseUrl': 'https://cdn.example.org',
    'storage.endpoint': 'https://s3.example.org',
    'storage.accessKey': 'test-access',
    'storage.secretKey': 'test-secret',
    'storage.maxFileSizeBytes': 1024,
  };

  const mockConfigService = {
    getOrThrow: jest.fn((key: string) => storageValues[key]),
    get: jest.fn((key: string, defaultVal?: unknown) =>
      key in storageValues ? storageValues[key] : defaultVal,
    ),
  } as unknown as ConfigService;

  const meta = {
    ipAddress: '127.0.0.1',
    userAgent: 'jest',
    requestId: 'req-1',
    endpoint: '/api/v1/admin/uploads/image',
    httpMethod: 'POST',
  };

  it('detects valid PNG, JPEG, GIF, and WebP magic bytes', () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const jpg = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    const gif = Buffer.from('GIF89a000000', 'ascii');
    const webp = Buffer.from('RIFF0000WEBP', 'ascii');

    expect(detectImageTypeFromBuffer(png)).toEqual({
      mimeType: 'image/png',
      extension: 'png',
    });
    expect(detectImageTypeFromBuffer(jpg)).toEqual({
      mimeType: 'image/jpeg',
      extension: 'jpg',
    });
    expect(detectImageTypeFromBuffer(gif)).toEqual({
      mimeType: 'image/gif',
      extension: 'gif',
    });
    expect(detectImageTypeFromBuffer(webp)).toEqual({
      mimeType: 'image/webp',
      extension: 'webp',
    });
  });

  it('rejects disguised executable or text files even with image mimetype', async () => {
    const service = new UploadService(mockConfigService, mockAuditLogService);
    const fakePng = {
      originalname: '../../evil.png',
      mimetype: 'image/png',
      size: 32,
      buffer: Buffer.from('#!/bin/sh\nrm -rf /tmp/test\n'),
    } as Express.Multer.File;

    await expect(
      service.uploadImage(fakePng, UploadFolder.HERO, 'admin-1', meta),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects files exceeding configured maxFileSizeBytes', async () => {
    const service = new UploadService(mockConfigService, mockAuditLogService);
    const oversized = {
      originalname: 'big.png',
      mimetype: 'image/png',
      size: 2048,
      buffer: Buffer.alloc(2048),
    } as Express.Multer.File;

    await expect(
      service.uploadImage(oversized, UploadFolder.HERO, 'admin-1', meta),
    ).rejects.toThrow(BadRequestException);
  });
});
