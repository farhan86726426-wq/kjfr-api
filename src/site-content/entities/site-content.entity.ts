import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'site_settings' })
export class SiteSettings {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'about_heading', type: 'varchar', length: 240, nullable: true })
  aboutHeading!: string | null;

  @Column({ name: 'about_intro', type: 'text', nullable: true })
  aboutIntro!: string | null;

  @Column({ name: 'about_background', type: 'text', nullable: true })
  aboutBackground!: string | null;

  @Column({ name: 'about_purpose', type: 'text', nullable: true })
  aboutPurpose!: string | null;

  @Column({ name: 'about_image_1_url', type: 'varchar', length: 1024, nullable: true })
  aboutImage1Url!: string | null;

  @Column({ name: 'about_image_2_url', type: 'varchar', length: 1024, nullable: true })
  aboutImage2Url!: string | null;

  @Column({ name: 'about_image_3_url', type: 'varchar', length: 1024, nullable: true })
  aboutImage3Url!: string | null;

  @Column({ name: 'mission_text', type: 'text', nullable: true })
  missionText!: string | null;

  @Column({ name: 'vision_text', type: 'text', nullable: true })
  visionText!: string | null;

  @Column({ name: 'commitments_text', type: 'text', nullable: true })
  commitmentsText!: string | null;

  @Column({ name: 'founder_name', type: 'varchar', length: 160, nullable: true })
  founderName!: string | null;

  @Column({ name: 'founder_role', type: 'varchar', length: 160, nullable: true })
  founderRole!: string | null;

  @Column({ name: 'founder_bio', type: 'text', nullable: true })
  founderBio!: string | null;

  @Column({ name: 'founder_image_url', type: 'varchar', length: 1024, nullable: true })
  founderImageUrl!: string | null;

  @Column({ name: 'privacy_policy', type: 'text', nullable: true })
  privacyPolicy!: string | null;

  @Column({ name: 'donation_policy', type: 'text', nullable: true })
  donationPolicy!: string | null;

  @Column({ name: 'qard_policy', type: 'text', nullable: true })
  qardPolicy!: string | null;

  @Column({ name: 'qard_loan_terms', type: 'text', nullable: true })
  qardLoanTerms!: string | null;

  @Column({ name: 'qard_special_conditions', type: 'text', nullable: true })
  qardSpecialConditions!: string | null;

  @Column({ name: 'qard_declaration', type: 'text', nullable: true })
  qardDeclaration!: string | null;

  @Column({ name: 'contact_address', type: 'varchar', length: 300, nullable: true })
  contactAddress!: string | null;

  @Column({ name: 'contact_phone', type: 'varchar', length: 60, nullable: true })
  contactPhone!: string | null;

  @Column({ name: 'contact_email', type: 'varchar', length: 160, nullable: true })
  contactEmail!: string | null;

  @Column({ name: 'office_hours', type: 'varchar', length: 160, nullable: true })
  officeHours!: string | null;

  @Column({ name: 'facebook_url', type: 'varchar', length: 512, nullable: true })
  facebookUrl!: string | null;

  @Column({ name: 'youtube_url', type: 'varchar', length: 512, nullable: true })
  youtubeUrl!: string | null;

  @Column({ name: 'footer_description', type: 'text', nullable: true })
  footerDescription!: string | null;

  @Column({ name: 'financial_card_1_primary_label', type: 'varchar', length: 180, default: 'কর্জে হাসানা তহবিল' })
  financialCard1PrimaryLabel!: string;

  @Column({ name: 'financial_card_1_footer', type: 'varchar', length: 180, default: 'স্থায়ী তহবিল' })
  financialCard1Footer!: string;

  @Column({ name: 'financial_card_2_row_1_label', type: 'varchar', length: 180, default: 'কর্জে হাসানা বিতরণ ঋণ' })
  financialCard2Row1Label!: string;

  @Column({ name: 'financial_card_2_row_2_label', type: 'varchar', length: 180, default: 'মোট সহায়তাপ্রাপ্ত পরিবার' })
  financialCard2Row2Label!: string;

  @Column({ name: 'financial_card_2_footer', type: 'varchar', length: 180, default: 'কর্জে হাসানা তহবিলে অবদান' })
  financialCard2Footer!: string;

  @Column({ name: 'financial_card_3_row_1_label', type: 'varchar', length: 180, default: 'কর্জে হাসানা মোট তহবিল' })
  financialCard3Row1Label!: string;

  @Column({ name: 'financial_card_3_row_2_label', type: 'varchar', length: 180, default: 'বিতরণকৃত ঋণ' })
  financialCard3Row2Label!: string;

  @Column({ name: 'financial_card_3_row_3_label', type: 'varchar', length: 180, default: 'বর্তমান অবশিষ্ট তহবিল' })
  financialCard3Row3Label!: string;

  @Column({ name: 'financial_card_3_footer', type: 'varchar', length: 180, default: 'সাধারণ মানবিক সহায়তা' })
  financialCard3Footer!: string;

  @Column({ name: 'financial_card_4_row_1_label', type: 'varchar', length: 180, default: 'মোট দুর্যোগ সহায়তা তহবিল' })
  financialCard4Row1Label!: string;

  @Column({ name: 'financial_card_4_row_2_label', type: 'varchar', length: 180, default: 'মোট বিতরণকৃত তহবিল' })
  financialCard4Row2Label!: string;

  @Column({ name: 'financial_card_4_row_3_label', type: 'varchar', length: 180, default: 'বর্তমান অবশিষ্ট তহবিল' })
  financialCard4Row3Label!: string;

  @Column({ name: 'financial_card_4_row_4_label', type: 'varchar', length: 180, default: 'মোট উপকারভোগী সদস্য' })
  financialCard4Row4Label!: string;

  @Column({ name: 'financial_card_4_footer', type: 'varchar', length: 180, default: 'দুর্যোগকালীন সহযোগিতা' })
  financialCard4Footer!: string;

  @Column({ name: 'financial_report_button_label', type: 'varchar', length: 180, default: 'পূর্ণ আর্থিক প্রতিবেদন' })
  financialReportButtonLabel!: string;

  @Column({ name: 'financial_card_1_amount', type: 'numeric', precision: 14, scale: 2, nullable: true })
  financialCard1Amount!: string | null;

  @Column({ name: 'financial_card_2_row_1_value', type: 'numeric', precision: 14, scale: 2, nullable: true })
  financialCard2Row1Value!: string | null;

  @Column({ name: 'financial_card_2_row_2_value', type: 'numeric', precision: 14, scale: 0, nullable: true })
  financialCard2Row2Value!: string | null;

  @Column({ name: 'financial_card_3_row_1_value', type: 'numeric', precision: 14, scale: 2, nullable: true })
  financialCard3Row1Value!: string | null;

  @Column({ name: 'financial_card_3_row_2_value', type: 'numeric', precision: 14, scale: 2, nullable: true })
  financialCard3Row2Value!: string | null;

  @Column({ name: 'financial_card_3_row_3_value', type: 'numeric', precision: 14, scale: 2, nullable: true })
  financialCard3Row3Value!: string | null;

  @Column({ name: 'financial_card_4_row_1_value', type: 'numeric', precision: 14, scale: 2, nullable: true })
  financialCard4Row1Value!: string | null;

  @Column({ name: 'financial_card_4_row_2_value', type: 'numeric', precision: 14, scale: 2, nullable: true })
  financialCard4Row2Value!: string | null;

  @Column({ name: 'financial_card_4_row_3_value', type: 'numeric', precision: 14, scale: 2, nullable: true })
  financialCard4Row3Value!: string | null;

  @Column({ name: 'financial_card_4_row_4_value', type: 'numeric', precision: 14, scale: 0, nullable: true })
  financialCard4Row4Value!: string | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}

@Entity({ name: 'site_content_items' })
export class SiteContentItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'item_type', type: 'varchar', length: 40 })
  itemType!: 'TIMELINE' | 'CORE_VALUE' | 'FAQ';

  @Column({ type: 'varchar', length: 240 })
  title!: string;

  @Column({ type: 'varchar', length: 160, nullable: true })
  subtitle!: string | null;

  @Column({ type: 'text' })
  content!: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  category!: string | null;

  @Column({ name: 'display_order', type: 'integer', default: 0 })
  displayOrder!: number;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  isPublished!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}

@Entity({ name: 'contact_messages' })
export class ContactMessage {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 160 })
  fullName!: string;

  @Column({ name: 'contact_info', type: 'varchar', length: 160 })
  contactInfo!: string;

  @Column({ type: 'varchar', length: 200 })
  subject!: string;

  @Column({ type: 'text' })
  message!: string;

  @Column({ type: 'varchar', length: 20, default: 'NEW' })
  status!: 'NEW' | 'READ' | 'REPLIED';

  @Column({ name: 'admin_notes', type: 'text', nullable: true })
  adminNotes!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
