import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'advisors' })
@Index('idx_advisors_public', ['isActive', 'isPublished', 'displayOrder'])
@Index('idx_advisors_featured', [
  'isActive',
  'isPublished',
  'isFeatured',
  'displayOrder',
])
export class Advisor {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_advisors_slug', { unique: true })
  @Column({ type: 'varchar', length: 160, unique: true })
  slug!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 180 })
  fullName!: string;

  @Column({ type: 'varchar', length: 180 })
  designation!: string;

  @Column({
    name: 'profile_image_url',
    type: 'varchar',
    length: 1024,
    nullable: true,
  })
  profileImageUrl!: string | null;

  @Column({ name: 'short_biography', type: 'text' })
  shortBiography!: string;

  @Column({ name: 'detailed_biography', type: 'text', nullable: true })
  detailedBiography!: string | null;

  @Column({
    name: 'contact_email',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  contactEmail!: string | null;

  @Column({
    name: 'contact_phone',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  contactPhone!: string | null;

  @Column({ name: 'display_order', type: 'integer', default: 0 })
  displayOrder!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured!: boolean;

  @Column({ name: 'is_published', type: 'boolean', default: false })
  isPublished!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
