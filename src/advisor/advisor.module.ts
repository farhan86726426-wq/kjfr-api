import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AdminAdvisorController,
  PublicAdvisorController,
} from './advisor.controller';
import { AdvisorService } from './advisor.service';
import { Advisor } from './entities/advisor.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Advisor])],
  controllers: [PublicAdvisorController, AdminAdvisorController],
  providers: [AdvisorService],
  exports: [AdvisorService, TypeOrmModule],
})
export class AdvisorModule {}
