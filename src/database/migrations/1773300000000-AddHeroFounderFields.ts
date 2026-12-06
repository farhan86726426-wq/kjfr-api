import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddHeroFounderFields1773300000000 implements MigrationInterface {
  name = 'AddHeroFounderFields1773300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "hero_contents"
      ADD COLUMN IF NOT EXISTS "founder_name" varchar(200),
      ADD COLUMN IF NOT EXISTS "founder_title" varchar(200),
      ADD COLUMN IF NOT EXISTS "founder_organization" varchar(250);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "hero_contents"
      DROP COLUMN IF EXISTS "founder_organization",
      DROP COLUMN IF EXISTS "founder_title",
      DROP COLUMN IF EXISTS "founder_name";
    `);
  }
}
