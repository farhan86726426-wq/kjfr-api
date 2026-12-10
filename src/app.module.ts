import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ActivityModule } from './activity/activity.module';
import { AdminModule } from './admin/admin.module';
import { AdvisorModule } from './advisor/advisor.module';
import { AuditLogModule } from './audit-log/audit-log.module';
import { AuthModule } from './auth/auth.module';
import { CsrfGuard } from './auth/guards/csrf.guard';
import { BeneficiaryStoryModule } from './beneficiary-story/beneficiary-story.module';
import { CommitteeModule } from './committee/committee.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { RequestIdInterceptor } from './common/interceptors/request-id.interceptor';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';
import configuration from './config/configuration';
import { envValidationSchema } from './config/env.validation';
import { DashboardModule } from './dashboard/dashboard.module';
import { DatabaseModule } from './database/database.module';
import { DonationFundModule } from './donation-fund/donation-fund.module';
import { DonationModule } from './donation/donation.module';
import { DonorModule } from './donor/donor.module';
import { FinancialReportModule } from './financial-report/financial-report.module';
import { FounderModule } from './founder/founder.module';
import { GalleryModule } from './gallery/gallery.module';
import { HealthModule } from './health/health.module';
import { HeroModule } from './hero/hero.module';
import { NoticeModule } from './notice/notice.module';
import { PaymentMethodModule } from './payment-method/payment-method.module';
import { PartnerOrganizationModule } from './partner-organization/partner-organization.module';
import { QardApplicationModule } from './qard-application/qard-application.module';
import { QardBeneficiaryModule } from './qard-beneficiary/qard-beneficiary.module';
import { RealtimeModule } from './realtime/realtime.module';
import { SiteContentModule } from './site-content/site-content.module';
import { UploadModule } from './upload/upload.module';
import { VolunteerMemberModule } from './volunteer-member/volunteer-member.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema: envValidationSchema,
      validationOptions: {
        abortEarly: false,
        allowUnknown: true,
      },
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          ttl: configService.get<number>('throttle.ttlMs', 60000),
          limit: configService.get<number>('throttle.limit', 100),
        },
      ],
    }),
    DatabaseModule,
    AuditLogModule,
    AdminModule,
    AuthModule,
    RealtimeModule,
    HeroModule,
    PartnerOrganizationModule,
    DonationFundModule,
    PaymentMethodModule,
    DonationModule,
    BeneficiaryStoryModule,
    ActivityModule,
    AdvisorModule,
    NoticeModule,
    GalleryModule,
    CommitteeModule,
    VolunteerMemberModule,
    DonorModule,
    FinancialReportModule,
    FounderModule,
    QardApplicationModule,
    QardBeneficiaryModule,
    SiteContentModule,
    UploadModule,
    DashboardModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: CsrfGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestIdInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseTransformInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
