import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'qard_applications' })
export class QardApplication {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'reference_code', type: 'varchar', length: 40, unique: true })
  referenceCode!: string;

  @Column({ name: 'applicant_name', type: 'varchar', length: 160 })
  applicantName!: string;

  @Column({ name: 'mobile_number', type: 'varchar', length: 30 })
  mobileNumber!: string;

  @Column({ name: 'purpose_category', type: 'varchar', length: 160 })
  purposeCategory!: string;

  @Column({ name: 'requested_amount', type: 'numeric', precision: 14, scale: 2 })
  requestedAmount!: string;

  @Column({ type: 'text' })
  address!: string;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  status!: 'PENDING' | 'APPROVED' | 'REJECTED';

  @Column({ name: 'admin_notes', type: 'text', nullable: true })
  adminNotes!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
