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

  @Column({ name: 'application_number', type: 'varchar', length: 40, unique: true })
  applicationNumber!: string;

  @Column({ name: 'application_date', type: 'date' })
  applicationDate!: string;

  @Column({ name: 'applicant_name', type: 'varchar', length: 160 })
  applicantName!: string;

  @Column({ name: 'applicant_father_name', type: 'varchar', length: 160, nullable: true })
  applicantFatherName!: string | null;

  @Column({ name: 'applicant_phone', type: 'varchar', length: 30 })
  applicantPhone!: string;

  @Column({ name: 'applicant_nid', type: 'varchar', length: 30 })
  applicantNid!: string;

  @Column({ type: 'varchar', length: 160, nullable: true })
  occupation!: string | null;

  @Column({ name: 'monthly_income', type: 'numeric', precision: 14, scale: 2, nullable: true })
  monthlyIncome!: string | null;

  @Column({ name: 'family_members', type: 'integer', nullable: true })
  familyMembers!: number | null;

  @Column({ name: 'present_address', type: 'text' })
  presentAddress!: string;

  @Column({ name: 'applicant_photo', type: 'varchar', length: 1024, nullable: true })
  applicantPhoto!: string | null;

  @Column({ name: 'requested_loan_amount', type: 'numeric', precision: 14, scale: 2 })
  requestedLoanAmount!: string;

  @Column({ name: 'approved_loan_amount', type: 'numeric', precision: 14, scale: 2, nullable: true })
  approvedLoanAmount!: string | null;

  @Column({ name: 'monthly_installment', type: 'numeric', precision: 14, scale: 2, nullable: true })
  monthlyInstallment!: string | null;

  @Column({ name: 'loan_purpose', type: 'varchar', length: 160 })
  loanPurpose!: string;

  @Column({ name: 'repayment_period', type: 'integer', nullable: true })
  repaymentPeriod!: number | null;

  @Column({ name: 'repayment_duration', type: 'varchar', length: 40, nullable: true })
  repaymentDuration!: string | null;

  @Column({ name: 'business_description', type: 'text', nullable: true })
  businessDescription!: string | null;

  @Column({ name: 'disbursement_date', type: 'date', nullable: true })
  disbursementDate!: string | null;

  @Column({ name: 'nominee_name', type: 'varchar', length: 160 })
  nomineeName!: string;

  @Column({ name: 'guarantor_name', type: 'varchar', length: 160, nullable: true })
  guarantorName!: string | null;

  @Column({ name: 'guarantor_father_name', type: 'varchar', length: 160, nullable: true })
  guarantorFatherName!: string | null;

  @Column({ name: 'guarantor_phone', type: 'varchar', length: 30, nullable: true })
  guarantorPhone!: string | null;

  @Column({ name: 'guarantor_nid', type: 'varchar', length: 30, nullable: true })
  guarantorNid!: string | null;

  @Column({ name: 'guarantor_occupation', type: 'varchar', length: 160, nullable: true })
  guarantorOccupation!: string | null;

  @Column({ name: 'guarantor_relation', type: 'varchar', length: 40, nullable: true })
  guarantorRelation!: string | null;

  @Column({ name: 'guarantor_address', type: 'text', nullable: true })
  guarantorAddress!: string | null;

  @Column({ name: 'guarantor_photo', type: 'varchar', length: 1024, nullable: true })
  guarantorPhoto!: string | null;

  @Column({ name: 'nominee_phone', type: 'varchar', length: 30 })
  nomineePhone!: string;

  @Column({ name: 'nominee_nid', type: 'varchar', length: 30 })
  nomineeNid!: string;

  @Column({ name: 'nominee_occupation', type: 'varchar', length: 160, nullable: true })
  nomineeOccupation!: string | null;

  @Column({ name: 'nominee_relation', type: 'varchar', length: 40 })
  nomineeRelation!: string;

  @Column({ name: 'nominee_date_of_birth', type: 'date', nullable: true })
  nomineeDateOfBirth!: string | null;

  @Column({ name: 'nominee_address', type: 'text' })
  nomineeAddress!: string;

  @Column({ name: 'nominee_photo', type: 'varchar', length: 1024, nullable: true })
  nomineePhoto!: string | null;

  @Column({ name: 'loan_terms', type: 'text', nullable: true })
  loanTerms!: string | null;

  @Column({ name: 'special_conditions', type: 'text', nullable: true })
  specialConditions!: string | null;

  @Column({ name: 'applicant_consent', type: 'boolean', default: false })
  applicantConsent!: boolean;

  @Column({ name: 'nominee_consent', type: 'boolean', default: false })
  nomineeConsent!: boolean;

  @Column({ name: 'guarantor_repayment_consent', type: 'boolean', default: false })
  guarantorRepaymentConsent!: boolean;

  @Column({ name: 'guarantor_information_consent', type: 'boolean', default: false })
  guarantorInformationConsent!: boolean;

  @Column({ name: 'guarantor_cooperation_consent', type: 'boolean', default: false })
  guarantorCooperationConsent!: boolean;

  @Column({ type: 'text', nullable: true })
  declaration!: string | null;

  @Column({ name: 'verified_by', type: 'varchar', length: 160, nullable: true })
  verifiedBy!: string | null;

  @Column({ name: 'verification_date', type: 'date', nullable: true })
  verificationDate!: string | null;

  @Column({ name: 'approved_by', type: 'varchar', length: 160, nullable: true })
  approvedBy!: string | null;

  @Column({ name: 'approval_date', type: 'date', nullable: true })
  approvalDate!: string | null;

  @Column({ name: 'approval_remarks', type: 'text', nullable: true })
  approvalRemarks!: string | null;

  @Column({ name: 'application_status', type: 'varchar', length: 20, default: 'pending' })
  applicationStatus!: 'pending' | 'under_review' | 'approved' | 'rejected' | 'disbursed' | 'completed';

  @Column({ name: 'applicant_signature', type: 'varchar', length: 1024, nullable: true })
  applicantSignature!: string | null;

  @Column({ name: 'nominee_signature', type: 'varchar', length: 1024, nullable: true })
  nomineeSignature!: string | null;

  @Column({ name: 'guarantor_signature', type: 'varchar', length: 1024, nullable: true })
  guarantorSignature!: string | null;

  @Column({ name: 'verifier_signature', type: 'varchar', length: 1024, nullable: true })
  verifierSignature!: string | null;

  @Column({ name: 'officer_signature', type: 'varchar', length: 1024, nullable: true })
  officerSignature!: string | null;

  @Column({ name: 'approver_signature', type: 'varchar', length: 1024, nullable: true })
  approverSignature!: string | null;

  @Column({ name: 'final_approval_signature', type: 'varchar', length: 1024, nullable: true })
  finalApprovalSignature!: string | null;

  @Column({ name: 'signature_date', type: 'date', nullable: true })
  signatureDate!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  status!: 'PENDING' | 'APPROVED' | 'REJECTED';

  @Column({ name: 'admin_notes', type: 'text', nullable: true })
  adminNotes!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
