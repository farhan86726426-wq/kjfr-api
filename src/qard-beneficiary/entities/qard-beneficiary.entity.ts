import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'qard_beneficiaries' })
export class QardBeneficiary {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'full_name', type: 'varchar', length: 180 }) fullName!: string;
  @Column({ name: 'image_url', type: 'varchar', length: 1024, nullable: true }) imageUrl!: string | null;
  @Column({ name: 'assistance_amount', type: 'numeric', precision: 14, scale: 2 }) assistanceAmount!: string;
  @Column({ name: 'assistance_type', type: 'varchar', length: 180 }) assistanceType!: string;
  @Column({ type: 'varchar', length: 180, nullable: true }) location!: string | null;
  @Column({ type: 'text', nullable: true }) description!: string | null;
  @Column({ name: 'support_date', type: 'date', nullable: true }) supportDate!: string | null;
  @Column({ name: 'display_order', type: 'integer', default: 0 }) displayOrder!: number;
  @Column({ name: 'is_published', type: 'boolean', default: true }) isPublished!: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}
