import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFinancialCardCopy1774000000000 implements MigrationInterface {
  name = 'AddFinancialCardCopy1774000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "site_settings"
      ADD COLUMN IF NOT EXISTS "financial_card_1_primary_label" varchar(180) NOT NULL DEFAULT 'কর্জে হাসানা তহবিল',
      ADD COLUMN IF NOT EXISTS "financial_card_1_footer" varchar(180) NOT NULL DEFAULT 'স্থায়ী তহবিল',
      ADD COLUMN IF NOT EXISTS "financial_card_2_row_1_label" varchar(180) NOT NULL DEFAULT 'কর্জে হাসানা বিতরণ ঋণ',
      ADD COLUMN IF NOT EXISTS "financial_card_2_row_2_label" varchar(180) NOT NULL DEFAULT 'মোট সহায়তাপ্রাপ্ত পরিবার',
      ADD COLUMN IF NOT EXISTS "financial_card_2_footer" varchar(180) NOT NULL DEFAULT 'কর্জে হাসানা তহবিলে অবদান',
      ADD COLUMN IF NOT EXISTS "financial_card_3_row_1_label" varchar(180) NOT NULL DEFAULT 'কর্জে হাসানা মোট তহবিল',
      ADD COLUMN IF NOT EXISTS "financial_card_3_row_2_label" varchar(180) NOT NULL DEFAULT 'বিতরণকৃত ঋণ',
      ADD COLUMN IF NOT EXISTS "financial_card_3_row_3_label" varchar(180) NOT NULL DEFAULT 'বর্তমান অবশিষ্ট তহবিল',
      ADD COLUMN IF NOT EXISTS "financial_card_3_footer" varchar(180) NOT NULL DEFAULT 'সাধারণ মানবিক সহায়তা',
      ADD COLUMN IF NOT EXISTS "financial_card_4_row_1_label" varchar(180) NOT NULL DEFAULT 'মোট দুর্যোগ সহায়তা তহবিল',
      ADD COLUMN IF NOT EXISTS "financial_card_4_row_2_label" varchar(180) NOT NULL DEFAULT 'মোট বিতরণকৃত তহবিল',
      ADD COLUMN IF NOT EXISTS "financial_card_4_row_3_label" varchar(180) NOT NULL DEFAULT 'বর্তমান অবশিষ্ট তহবিল',
      ADD COLUMN IF NOT EXISTS "financial_card_4_row_4_label" varchar(180) NOT NULL DEFAULT 'মোট উপকারভোগী সদস্য',
      ADD COLUMN IF NOT EXISTS "financial_card_4_footer" varchar(180) NOT NULL DEFAULT 'দুর্যোগকালীন সহযোগিতা',
      ADD COLUMN IF NOT EXISTS "financial_report_button_label" varchar(180) NOT NULL DEFAULT 'পূর্ণ আর্থিক প্রতিবেদন';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "site_settings"
      DROP COLUMN IF EXISTS "financial_report_button_label",
      DROP COLUMN IF EXISTS "financial_card_4_footer",
      DROP COLUMN IF EXISTS "financial_card_4_row_4_label",
      DROP COLUMN IF EXISTS "financial_card_4_row_3_label",
      DROP COLUMN IF EXISTS "financial_card_4_row_2_label",
      DROP COLUMN IF EXISTS "financial_card_4_row_1_label",
      DROP COLUMN IF EXISTS "financial_card_3_footer",
      DROP COLUMN IF EXISTS "financial_card_3_row_3_label",
      DROP COLUMN IF EXISTS "financial_card_3_row_2_label",
      DROP COLUMN IF EXISTS "financial_card_3_row_1_label",
      DROP COLUMN IF EXISTS "financial_card_2_footer",
      DROP COLUMN IF EXISTS "financial_card_2_row_2_label",
      DROP COLUMN IF EXISTS "financial_card_2_row_1_label",
      DROP COLUMN IF EXISTS "financial_card_1_footer",
      DROP COLUMN IF EXISTS "financial_card_1_primary_label";
    `);
  }
}
