import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDonorContributionAmount1772600000000
  implements MigrationInterface
{
  name = 'AddDonorContributionAmount1772600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "donors"
      ADD COLUMN IF NOT EXISTS "contribution_amount" numeric(14,2);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "donors"
      DROP COLUMN IF EXISTS "contribution_amount";
    `);
  }
}
