import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export const FINANCIAL_HOMEPAGE_CARD_KEYS = [
  'qard-fund',
  'qard-loan',
  'humanitarian',
  'disaster-relief',
  'none',
] as const;

export const FINANCIAL_TRANSACTION_CARD_KEYS = [
  'qard-fund',
  'qard-loan',
  'disaster-relief',
] as const;

export type FinancialTransactionCardKey =
  (typeof FINANCIAL_TRANSACTION_CARD_KEYS)[number];

export type FinancialHomepageCardKey = (typeof FINANCIAL_HOMEPAGE_CARD_KEYS)[number];

@Entity({ name: 'financial_entries' })
@Index('uq_financial_entries_source_qard_application_id', ['sourceQardApplicationId'], {
  unique: true,
  where: '"source_qard_application_id" IS NOT NULL',
})
export class FinancialEntry {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 40 })
  date!: string;

  @Column({ type: 'varchar', length: 20 })
  type!: 'income' | 'expense';

  @Column({ type: 'varchar', length: 140 })
  category!: string;

  @Column({ type: 'varchar', length: 240 })
  title!: string;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  amount!: string;

  @Column({ name: 'fund_name', type: 'varchar', length: 180 })
  fundName!: string;

  @Column({ name: 'homepage_card', type: 'varchar', length: 24, default: 'none' })
  homepageCard!: FinancialHomepageCardKey;

  @Column({ name: 'beneficiary_count', type: 'integer', default: 0 })
  beneficiaryCount!: number;

  @Column({ name: 'source_qard_application_id', type: 'uuid', nullable: true })
  sourceQardApplicationId!: string | null;

  @Column({ type: 'varchar', length: 120 })
  reference!: string;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  isPublished!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
