import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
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
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(1024)
  imageUrl?: string | null;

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
  imageUrl!: string | null;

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
