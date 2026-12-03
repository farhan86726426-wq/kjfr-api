import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum ActivityStatus {
  ONGOING = 'ONGOING',
  COMPLETED = 'COMPLETED',
  UPCOMING = 'UPCOMING',
  ARCHIVED = 'ARCHIVED',
}

@Entity({ name: 'activities' })
@Index('idx_activities_public_status', ['isPublished', 'status', 'displayOrder'])
export class Activity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_activities_slug', { unique: true })
  @Column({ type: 'varchar', length: 160, unique: true })
  slug!: string;

  @Column({ type: 'varchar', length: 220 })
  title!: string;

  @Column({ name: 'short_description', type: 'text', nullable: true })
  shortDescription!: string | null;

  @Column({ type: 'text' })
  description!: string;

  @Column({
    name: 'cover_image_url',
    type: 'varchar',
    length: 1024,
    nullable: true,
  })
  coverImageUrl!: string | null;

  @Column({ name: 'additional_images', type: 'jsonb', default: () => "'[]'" })
  additionalImages!: string[];

  @Column({ type: 'varchar', length: 200, nullable: true })
  location!: string | null;

  @Column({ name: 'start_date', type: 'timestamptz', nullable: true })
  startDate!: Date | null;

  @Column({ name: 'end_date', type: 'timestamptz', nullable: true })
  endDate!: Date | null;

  @Column({
    type: 'enum',
    enum: ActivityStatus,
    default: ActivityStatus.ONGOING,
  })
  status!: ActivityStatus;

  @Column({ name: 'is_published', type: 'boolean', default: false })
  isPublished!: boolean;

  @Column({ name: 'display_order', type: 'integer', default: 0 })
  displayOrder!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
