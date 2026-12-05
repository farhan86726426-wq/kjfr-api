import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { IsSafeUrl } from '../../common/validators/is-safe-url.validator';

export class HomepageSectionCopyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  eyebrow!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(240)
  title!: string;

  @IsString()
  @MaxLength(1200)
  subtitle!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  ctaLabel?: string | null;

  @IsOptional()
  @IsSafeUrl({ allowRelative: true })
  @MaxLength(512)
  ctaHref?: string | null;
}

export class HomepagePillarDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1200)
  description!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  icon!: string;
}

export class HomepageMissionVisionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(240)
  heading!: string;

  @IsArray()
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => HomepagePillarDto)
  pillars!: HomepagePillarDto[];
}

export class HomepageCommunityCtaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  eyebrow!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(240)
  title!: string;

  @IsString()
  @MaxLength(1200)
  subtitle!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  donateLabel!: string;

  @IsSafeUrl({ allowRelative: true })
  @MaxLength(512)
  donateHref!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  contactLabel!: string;

  @IsSafeUrl({ allowRelative: true })
  @MaxLength(512)
  contactHref!: string;
}

export class HomepageQuickDonateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(240)
  title!: string;

  @IsString()
  @MaxLength(1200)
  description!: string;
}

export class UpsertHomepageContentDto {
  @ValidateNested()
  @Type(() => HomepageQuickDonateDto)
  quickDonate!: HomepageQuickDonateDto;

  @ValidateNested()
  @Type(() => HomepageSectionCopyDto)
  financialTransparency!: HomepageSectionCopyDto;

  @ValidateNested()
  @Type(() => HomepageSectionCopyDto)
  contributors!: HomepageSectionCopyDto;

  @ValidateNested()
  @Type(() => HomepageSectionCopyDto)
  donationFunds!: HomepageSectionCopyDto;

  @ValidateNested()
  @Type(() => HomepageSectionCopyDto)
  activities!: HomepageSectionCopyDto;

  @ValidateNested()
  @Type(() => HomepageMissionVisionDto)
  missionVisionValues!: HomepageMissionVisionDto;

  @ValidateNested()
  @Type(() => HomepageSectionCopyDto)
  executiveCommittee!: HomepageSectionCopyDto;

  @ValidateNested()
  @Type(() => HomepageSectionCopyDto)
  advisoryBoard!: HomepageSectionCopyDto;

  @ValidateNested()
  @Type(() => HomepageSectionCopyDto)
  partners!: HomepageSectionCopyDto;

  @ValidateNested()
  @Type(() => HomepageCommunityCtaDto)
  communityCta!: HomepageCommunityCtaDto;
}
