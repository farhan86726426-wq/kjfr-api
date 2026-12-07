import { MigrationInterface, QueryRunner } from 'typeorm';

export class LinkQardApprovalsToFinancialEntries1774300000000
  implements MigrationInterface
{
  name = 'LinkQardApprovalsToFinancialEntries1774300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "financial_entries"
      ADD COLUMN IF NOT EXISTS "source_qard_application_id" uuid;
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "uq_financial_entries_source_qard_application_id"
      ON "financial_entries" ("source_qard_application_id")
      WHERE "source_qard_application_id" IS NOT NULL;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "financial_entries"
        ADD CONSTRAINT "fk_financial_entries_source_qard_application"
        FOREIGN KEY ("source_qard_application_id")
        REFERENCES "qard_applications"("id") ON DELETE SET NULL;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);
    await queryRunner.query(`
      INSERT INTO "financial_entries" (
        "date", "type", "category", "title", "amount", "fund_name",
        "homepage_card", "beneficiary_count", "source_qard_application_id",
        "reference", "is_published", "created_at", "updated_at"
      )
      SELECT
        COALESCE(a."disbursement_date", a."approval_date", a."application_date")::text,
        'expense', 'কর্জে হাসানা ঋণ বিতরণ', 'অনুমোদিত কর্জে হাসানা ঋণ বিতরণ',
        a."approved_loan_amount", 'কর্জে হাসানা তহবিল', 'qard-loan', 1,
        a."id", a."application_number", true, now(), now()
      FROM "qard_applications" a
      WHERE (a."status" = 'APPROVED' OR a."application_status" IN ('approved', 'disbursed', 'completed'))
        AND a."approved_loan_amount" > 0
      ON CONFLICT ("source_qard_application_id")
      WHERE "source_qard_application_id" IS NOT NULL
      DO NOTHING;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "financial_entries"
      DROP CONSTRAINT IF EXISTS "fk_financial_entries_source_qard_application";
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS "uq_financial_entries_source_qard_application_id";
    `);
    await queryRunner.query(`
      ALTER TABLE "financial_entries"
      DROP COLUMN IF EXISTS "source_qard_application_id";
    `);
  }
}
