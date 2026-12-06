import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddHeroResponsiveImages1773200000000 implements MigrationInterface {
  name = 'AddHeroResponsiveImages1773200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "hero_contents"
      ADD COLUMN IF NOT EXISTS "mobile_image_url" varchar(1024),
      ADD COLUMN IF NOT EXISTS "desktop_width_px" int,
      ADD COLUMN IF NOT EXISTS "desktop_height_px" int,
      ADD COLUMN IF NOT EXISTS "mobile_width_px" int,
      ADD COLUMN IF NOT EXISTS "mobile_height_px" int;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "hero_contents"
      DROP COLUMN IF EXISTS "mobile_height_px",
      DROP COLUMN IF EXISTS "mobile_width_px",
      DROP COLUMN IF EXISTS "desktop_height_px",
      DROP COLUMN IF EXISTS "desktop_width_px",
      DROP COLUMN IF EXISTS "mobile_image_url";
    `);
  }
}
