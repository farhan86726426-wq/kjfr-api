import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMissingFoundationModules1764860000000
  implements MigrationInterface
{
  name = 'AddMissingFoundationModules1764860000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "notices" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "title" varchar(240) NOT NULL,
        "summary" text NOT NULL,
        "details" text NOT NULL,
        "category" varchar(120) NOT NULL DEFAULT 'জরুরি বিজ্ঞপ্তি',
        "is_pinned" boolean NOT NULL DEFAULT false,
        "is_published" boolean NOT NULL DEFAULT true,
        "action_label" varchar(120),
        "action_href" varchar(512),
        "published_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "gallery_items" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "title" varchar(220) NOT NULL,
        "caption" text,
        "category" varchar(120) NOT NULL DEFAULT 'কার্যক্রম',
        "image_url" varchar(1024) NOT NULL,
        "display_order" integer NOT NULL DEFAULT 0,
        "is_published" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "committee_members" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "full_name" varchar(180) NOT NULL,
        "role" varchar(160) NOT NULL,
        "department" varchar(160) NOT NULL DEFAULT 'কার্যনির্বাহী পরিষদ',
        "bio" text NOT NULL,
        "image_url" varchar(1024),
        "tenure" varchar(80),
        "display_order" integer NOT NULL DEFAULT 0,
        "is_published" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "donors" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" varchar(180) NOT NULL,
        "tier" varchar(120) NOT NULL DEFAULT 'নিয়মিত দাতা',
        "contribution_type" varchar(160) NOT NULL,
        "location" varchar(160) NOT NULL DEFAULT 'রৌমারী, কুড়িগ্রাম',
        "since_year" varchar(20) NOT NULL DEFAULT '২০২৪',
        "display_order" integer NOT NULL DEFAULT 0,
        "is_published" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "financial_entries" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "date" varchar(40) NOT NULL,
        "type" varchar(20) NOT NULL,
        "category" varchar(140) NOT NULL,
        "title" varchar(240) NOT NULL,
        "amount" numeric(14,2) NOT NULL,
        "fund_name" varchar(180) NOT NULL,
        "reference" varchar(120) NOT NULL,
        "is_published" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "qard_applications" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "reference_code" varchar(40) NOT NULL UNIQUE,
        "applicant_name" varchar(160) NOT NULL,
        "mobile_number" varchar(30) NOT NULL,
        "purpose_category" varchar(160) NOT NULL,
        "requested_amount" numeric(14,2) NOT NULL,
        "address" text NOT NULL,
        "notes" text,
        "status" varchar(20) NOT NULL DEFAULT 'PENDING',
        "admin_notes" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "qard_applications";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "financial_entries";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "donors";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "committee_members";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "gallery_items";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "notices";`);
  }
}
