import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQardBeneficiaries1774700000000 implements MigrationInterface {
  name = 'AddQardBeneficiaries1774700000000';
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "qard_beneficiaries" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "full_name" varchar(180) NOT NULL,
      "image_url" varchar(1024),
      "assistance_amount" numeric(14,2) NOT NULL,
      "assistance_type" varchar(180) NOT NULL,
      "location" varchar(180),
      "description" text,
      "support_date" date,
      "display_order" integer NOT NULL DEFAULT 0,
      "is_published" boolean NOT NULL DEFAULT true,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      "updated_at" timestamptz NOT NULL DEFAULT now()
    )`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_qard_beneficiaries_public_order" ON "qard_beneficiaries" ("is_published", "display_order")`);
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_qard_beneficiaries_public_order"`);
    await queryRunner.query(`DROP TABLE "qard_beneficiaries"`);
  }
}
