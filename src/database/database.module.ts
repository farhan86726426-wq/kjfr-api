import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Activity } from '../activity/entities/activity.entity';
import { AdminUser } from '../admin/entities/admin-user.entity';
import { Advisor } from '../advisor/entities/advisor.entity';
import { AuditLog } from '../audit-log/entities/audit-log.entity';
import { RefreshSession } from '../auth/entities/refresh-session.entity';
import { BeneficiaryStory } from '../beneficiary-story/entities/beneficiary-story.entity';
import { DonationFund } from '../donation-fund/entities/donation-fund.entity';
import { Donation } from '../donation/entities/donation.entity';
import { HeroContent } from '../hero/entities/hero-content.entity';
import { PaymentMethod } from '../payment-method/entities/payment-method.entity';

export const ALL_ENTITIES = [
  AdminUser,
  RefreshSession,
  HeroContent,
  DonationFund,
  PaymentMethod,
  Donation,
  BeneficiaryStory,
  Activity,
  Advisor,
  AuditLog,
];

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const useSsl = configService.get<boolean>('database.ssl', true);
        const rejectUnauthorized = configService.get<boolean>(
          'database.sslRejectUnauthorized',
          true,
        );
        const poolMax = configService.get<number>('database.poolMax', 10);

        return {
          type: 'postgres',
          url: configService.getOrThrow<string>('database.url'),
          entities: ALL_ENTITIES,
          synchronize: false,
          migrationsRun: false,
          ssl: useSsl ? { rejectUnauthorized } : false,
          extra: {
            max: poolMax,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 10000,
          },
          logging:
            configService.get<string>('nodeEnv') === 'development'
              ? ['error', 'warn']
              : ['error'],
        };
      },
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule { }
