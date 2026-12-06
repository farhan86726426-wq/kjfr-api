import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddActivityExtendedFields1772800000000
  implements MigrationInterface
{
  name = 'AddActivityExtendedFields1772800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "activities"
      ADD COLUMN IF NOT EXISTS "category" varchar(120),
      ADD COLUMN IF NOT EXISTS "beneficiary_count" integer,
      ADD COLUMN IF NOT EXISTS "fund_id" varchar(160),
      ADD COLUMN IF NOT EXISTS "beneficiaries_note" text,
      ADD COLUMN IF NOT EXISTS "monitoring_note" text;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "activities"
      DROP COLUMN IF EXISTS "monitoring_note",
      DROP COLUMN IF EXISTS "beneficiaries_note",
      DROP COLUMN IF EXISTS "fund_id",
      DROP COLUMN IF EXISTS "beneficiary_count",
      DROP COLUMN IF EXISTS "category";
    `);
  }
}
