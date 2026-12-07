import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignFinancialBoxes1774200000000 implements MigrationInterface {
  name = 'AlignFinancialBoxes1774200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "financial_entries"
      SET "homepage_card" = 'none'
      WHERE "homepage_card" = 'humanitarian';
    `);
    await queryRunner.query(`
      UPDATE "site_settings"
      SET "financial_card_1_primary_label" = 'কর্জে হাসানা মোট তহবিল'
      WHERE "financial_card_1_primary_label" = 'কর্জে হাসানা তহবিল';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "site_settings"
      SET "financial_card_1_primary_label" = 'কর্জে হাসানা তহবিল'
      WHERE "financial_card_1_primary_label" = 'কর্জে হাসানা মোট তহবিল';
    `);
  }
}
