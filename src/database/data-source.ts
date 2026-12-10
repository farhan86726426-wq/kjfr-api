import * as dotenv from 'dotenv';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { Activity } from '../activity/entities/activity.entity';
import { AdminUser } from '../admin/entities/admin-user.entity';
import { Advisor } from '../advisor/entities/advisor.entity';
import { AuditLog } from '../audit-log/entities/audit-log.entity';
import { RefreshSession } from '../auth/entities/refresh-session.entity';
import { BeneficiaryStory } from '../beneficiary-story/entities/beneficiary-story.entity';
import { CommitteeMember } from '../committee/entities/committee-member.entity';
import { VolunteerMember } from '../volunteer-member/entities/volunteer-member.entity';
import { DonationFund } from '../donation-fund/entities/donation-fund.entity';
import { Donation } from '../donation/entities/donation.entity';
import { Donor } from '../donor/entities/donor.entity';
import { FinancialEntry } from '../financial-report/entities/financial-entry.entity';
import { FounderProfile } from '../founder/entities/founder-profile.entity';
import { GalleryItem } from '../gallery/entities/gallery-item.entity';
import { HeroContent } from '../hero/entities/hero-content.entity';
import { Notice } from '../notice/entities/notice.entity';
import { PaymentMethod } from '../payment-method/entities/payment-method.entity';
import { PartnerOrganization } from '../partner-organization/entities/partner-organization.entity';
import { QardApplication } from '../qard-application/entities/qard-application.entity';
import { QardBeneficiary } from '../qard-beneficiary/entities/qard-beneficiary.entity';
import {
  ContactMessage,
  SiteContentItem,
  SiteSettings,
} from '../site-content/entities/site-content.entity';

dotenv.config();

const connectionUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
const useSsl = process.env.DB_SSL !== 'false';
const rejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false';

export default new DataSource({
  type: 'postgres',
  url: connectionUrl,
  entities: [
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
    Notice,
    GalleryItem,
    CommitteeMember,
    VolunteerMember,
    Donor,
    FinancialEntry,
    QardApplication,
    QardBeneficiary,
    PartnerOrganization,
    SiteSettings,
    SiteContentItem,
    ContactMessage,
    FounderProfile,
  ],
  migrations: [join(__dirname, 'migrations/*{.ts,.js}')],
  synchronize: false,
  ssl: useSsl ? { rejectUnauthorized } : false,
});
