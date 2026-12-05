import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerOrganization } from './entities/partner-organization.entity';
import {
  AdminPartnerOrganizationController,
  PublicPartnerOrganizationController,
} from './partner-organization.controller';
import { PartnerOrganizationService } from './partner-organization.service';

@Module({
  imports: [TypeOrmModule.forFeature([PartnerOrganization])],
  controllers: [
    PublicPartnerOrganizationController,
    AdminPartnerOrganizationController,
  ],
  providers: [PartnerOrganizationService],
})
export class PartnerOrganizationModule {}
