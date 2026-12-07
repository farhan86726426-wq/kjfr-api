import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQardApplicationPolicies1774400000000 implements MigrationInterface {
  name = 'AddQardApplicationPolicies1774400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "qard_loan_terms" text',
    );
    await queryRunner.query(
      'ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "qard_special_conditions" text',
    );
    await queryRunner.query(
      'ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "qard_declaration" text',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "qard_declaration"',
    );
    await queryRunner.query(
      'ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "qard_special_conditions"',
    );
    await queryRunner.query(
      'ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "qard_loan_terms"',
    );
  }
}
