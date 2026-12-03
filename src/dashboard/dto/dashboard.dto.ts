import { ApiProperty } from '@nestjs/swagger';

export class DashboardSummaryResponseDto {
  @ApiProperty()
  totalDonationsSubmitted!: number;

  @ApiProperty()
  totalApprovedDonations!: number;

  @ApiProperty()
  totalPendingDonations!: number;

  @ApiProperty()
  totalRejectedDonations!: number;

  @ApiProperty({ example: '0.00' })
  totalVerifiedDonationAmount!: string;

  @ApiProperty()
  totalDonationFunds!: number;

  @ApiProperty()
  totalActivities!: number;

  @ApiProperty()
  totalAdvisors!: number;

  @ApiProperty()
  totalBeneficiaryStories!: number;
}
