import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Activity } from '../activity/entities/activity.entity';
import { Advisor } from '../advisor/entities/advisor.entity';
import { BeneficiaryStory } from '../beneficiary-story/entities/beneficiary-story.entity';
import { DonationFund } from '../donation-fund/entities/donation-fund.entity';
import { Donation } from '../donation/entities/donation.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Donation,
      DonationFund,
      Activity,
      Advisor,
      BeneficiaryStory,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
