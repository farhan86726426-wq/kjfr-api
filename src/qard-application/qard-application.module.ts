import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { DataSource, Repository } from 'typeorm';
import { FinancialEntry } from '../financial-report/entities/financial-entry.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { SkipCsrf } from '../common/decorators/skip-csrf.decorator';
import { QardApplication } from './entities/qard-application.entity';
import { SiteSettings } from '../site-content/entities/site-content.entity';

export class CreateQardApplicationDto {
  @IsString() @IsNotEmpty() @MaxLength(160) applicantName!: string;
  @IsString() @IsNotEmpty() @MaxLength(160) applicantFatherName!: string;
  @IsString() @IsNotEmpty() @MaxLength(30) applicantPhone!: string;
  @IsString() @IsNotEmpty() @MaxLength(30) applicantNid!: string;
  @IsOptional() @IsString() @MaxLength(160) occupation?: string | null;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) monthlyIncome?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) familyMembers?: number | null;
  @IsString() @IsNotEmpty() @MaxLength(1000) presentAddress!: string;
  @IsOptional() @IsString() @MaxLength(1024) applicantPhoto?: string | null;
  @Transform(({ value }) => String(value ?? '').replace(/,/g, '').trim())
  @Matches(/^\d+(\.\d{1,2})?$/)
  requestedLoanAmount!: string;
  @IsString() @IsNotEmpty() @MaxLength(160) loanPurpose!: string;
  @IsIn(['৫-১০ দিন', '৫-১৫ দিন', '৫-৩০ দিন', '৩ মাস', '১০০ দিন', '৬ মাস']) repaymentDuration!: string;
  @IsOptional() @IsString() @MaxLength(2000) businessDescription?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) disbursementDate?: string | null;
  @IsString() @IsNotEmpty() @MaxLength(160) guarantorName!: string;
  @IsString() @IsNotEmpty() @MaxLength(160) guarantorFatherName!: string;
  @IsString() @IsNotEmpty() @MaxLength(30) guarantorPhone!: string;
  @IsString() @IsNotEmpty() @MaxLength(30) guarantorNid!: string;
  @IsOptional() @IsString() @MaxLength(160) guarantorOccupation?: string | null;
  @IsString() @IsNotEmpty() @MaxLength(40) guarantorRelation!: string;
  @IsString() @IsNotEmpty() @MaxLength(1000) guarantorAddress!: string;
  @IsOptional() @IsString() @MaxLength(1024) guarantorPhoto?: string | null;
  @IsOptional() @IsString() @MaxLength(1000) loanTerms?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) specialConditions?: string | null;
  @IsBoolean() applicantConsent!: boolean;
  @IsBoolean() guarantorRepaymentConsent!: boolean;
  @IsBoolean() guarantorInformationConsent!: boolean;
  @IsBoolean() guarantorCooperationConsent!: boolean;
  @IsOptional() @IsString() @MaxLength(2000) declaration?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) applicantSignature?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) guarantorSignature?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) signatureDate?: string | null;
}

export class UpdateQardStatusDto {
  @IsOptional() @IsIn(['PENDING', 'APPROVED', 'REJECTED']) status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  @IsOptional() @IsIn(['pending', 'under_review', 'approved', 'rejected', 'disbursed', 'completed']) applicationStatus?: 'pending' | 'under_review' | 'approved' | 'rejected' | 'disbursed' | 'completed';
  @IsOptional() @IsString() @MaxLength(1000) adminNotes?: string | null;
  @IsOptional() @IsString() @MaxLength(160) verifiedBy?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) verificationDate?: string | null;
  @IsOptional() @IsString() @MaxLength(160) approvedBy?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) approvalDate?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) approvalRemarks?: string | null;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) approvedLoanAmount?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) monthlyInstallment?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) repaymentPeriod?: number | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) disbursementDate?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) verifierSignature?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) officerSignature?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) approverSignature?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) finalApprovalSignature?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) signatureDate?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) specialConditions?: string | null;
}

@Injectable()
export class QardApplicationService {
  constructor(
    @InjectRepository(QardApplication)
    private readonly repo: Repository<QardApplication>,
    private readonly dataSource: DataSource,
    @InjectRepository(SiteSettings)
    private readonly settingsRepo: Repository<SiteSettings>,
  ) {}

  findAllAdmin(): Promise<QardApplication[]> {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async create(dto: CreateQardApplicationDto): Promise<QardApplication> {
    if (
      !dto.applicantConsent ||
      !dto.guarantorRepaymentConsent ||
      !dto.guarantorInformationConsent ||
      !dto.guarantorCooperationConsent
    ) {
      throw new BadRequestException(
        'Applicant and guarantor consents are required',
      );
    }

    const today = new Date();
    const year = today.getUTCFullYear();
    const applicationNumber = `KJFR-QH-${year}-${Date.now().toString().slice(-6)}`;
    const referenceCode = `QH-${year}-${Date.now().toString(36).slice(-6).toUpperCase()}`;
    const applicationDate = today.toISOString().slice(0, 10);
    const settings = await this.settingsRepo.find({ take: 1 });
    const policy = settings[0];
    const entity = this.repo.create({
      referenceCode,
      applicationNumber,
      applicationDate,
      applicantName: dto.applicantName.trim(),
      applicantFatherName: dto.applicantFatherName.trim(),
      applicantPhone: dto.applicantPhone.trim(),
      applicantNid: dto.applicantNid.trim(),
      occupation: dto.occupation?.trim() || null,
      monthlyIncome: dto.monthlyIncome != null ? String(dto.monthlyIncome) : null,
      familyMembers: dto.familyMembers ?? null,
      presentAddress: dto.presentAddress.trim(),
      applicantPhoto: dto.applicantPhoto?.trim() || null,
      requestedLoanAmount: dto.requestedLoanAmount,
      loanPurpose: dto.loanPurpose.trim(),
      repaymentPeriod: null,
      repaymentDuration: dto.repaymentDuration,
      businessDescription: dto.businessDescription?.trim() || null,
      disbursementDate: dto.disbursementDate ?? null,
      nomineeName: dto.guarantorName.trim(),
      nomineePhone: dto.guarantorPhone.trim(),
      nomineeNid: dto.guarantorNid.trim(),
      nomineeOccupation: dto.guarantorOccupation?.trim() || null,
      nomineeRelation: dto.guarantorRelation.trim(),
      nomineeDateOfBirth: null,
      nomineeAddress: dto.guarantorAddress.trim(),
      nomineePhoto: dto.guarantorPhoto?.trim() || null,
      guarantorName: dto.guarantorName.trim(),
      guarantorFatherName: dto.guarantorFatherName.trim(),
      guarantorPhone: dto.guarantorPhone.trim(),
      guarantorNid: dto.guarantorNid.trim(),
      guarantorOccupation: dto.guarantorOccupation?.trim() || null,
      guarantorRelation: dto.guarantorRelation.trim(),
      guarantorAddress: dto.guarantorAddress.trim(),
      guarantorPhoto: dto.guarantorPhoto?.trim() || null,
      loanTerms: policy?.qardLoanTerms?.trim() || null,
      specialConditions: policy?.qardSpecialConditions?.trim() || null,
      applicantConsent: dto.applicantConsent,
      nomineeConsent: dto.guarantorRepaymentConsent,
      guarantorRepaymentConsent: dto.guarantorRepaymentConsent,
      guarantorInformationConsent: dto.guarantorInformationConsent,
      guarantorCooperationConsent: dto.guarantorCooperationConsent,
      declaration: policy?.qardDeclaration?.trim() || null,
      applicantSignature: dto.applicantSignature?.trim() || null,
      nomineeSignature: dto.guarantorSignature?.trim() || null,
      guarantorSignature: dto.guarantorSignature?.trim() || null,
      signatureDate: dto.signatureDate ?? null,
      applicationStatus: 'pending',
      status: 'PENDING',
    });
    return this.repo.save(entity);
  }

  async trackByCode(code: string) {
    const normalized = code.trim().toUpperCase();
    const item = await this.repo.findOne({
      where: { referenceCode: normalized },
    });
    if (!item) {
      throw new NotFoundException('Application tracking code not found');
    }
    return {
      referenceCode: item.referenceCode,
      purposeCategory: item.loanPurpose,
      requestedAmount: item.requestedLoanAmount,
      status: item.status,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  async updateStatus(id: string, dto: UpdateQardStatusDto): Promise<QardApplication> {
    return this.dataSource.transaction(async (manager) => {
      const applications = manager.getRepository(QardApplication);
      const entries = manager.getRepository(FinancialEntry);
      const existing = await applications.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!existing) throw new NotFoundException('Qard application not found');
      if (dto.status) existing.status = dto.status;
      if (dto.applicationStatus) {
        existing.applicationStatus = dto.applicationStatus;
        if (['approved', 'disbursed', 'completed'].includes(dto.applicationStatus)) {
          existing.status = 'APPROVED';
        } else if (dto.applicationStatus === 'rejected') {
          existing.status = 'REJECTED';
        } else {
          existing.status = 'PENDING';
        }
      }
      const nullableTextFields = [
        'adminNotes', 'verifiedBy', 'approvedBy', 'approvalRemarks',
        'verifierSignature', 'officerSignature', 'approverSignature',
        'finalApprovalSignature', 'specialConditions', 'disbursementDate',
        'verificationDate', 'approvalDate', 'signatureDate',
      ] as const;
      nullableTextFields.forEach((field) => {
        if (dto[field as keyof UpdateQardStatusDto] !== undefined) {
          (existing as unknown as Record<string, unknown>)[field] =
            dto[field as keyof UpdateQardStatusDto];
        }
      });
      if (dto.approvedLoanAmount !== undefined) {
        existing.approvedLoanAmount =
          dto.approvedLoanAmount == null ? null : String(dto.approvedLoanAmount);
      }
      if (dto.monthlyInstallment !== undefined) {
        existing.monthlyInstallment =
          dto.monthlyInstallment == null ? null : String(dto.monthlyInstallment);
      }
      if (dto.repaymentPeriod !== undefined) {
        existing.repaymentPeriod = dto.repaymentPeriod ?? null;
      }

      const saved = await applications.save(existing);
      const linkedEntry = await entries.findOne({
        where: { sourceQardApplicationId: saved.id },
      });
      const approvedAmount = Number(saved.approvedLoanAmount);
      if (saved.status === 'APPROVED') {
        if (!Number.isFinite(approvedAmount) || approvedAmount <= 0) {
          throw new BadRequestException(
            'Enter a positive approved loan amount before approving this application.',
          );
        }
        const financialEntry = linkedEntry ?? entries.create();
        Object.assign(financialEntry, {
          date: saved.disbursementDate ?? saved.approvalDate ?? saved.applicationDate,
          type: 'expense' as const,
          category: 'কর্জে হাসানা ঋণ বিতরণ',
          title: 'অনুমোদিত কর্জে হাসানা ঋণ বিতরণ',
          amount: String(saved.approvedLoanAmount),
          fundName: 'কর্জে হাসানা তহবিল',
          homepageCard: 'qard-loan' as const,
          beneficiaryCount: 1,
          sourceQardApplicationId: saved.id,
          reference: saved.applicationNumber,
          isPublished: true,
        });
        await entries.save(financialEntry);
      } else if (linkedEntry) {
        await entries.remove(linkedEntry);
      }
      return saved;
    });
  }

  async remove(id: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Qard application not found');
    await this.repo.remove(existing);
  }
}

@ApiTags('Public - Qard Applications')
@Controller('public/qard-applications')
export class PublicQardApplicationController {
  constructor(private readonly service: QardApplicationService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @SkipCsrf()
  async create(@Body() dto: CreateQardApplicationDto) {
    return {
      message: 'Qard application submitted successfully',
      data: await this.service.create(dto),
    };
  }

  @Get('track/:code')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async track(@Param('code') code: string) {
    return {
      message: 'Application tracking status retrieved successfully',
      data: await this.service.trackByCode(code),
    };
  }
}

@ApiTags('Admin - Qard Applications')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/qard-applications')
export class AdminQardApplicationController {
  constructor(private readonly service: QardApplicationService) {}

  @Get()
  async list() {
    return {
      message: 'Qard applications retrieved successfully',
      data: await this.service.findAllAdmin(),
    };
  }

  @Patch(':id/status')
  async updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateQardStatusDto) {
    return {
      message: 'Qard application status updated successfully',
      data: await this.service.updateStatus(id, dto),
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return {
      message: 'Qard application deleted permanently',
      data: null,
    };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([QardApplication, FinancialEntry, SiteSettings])],
  controllers: [PublicQardApplicationController, AdminQardApplicationController],
  providers: [QardApplicationService],
})
export class QardApplicationModule {}
