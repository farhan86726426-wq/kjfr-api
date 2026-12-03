import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'hero_contents' })
export class HeroContent {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'singleton_key',
    type: 'varchar',
    length: 40,
    unique: true,
    default: 'homepage',
  })
  singletonKey!: string;

  @Column({ name: 'heading_bn', type: 'text' })
  headingBn!: string;

  @Column({ name: 'heading_en', type: 'text', nullable: true })
  headingEn!: string | null;

  @Column({ type: 'text', nullable: true })
  subtitle!: string | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'image_url', type: 'varchar', length: 1024, nullable: true })
  imageUrl!: string | null;

  @Column({
    name: 'primary_button_text',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  primaryButtonText!: string | null;

  @Column({
    name: 'primary_button_url',
    type: 'varchar',
    length: 512,
    nullable: true,
  })
  primaryButtonUrl!: string | null;

  @Column({
    name: 'secondary_button_text',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  secondaryButtonText!: string | null;

  @Column({
    name: 'secondary_button_url',
    type: 'varchar',
    length: 512,
    nullable: true,
  })
  secondaryButtonUrl!: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'is_published', type: 'boolean', default: false })
  isPublished!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
