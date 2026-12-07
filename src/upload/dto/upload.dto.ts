import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

export enum UploadFolder {
  HERO = 'hero',
  DONATION_FUNDS = 'donation-funds',
  BENEFICIARY_STORIES = 'beneficiary-stories',
  ACTIVITIES = 'activities',
  ADVISORS = 'advisors',
  VOLUNTEER_MEMBERS = 'volunteer-members',
  PAYMENT_METHODS = 'payment-methods',
  DONATION_PROOFS = 'donation-proofs',
  GENERAL = 'general',
}

export class AdminUploadImageQueryDto {
  @ApiPropertyOptional({ enum: UploadFolder, default: UploadFolder.GENERAL })
  @IsOptional()
  @IsEnum(UploadFolder)
  folder?: UploadFolder = UploadFolder.GENERAL;
}

export class UploadResponseDto {
  @ApiProperty()
  key!: string;

  @ApiProperty()
  url!: string;

  @ApiProperty()
  mimeType!: string;

  @ApiProperty()
  size!: number;
}
