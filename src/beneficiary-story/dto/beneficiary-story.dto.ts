import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { IsSafeUrl } from '../../common/validators/is-safe-url.validator';

export class CreateBeneficiaryStoryDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(220)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase alphanumeric with hyphens',
  })
  @MaxLength(160)
  slug?: string;

  @ApiPropertyOptional({ description: 'Requires hasConsent=true before publishing' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  beneficiaryName?: string | null;

  @ApiPropertyOptional({
    default: false,
    description: 'Confirmed beneficiary consent to publish identifiable info/photos',
  })
  @IsOptional()
  @IsBoolean()
  hasConsent?: boolean;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  shortDescription!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(15000)
  fullDescription!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(1024)
  coverImageUrl?: string | null;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsSafeUrl({ allowRelative: true }, { each: true })
  @MaxLength(1024, { each: true })
  additionalImages?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  assistanceInfo?: string | null;

  @ApiPropertyOptional({ example: '25000.00' })
  @IsOptional()
  @Transform(({ value }) => (value !== null && value !== undefined ? String(value) : value))
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'assistanceAmount must be a positive decimal with up to 2 decimal places',
  })
  assistanceAmount?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class UpdateBeneficiaryStoryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(220)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase alphanumeric with hyphens',
  })
  @MaxLength(160)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  beneficiaryName?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasConsent?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  shortDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(15000)
  fullDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(1024)
  coverImageUrl?: string | null;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsSafeUrl({ allowRelative: true }, { each: true })
  @MaxLength(1024, { each: true })
  additionalImages?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  assistanceInfo?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }) => (value !== null && value !== undefined ? String(value) : value))
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'assistanceAmount must be a positive decimal with up to 2 decimal places',
  })
  assistanceAmount?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class UpdateBeneficiaryStoryStatusDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class StoryFeaturedQueryDto {
  @ApiPropertyOptional({ default: 4, minimum: 1, maximum: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4)
  limit?: number = 4;
}

export class AdminBeneficiaryStoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isFeatured?: boolean;
}

export class PublicBeneficiaryStoryResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  slug!: string;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ nullable: true })
  beneficiaryName!: string | null;

  @ApiProperty()
  shortDescription!: string;

  @ApiProperty()
  fullDescription!: string;

  @ApiPropertyOptional({ nullable: true })
  coverImageUrl!: string | null;

  @ApiProperty({ type: [String] })
  additionalImages!: string[];

  @ApiPropertyOptional({ nullable: true })
  assistanceInfo!: string | null;

  @ApiPropertyOptional({ nullable: true })
  assistanceAmount!: string | null;

  @ApiProperty()
  isFeatured!: boolean;

  @ApiProperty()
  displayOrder!: number;

  @ApiProperty()
  createdAt!: Date;
}

export class AdminBeneficiaryStoryResponseDto extends PublicBeneficiaryStoryResponseDto {
  @ApiProperty()
  hasConsent!: boolean;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty()
  isPublished!: boolean;

  @ApiProperty()
  updatedAt!: Date;
}
