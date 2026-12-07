import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixExpandedQardLegacyColumns1773800000000
  implements MigrationInterface
{
  name = 'FixExpandedQardLegacyColumns1773800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "qard_applications"
        ALTER COLUMN "mobile_number" DROP NOT NULL,
        ALTER COLUMN "purpose_category" DROP NOT NULL,
        ALTER COLUMN "address" DROP NOT NULL,
        ALTER COLUMN "requested_amount" DROP NOT NULL
    `);

    await queryRunner.query(`
      UPDATE "qard_applications"
      SET
        "mobile_number" = COALESCE("mobile_number", "applicant_phone"),
        "purpose_category" = COALESCE("purpose_category", "loan_purpose"),
        "address" = COALESCE("address", "present_address"),
        "requested_amount" = COALESCE("requested_amount", "requested_loan_amount")
      WHERE "mobile_number" IS NULL
         OR "purpose_category" IS NULL
         OR "address" IS NULL
         OR "requested_amount" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "qard_applications"
      SET
        "mobile_number" = COALESCE("mobile_number", "applicant_phone", ''),
        "purpose_category" = COALESCE("purpose_category", "loan_purpose", ''),
        "address" = COALESCE("address", "present_address", ''),
        "requested_amount" = COALESCE("requested_amount", "requested_loan_amount", 0)
    `);

    await queryRunner.query(`
      ALTER TABLE "qard_applications"
        ALTER COLUMN "mobile_number" SET NOT NULL,
        ALTER COLUMN "purpose_category" SET NOT NULL,
        ALTER COLUMN "address" SET NOT NULL,
        ALTER COLUMN "requested_amount" SET NOT NULL
    `);
  }
}
