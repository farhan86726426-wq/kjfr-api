import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddHomepageFeaturedDonors1774600000000 implements MigrationInterface {
  name = 'AddHomepageFeaturedDonors1774600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "donors" ADD COLUMN "homepage_featured_order" smallint`);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_donors_homepage_featured_order" ON "donors" ("homepage_featured_order") WHERE "homepage_featured_order" IS NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_donors_homepage_featured_order"`);
    await queryRunner.query(`ALTER TABLE "donors" DROP COLUMN "homepage_featured_order"`);
  }
}
