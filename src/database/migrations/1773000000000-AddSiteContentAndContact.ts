import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSiteContentAndContact1773000000000
  implements MigrationInterface
{
  name = 'AddSiteContentAndContact1773000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "site_settings" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "about_heading" varchar(240),
        "about_intro" text,
        "about_background" text,
        "about_purpose" text,
        "mission_text" text,
        "vision_text" text,
        "commitments_text" text,
        "founder_name" varchar(160),
        "founder_role" varchar(160),
        "founder_bio" text,
        "founder_image_url" varchar(1024),
        "privacy_policy" text,
        "donation_policy" text,
        "qard_policy" text,
        "contact_address" varchar(300),
        "contact_phone" varchar(60),
        "contact_email" varchar(160),
        "office_hours" varchar(160),
        "facebook_url" varchar(512),
        "youtube_url" varchar(512),
        "footer_description" text,
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS "site_content_items" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "item_type" varchar(40) NOT NULL,
        "title" varchar(240) NOT NULL,
        "subtitle" varchar(160),
        "content" text NOT NULL,
        "category" varchar(120),
        "display_order" integer NOT NULL DEFAULT 0,
        "is_published" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS "contact_messages" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "full_name" varchar(160) NOT NULL,
        "contact_info" varchar(160) NOT NULL,
        "subject" varchar(200) NOT NULL,
        "message" text NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'NEW',
        "admin_notes" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS "contact_messages";
      DROP TABLE IF EXISTS "site_content_items";
      DROP TABLE IF EXISTS "site_settings";
    `);
  }
}
