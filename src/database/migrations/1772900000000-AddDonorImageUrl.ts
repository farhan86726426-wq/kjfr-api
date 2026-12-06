import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDonorImageUrl1772900000000 implements MigrationInterface {
  name = 'AddDonorImageUrl1772900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "donors"
      ADD COLUMN IF NOT EXISTS "image_url" varchar(1024);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "donors"
      DROP COLUMN IF EXISTS "image_url";
    `);
  }
}
