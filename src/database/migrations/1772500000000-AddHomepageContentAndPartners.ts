import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddHomepageContentAndPartners1772500000000
  implements MigrationInterface
{
  name = 'AddHomepageContentAndPartners1772500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "homepage_content" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "singleton_key" varchar(40) NOT NULL UNIQUE DEFAULT 'homepage',
        "content" jsonb NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "partner_organizations" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" varchar(180) NOT NULL,
        "short_description" text NOT NULL,
        "logo_url" varchar(1024),
        "website_url" varchar(512),
        "display_order" integer NOT NULL DEFAULT 0,
        "is_published" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "partner_organizations";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "homepage_content";`);
  }
}
