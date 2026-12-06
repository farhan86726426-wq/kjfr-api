import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { IsSafeUrl } from '../../common/validators/is-safe-url.validator';

export class UpsertHeroDto {
  @ApiProperty({ description: 'Bengali heading for homepage hero' })
  @IsString()
  @MaxLength(500)
  headingBn!: string;

  @ApiPropertyOptional({ description: 'Optional English heading' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  headingEn?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitle?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  founderName?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  founderTitle?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(250)
  founderOrganization?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(1024)
  imageUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(1024)
  mobileImageUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(4000)
  desktopWidthPx?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(2500)
  desktopHeightPx?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(2000)
  mobileWidthPx?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(2500)
  mobileHeightPx?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  primaryButtonText?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(512)
  primaryButtonUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  secondaryButtonText?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(512)
  secondaryButtonUrl?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

export class PublicHeroResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  headingBn!: string;

  @ApiPropertyOptional({ nullable: true })
  headingEn!: string | null;

  @ApiPropertyOptional({ nullable: true })
  subtitle!: string | null;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ nullable: true })
  founderName!: string | null;

  @ApiPropertyOptional({ nullable: true })
  founderTitle!: string | null;

  @ApiPropertyOptional({ nullable: true })
  founderOrganization!: string | null;

  @ApiPropertyOptional({ nullable: true })
  imageUrl!: string | null;

  @ApiPropertyOptional({ nullable: true })
  mobileImageUrl!: string | null;

  @ApiPropertyOptional({ nullable: true })
  desktopWidthPx!: number | null;

  @ApiPropertyOptional({ nullable: true })
  desktopHeightPx!: number | null;

  @ApiPropertyOptional({ nullable: true })
  mobileWidthPx!: number | null;

  @ApiPropertyOptional({ nullable: true })
  mobileHeightPx!: number | null;

  @ApiPropertyOptional({ nullable: true })
  primaryButtonText!: string | null;

  @ApiPropertyOptional({ nullable: true })
  primaryButtonUrl!: string | null;

  @ApiPropertyOptional({ nullable: true })
  secondaryButtonText!: string | null;

  @ApiPropertyOptional({ nullable: true })
  secondaryButtonUrl!: string | null;

  @ApiProperty()
  updatedAt!: Date;
}

export class AdminHeroResponseDto extends PublicHeroResponseDto {
  @ApiProperty()
  isActive!: boolean;

  @ApiProperty()
  isPublished!: boolean;

  @ApiProperty()
  createdAt!: Date;
}
