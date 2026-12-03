import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Activity } from '../activity/entities/activity.entity';
import { Advisor } from '../advisor/entities/advisor.entity';
import { BeneficiaryStory } from '../beneficiary-story/entities/beneficiary-story.entity';
import { formatMoney } from '../common/utils/decimal.util';
import { DonationFund } from '../donation-fund/entities/donation-fund.entity';
import { Donation, DonationStatus } from '../donation/entities/donation.entity';
import { DashboardSummaryResponseDto } from './dto/dashboard.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Donation)
    private readonly donationRepo: Repository<Donation>,
    @InjectRepository(DonationFund)
    private readonly fundRepo: Repository<DonationFund>,
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
    @InjectRepository(Advisor)
    private readonly advisorRepo: Repository<Advisor>,
    @InjectRepository(BeneficiaryStory)
    private readonly storyRepo: Repository<BeneficiaryStory>,
  ) {}

  async getSummary(): Promise<DashboardSummaryResponseDto> {
    const [
      totalDonationsSubmitted,
      totalApprovedDonations,
      totalPendingDonations,
      totalRejectedDonations,
      verifiedRow,
      totalDonationFunds,
      totalActivities,
      totalAdvisors,
      totalBeneficiaryStories,
    ] = await Promise.all([
      this.donationRepo.count(),
      this.donationRepo.count({ where: { status: DonationStatus.APPROVED } }),
      this.donationRepo.count({ where: { status: DonationStatus.PENDING } }),
      this.donationRepo.count({ where: { status: DonationStatus.REJECTED } }),
      this.donationRepo
        .createQueryBuilder('d')
        .select('COALESCE(SUM(d.amount), 0)', 'total')
        .where('d.status = :status', { status: DonationStatus.APPROVED })
        .getRawOne<{ total: string }>(),
      this.fundRepo.count(),
      this.activityRepo.count(),
      this.advisorRepo.count(),
      this.storyRepo.count(),
    ]);

    return {
      totalDonationsSubmitted,
      totalApprovedDonations,
      totalPendingDonations,
      totalRejectedDonations,
      totalVerifiedDonationAmount: formatMoney(verifiedRow?.total || '0'),
      totalDonationFunds,
      totalActivities,
      totalAdvisors,
      totalBeneficiaryStories,
    };
  }
}
