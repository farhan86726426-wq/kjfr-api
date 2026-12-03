import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'beneficiary_stories' })
@Index('idx_beneficiary_stories_public', [
  'isActive',
  'isPublished',
  'displayOrder',
])
@Index('idx_beneficiary_stories_featured', [
  'isActive',
  'isPublished',
  'isFeatured',
  'displayOrder',
])
export class BeneficiaryStory {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_beneficiary_stories_slug', { unique: true })
  @Column({ type: 'varchar', length: 160, unique: true })
  slug!: string;

  @Column({ type: 'varchar', length: 220 })
  title!: string;

  @Column({
    name: 'beneficiary_name',
    type: 'varchar',
    length: 160,
    nullable: true,
  })
  beneficiaryName!: string | null;

  @Column({ name: 'has_consent', type: 'boolean', default: false })
  hasConsent!: boolean;

  @Column({ name: 'short_description', type: 'text' })
  shortDescription!: string;

  @Column({ name: 'full_description', type: 'text' })
  fullDescription!: string;

  @Column({
    name: 'cover_image_url',
    type: 'varchar',
    length: 1024,
    nullable: true,
  })
  coverImageUrl!: string | null;

  @Column({ name: 'additional_images', type: 'jsonb', default: () => "'[]'" })
  additionalImages!: string[];

  @Column({ name: 'assistance_info', type: 'text', nullable: true })
  assistanceInfo!: string | null;

  @Column({
    name: 'assistance_amount',
    type: 'numeric',
    precision: 14,
    scale: 2,
    nullable: true,
  })
  assistanceAmount!: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'is_published', type: 'boolean', default: false })
  isPublished!: boolean;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured!: boolean;

  @Column({ name: 'display_order', type: 'integer', default: 0 })
  displayOrder!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
