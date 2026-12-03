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

export enum PaymentMethodType {
  BKASH = 'BKASH',
  NAGAD = 'NAGAD',
  ROCKET = 'ROCKET',
  BANK_TRANSFER = 'BANK_TRANSFER',
}

@Entity({ name: 'payment_methods' })
@Index('idx_payment_methods_active_order', ['isActive', 'displayOrder'])
export class PaymentMethod {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'enum', enum: PaymentMethodType })
  type!: PaymentMethodType;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ name: 'account_number', type: 'varchar', length: 120 })
  accountNumber!: string;

  @Column({ name: 'account_holder_name', type: 'varchar', length: 180 })
  accountHolderName!: string;

  @Column({ name: 'bank_name', type: 'varchar', length: 180, nullable: true })
  bankName!: string | null;

  @Column({ name: 'branch_name', type: 'varchar', length: 180, nullable: true })
  branchName!: string | null;

  @Column({
    name: 'routing_number',
    type: 'varchar',
    length: 60,
    nullable: true,
  })
  routingNumber!: string | null;

  @Column({ type: 'text', nullable: true })
  instructions!: string | null;

  @Column({ name: 'additional_notes', type: 'text', nullable: true })
  additionalNotes!: string | null;

  @Column({ name: 'logo_url', type: 'varchar', length: 1024, nullable: true })
  logoUrl!: string | null;

  @Column({ name: 'display_order', type: 'integer', default: 0 })
  displayOrder!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @OneToMany(() => Donation, (donation) => donation.paymentMethod)
  donations!: Donation[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
