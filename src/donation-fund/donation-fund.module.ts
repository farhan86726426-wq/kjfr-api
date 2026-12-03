import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Donation } from '../donation/entities/donation.entity';
import {
  AdminDonationFundController,
  PublicDonationFundController,
} from './donation-fund.controller';
import { DonationFundService } from './donation-fund.service';
import { DonationFund } from './entities/donation-fund.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DonationFund, Donation])],
  controllers: [PublicDonationFundController, AdminDonationFundController],
  providers: [DonationFundService],
  exports: [DonationFundService, TypeOrmModule],
})
export class DonationFundModule {}
