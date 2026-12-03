import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AdminUser } from '../../admin/entities/admin-user.entity';
import { DonationFund } from '../../donation-fund/entities/donation-fund.entity';
import { PaymentMethod } from '../../payment-method/entities/payment-method.entity';

export enum DonationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Entity({ name: 'donations' })
@Index('idx_donations_status_created', ['status', 'createdAt'])
@Index('idx_donations_fund_status', ['fundId', 'status'])
@Index('idx_donations_tx_payment_method', ['paymentMethodId', 'transactionId'])
export class Donation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'fund_id', type: 'uuid' })
  fundId!: string;

  @ManyToOne(() => DonationFund, (fund) => fund.donations, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'fund_id' })
  fund!: DonationFund;

  @Column({ name: 'payment_method_id', type: 'uuid' })
  paymentMethodId!: string;

  @ManyToOne(() => PaymentMethod, (pm) => pm.donations, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'payment_method_id' })
  paymentMethod!: PaymentMethod;

  @Column({ name: 'donor_name', type: 'varchar', length: 150, nullable: true })
  donorName!: string | null;

  @Column({ name: 'donor_mobile', type: 'varchar', length: 30 })
  donorMobile!: string;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  amount!: string;

  @Column({ name: 'sender_account_number', type: 'varchar', length: 100 })
  senderAccountNumber!: string;

  @Index('idx_donations_transaction_id')
  @Column({ name: 'transaction_id', type: 'varchar', length: 120 })
  transactionId!: string;

  @Column({
    name: 'payment_screenshot_url',
    type: 'varchar',
    length: 1024,
    nullable: true,
  })
  paymentScreenshotUrl!: string | null;

  @Column({ name: 'donor_notes', type: 'text', nullable: true })
  donorNotes!: string | null;

  @Column({
    type: 'enum',
    enum: DonationStatus,
    default: DonationStatus.PENDING,
  })
  status!: DonationStatus;

  @Column({ name: 'admin_notes', type: 'text', nullable: true })
  adminNotes!: string | null;

  @Column({ name: 'reviewed_by_id', type: 'uuid', nullable: true })
  reviewedById!: string | null;

  @ManyToOne(() => AdminUser, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'reviewed_by_id' })
  reviewedBy!: AdminUser | null;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  reviewedAt!: Date | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 100, nullable: true })
  ipAddress!: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 500, nullable: true })
  userAgent!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
