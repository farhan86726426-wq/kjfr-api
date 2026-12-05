import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDonorPaymentDetails1772700000000
  implements MigrationInterface
{
  name = 'AddDonorPaymentDetails1772700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "donors"
      ADD COLUMN IF NOT EXISTS "payment_method" varchar(80),
      ADD COLUMN IF NOT EXISTS "transaction_id" varchar(120),
      ADD COLUMN IF NOT EXISTS "contribution_date" date;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "donors"
      DROP COLUMN IF EXISTS "contribution_date",
      DROP COLUMN IF EXISTS "transaction_id",
      DROP COLUMN IF EXISTS "payment_method";
    `);
  }
}
