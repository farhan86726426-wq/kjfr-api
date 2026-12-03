import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AdminBeneficiaryStoryController,
  PublicBeneficiaryStoryController,
} from './beneficiary-story.controller';
import { BeneficiaryStoryService } from './beneficiary-story.service';
import { BeneficiaryStory } from './entities/beneficiary-story.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BeneficiaryStory])],
  controllers: [
    PublicBeneficiaryStoryController,
    AdminBeneficiaryStoryController,
  ],
  providers: [BeneficiaryStoryService],
  exports: [BeneficiaryStoryService, TypeOrmModule],
})
export class BeneficiaryStoryModule {}
