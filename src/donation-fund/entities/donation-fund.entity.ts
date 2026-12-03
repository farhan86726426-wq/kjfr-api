import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Donation } from '../../donation/entities/donation.entity';

@Entity({ name: 'donation_funds' })
@Index('idx_donation_funds_public_listing', [
  'isActive',
  'isPublished',
  'isDonationEnabled',
  'displayOrder',
])
@Index('idx_donation_funds_featured', [
  'isActive',
  'isPublished',
  'isFeatured',
  'displayOrder',
])
export class DonationFund {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_donation_funds_slug', { unique: true })
  @Column({ type: 'varchar', length: 160, unique: true })
  slug!: string;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ name: 'title_en', type: 'varchar', length: 200, nullable: true })
  titleEn!: string | null;

  @Column({ name: 'short_description', type: 'text', nullable: true })
  shortDescription!: string | null;

  @Column({ name: 'description_bn', type: 'text' })
  descriptionBn!: string;

  @Column({ name: 'image_url', type: 'varchar', length: 1024, nullable: true })
  imageUrl!: string | null;

  @Column({
    name: 'target_amount',
    type: 'numeric',
    precision: 14,
    scale: 2,
    nullable: true,
  })
  targetAmount!: string | null;

  @Column({ name: 'display_order', type: 'integer', default: 0 })
  displayOrder!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'is_published', type: 'boolean', default: false })
  isPublished!: boolean;

  @Column({ name: 'is_donation_enabled', type: 'boolean', default: true })
  isDonationEnabled!: boolean;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured!: boolean;

  @OneToMany(() => Donation, (donation) => donation.fund)
  donations!: Donation[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
