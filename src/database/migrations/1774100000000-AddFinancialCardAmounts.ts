import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFinancialCardAmounts1774100000000 implements MigrationInterface {
  name = 'AddFinancialCardAmounts1774100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "site_settings"
      ADD COLUMN IF NOT EXISTS "financial_card_1_amount" numeric(14, 2),
      ADD COLUMN IF NOT EXISTS "financial_card_2_row_1_value" numeric(14, 2),
      ADD COLUMN IF NOT EXISTS "financial_card_2_row_2_value" numeric(14, 0),
      ADD COLUMN IF NOT EXISTS "financial_card_3_row_1_value" numeric(14, 2),
      ADD COLUMN IF NOT EXISTS "financial_card_3_row_2_value" numeric(14, 2),
      ADD COLUMN IF NOT EXISTS "financial_card_3_row_3_value" numeric(14, 2),
      ADD COLUMN IF NOT EXISTS "financial_card_4_row_1_value" numeric(14, 2),
      ADD COLUMN IF NOT EXISTS "financial_card_4_row_2_value" numeric(14, 2),
      ADD COLUMN IF NOT EXISTS "financial_card_4_row_3_value" numeric(14, 2),
      ADD COLUMN IF NOT EXISTS "financial_card_4_row_4_value" numeric(14, 0);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "site_settings"
      DROP COLUMN IF EXISTS "financial_card_4_row_4_value",
      DROP COLUMN IF EXISTS "financial_card_4_row_3_value",
      DROP COLUMN IF EXISTS "financial_card_4_row_2_value",
      DROP COLUMN IF EXISTS "financial_card_4_row_1_value",
      DROP COLUMN IF EXISTS "financial_card_3_row_3_value",
      DROP COLUMN IF EXISTS "financial_card_3_row_2_value",
      DROP COLUMN IF EXISTS "financial_card_3_row_1_value",
      DROP COLUMN IF EXISTS "financial_card_2_row_2_value",
      DROP COLUMN IF EXISTS "financial_card_2_row_1_value",
      DROP COLUMN IF EXISTS "financial_card_1_amount";
    `);
  }
}
