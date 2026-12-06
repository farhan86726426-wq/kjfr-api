import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAboutImagesToSiteSettings1773500000000 implements MigrationInterface {
  name = 'AddAboutImagesToSiteSettings1773500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "about_image_1_url" character varying(1024)`,
    );
    await queryRunner.query(
      `ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "about_image_2_url" character varying(1024)`,
    );
    await queryRunner.query(
      `ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "about_image_3_url" character varying(1024)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "about_image_3_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "about_image_2_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "about_image_1_url"`,
    );
  }
}
