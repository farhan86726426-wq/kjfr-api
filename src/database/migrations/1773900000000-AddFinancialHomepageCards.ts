import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFinancialHomepageCards1773900000000 implements MigrationInterface {
  name = 'AddFinancialHomepageCards1773900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "financial_entries"
      ADD COLUMN IF NOT EXISTS "homepage_card" varchar(24) NOT NULL DEFAULT 'none',
      ADD COLUMN IF NOT EXISTS "beneficiary_count" integer NOT NULL DEFAULT 0;
    `);

    await queryRunner.query(`
      UPDATE "financial_entries"
      SET "homepage_card" = CASE
        WHEN concat_ws(' ', "fund_name", "category", "title") ~* '(দুর্যোগ|ত্রাণ|শীতবস্ত্র|বন্যা|disaster|relief)'
          THEN 'disaster-relief'
        WHEN concat_ws(' ', "fund_name", "category", "title") ~* '(কর্জে|qard)'
          AND "type" = 'expense'
          AND concat_ws(' ', "fund_name", "category", "title") ~* '(ঋণ|বিতরণ|loan|disburs)'
          THEN 'qard-loan'
        WHEN concat_ws(' ', "fund_name", "category", "title") ~* '(কর্জে|qard)'
          THEN 'qard-fund'
        WHEN concat_ws(' ', "fund_name", "category", "title") ~* '(মানবিক|সহায়তা|সহায়তা|অসহায়|অসহায়|দরিদ্র|শিক্ষা|বৃত্তি|humanitarian)'
          THEN 'humanitarian'
        ELSE 'none'
      END;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "financial_entries"
      DROP COLUMN IF EXISTS "beneficiary_count",
      DROP COLUMN IF EXISTS "homepage_card";
    `);
  }
}
