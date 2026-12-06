import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { IsSafeUrl } from '../../common/validators/is-safe-url.validator';
import { DonationStatus } from '../entities/donation.entity';

export class CreatePublicDonationDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  fundId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  paymentMethodId!: string;

  @ApiPropertyOptional({ example: 'Abdul Karim' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  donorName?: string | null;

  @ApiProperty({ example: '01712345678' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[+\d][\d\s-]{7,20}$/, {
    message: 'donorMobile must be a valid mobile number',
  })
  @MaxLength(30)
  donorMobile!: string;

  @ApiProperty({ example: '1500.00' })
  @Transform(({ value }) => (value !== null && value !== undefined ? String(value) : value))
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'amount must be a positive decimal with up to 2 decimal places',
  })
  amount!: string;

  @ApiProperty({ example: '01712345678' })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @MaxLength(100)
  senderAccountNumber!: string;

  @ApiProperty({ example: 'TRX987654321' })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @MaxLength(120)
  transactionId!: string;

  @ApiPropertyOptional({ description: 'Uploaded payment proof URL' })
  @IsOptional()
  @IsSafeUrl({ allowRelative: false })
  @MaxLength(1024)
  paymentScreenshotUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  donorNotes?: string | null;
}

export class CreateAdminDonationDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  fundId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  paymentMethodId!: string;

  @ApiProperty({ example: 'Abdul Karim' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  donorName!: string;

  @ApiProperty({ example: '01712345678' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[+\d][\d\s-]{7,20}$/, {
    message: 'donorMobile must be a valid mobile number',
  })
  @MaxLength(30)
  donorMobile!: string;

  @ApiProperty({ example: '1500.00' })
  @Transform(({ value }) => (value !== null && value !== undefined ? String(value) : value))
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'amount must be a positive decimal with up to 2 decimal places',
  })
  amount!: string;

  @ApiPropertyOptional({ example: '01712345678' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  senderAccountNumber?: string | null;

  @ApiPropertyOptional({ example: 'TRX987654321' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  transactionId?: string | null;

  @ApiPropertyOptional({ description: 'Uploaded payment proof URL' })
  @IsOptional()
  @IsSafeUrl({ allowRelative: false })
  @MaxLength(1024)
  paymentScreenshotUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  donorNotes?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNotes?: string | null;

  @ApiPropertyOptional({
    enum: [DonationStatus.PENDING, DonationStatus.APPROVED],
    default: DonationStatus.APPROVED,
  })
  @IsOptional()
  @IsEnum([DonationStatus.PENDING, DonationStatus.APPROVED], {
    message: 'status must be either PENDING or APPROVED',
  })
  status?: DonationStatus.PENDING | DonationStatus.APPROVED;
}

export class PublicApprovedDonationDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  donorName!: string;

  @ApiProperty()
  amount!: string;

  @ApiPropertyOptional({ nullable: true })
  fundTitle!: string | null;

  @ApiPropertyOptional({ nullable: true })
  paymentMethodName!: string | null;

  @ApiProperty()
  transactionId!: string;

  @ApiProperty()
  contributionDate!: string;
}

export class ReviewDonationStatusDto {
  @ApiProperty({ enum: [DonationStatus.APPROVED, DonationStatus.REJECTED] })
  @IsEnum([DonationStatus.APPROVED, DonationStatus.REJECTED], {
    message: 'status must be either APPROVED or REJECTED',
  })
  status!: DonationStatus.APPROVED | DonationStatus.REJECTED;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNotes?: string | null;
}

export class AdminDonationQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: DonationStatus })
  @IsOptional()
  @IsEnum(DonationStatus)
  status?: DonationStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  fundId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  paymentMethodId?: string;
}

export class PublicDonationReceiptDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  fundId!: string;

  @ApiProperty()
  paymentMethodId!: string;

  @ApiProperty({ example: '1500.00' })
  amount!: string;

  @ApiProperty({ enum: DonationStatus, example: DonationStatus.PENDING })
  status!: DonationStatus;

  @ApiProperty()
  createdAt!: Date;
}

export class AdminDonationResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  fundId!: string;

  @ApiPropertyOptional({ nullable: true })
  fundTitle!: string | null;

  @ApiProperty()
  paymentMethodId!: string;

  @ApiPropertyOptional({ nullable: true })
  paymentMethodName!: string | null;

  @ApiPropertyOptional({ nullable: true })
  donorName!: string | null;

  @ApiProperty()
  donorMobile!: string;

  @ApiProperty()
  amount!: string;

  @ApiProperty()
  senderAccountNumber!: string;

  @ApiProperty()
  transactionId!: string;

  @ApiPropertyOptional({ nullable: true })
  paymentScreenshotUrl!: string | null;

  @ApiPropertyOptional({ nullable: true })
  donorNotes!: string | null;

  @ApiProperty({ enum: DonationStatus })
  status!: DonationStatus;

  @ApiPropertyOptional({ nullable: true })
  adminNotes!: string | null;

  @ApiPropertyOptional({ nullable: true })
  reviewedById!: string | null;

  @ApiPropertyOptional({ nullable: true })
  reviewedAt!: Date | null;

  @ApiPropertyOptional({ nullable: true })
  ipAddress!: string | null;

  @ApiPropertyOptional({ nullable: true })
  userAgent!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
