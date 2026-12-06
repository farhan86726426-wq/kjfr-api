import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'founder_profiles' })
export class FounderProfile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'singleton_key',
    type: 'varchar',
    length: 40,
    unique: true,
    default: 'founder',
  })
  singletonKey!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 200 })
  fullName!: string;

  @Column({
    name: 'role_title',
    type: 'varchar',
    length: 200,
    default: 'প্রতিষ্ঠাতা ও চেয়ারম্যান',
  })
  roleTitle!: string;

  @Column({ name: 'organization', type: 'varchar', length: 250, nullable: true })
  organization!: string | null;

  @Column({ name: 'image_url', type: 'varchar', length: 1024, nullable: true })
  imageUrl!: string | null;

  @Column({ name: 'short_bio', type: 'text', nullable: true })
  shortBio!: string | null;

  @Column({ name: 'full_bio', type: 'text', nullable: true })
  fullBio!: string | null;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  isPublished!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
