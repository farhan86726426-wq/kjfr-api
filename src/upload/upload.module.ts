import { Module } from '@nestjs/common';
import {
  AdminUploadController,
  PublicUploadController,
} from './upload.controller';
import { UploadService } from './upload.service';

@Module({
  controllers: [PublicUploadController, AdminUploadController],
  providers: [UploadService],
  exports: [UploadService],
})
export class UploadModule {}
