import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DonationFund } from '../donation-fund/entities/donation-fund.entity';
import { FinancialEntry } from '../financial-report/entities/financial-entry.entity';
import { PaymentMethod } from '../payment-method/entities/payment-method.entity';
import {
  AdminDonationController,
  PublicDonationController,
} from './donation.controller';
import { DonationService } from './donation.service';
import { Donation } from './entities/donation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Donation, DonationFund, PaymentMethod, FinancialEntry])],
  controllers: [PublicDonationController, AdminDonationController],
  providers: [DonationService],
  exports: [DonationService, TypeOrmModule],
})
export class DonationModule {}
