import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HomepageContentEntity } from './entities/homepage-content.entity';
import {
  AdminHomepageContentController,
  PublicHomepageContentController,
} from './homepage-content.controller';
import { HomepageContentService } from './homepage-content.service';

@Module({
  imports: [TypeOrmModule.forFeature([HomepageContentEntity])],
  controllers: [
    PublicHomepageContentController,
    AdminHomepageContentController,
  ],
  providers: [HomepageContentService],
  exports: [HomepageContentService],
})
export class HomepageContentModule {}
