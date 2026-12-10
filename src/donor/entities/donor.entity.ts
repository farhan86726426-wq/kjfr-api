import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'donors' })
export class Donor {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 180 })
  name!: string;

  @Column({ type: 'varchar', length: 120, default: 'নিয়মিত দাতা' })
  tier!: string;

  @Column({ name: 'contribution_type', type: 'varchar', length: 160 })
  contributionType!: string;

  @Column({
    name: 'contribution_amount',
    type: 'numeric',
    precision: 14,
    scale: 2,
    nullable: true,
  })
  contributionAmount!: string | null;

  @Column({ name: 'payment_method', type: 'varchar', length: 80, nullable: true })
  paymentMethod!: string | null;

  @Column({ name: 'transaction_id', type: 'varchar', length: 120, nullable: true })
  transactionId!: string | null;

  @Column({ name: 'contribution_date', type: 'date', nullable: true })
  contributionDate!: string | null;

  @Column({ name: 'image_url', type: 'varchar', length: 1024, nullable: true })
  imageUrl!: string | null;

  @Column({ type: 'varchar', length: 160, default: 'রৌমারী, কুড়িগ্রাম' })
  location!: string;

  @Column({ name: 'since_year', type: 'varchar', length: 20, default: '২০২৪' })
  sinceYear!: string;

  @Column({ name: 'display_order', type: 'integer', default: 0 })
  displayOrder!: number;

  @Column({ name: 'homepage_featured_order', type: 'smallint', nullable: true })
  homepageFeaturedOrder!: number | null;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  isPublished!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
