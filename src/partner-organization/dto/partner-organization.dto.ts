import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { IsSafeUrl } from '../../common/validators/is-safe-url.validator';

export class UpsertPartnerOrganizationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1200)
  shortDescription!: string;

  @IsOptional()
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(1024)
  logoUrl?: string | null;

  @IsOptional()
  @IsSafeUrl()
  @MaxLength(512)
  websiteUrl?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
