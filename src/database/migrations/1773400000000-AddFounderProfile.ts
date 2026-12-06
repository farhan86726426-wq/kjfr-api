import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFounderProfile1773400000000 implements MigrationInterface {
  name = 'AddFounderProfile1773400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "founder_profiles" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "singleton_key" varchar(40) NOT NULL DEFAULT 'founder',
        "full_name" varchar(200) NOT NULL,
        "role_title" varchar(200) NOT NULL DEFAULT 'প্রতিষ্ঠাতা ও চেয়ারম্যান',
        "organization" varchar(250),
        "image_url" varchar(1024),
        "short_bio" text,
        "full_bio" text,
        "is_published" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_founder_profiles_singleton_key" UNIQUE ("singleton_key"),
        CONSTRAINT "PK_founder_profiles_id" PRIMARY KEY ("id")
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "founder_profiles";`);
  }
}
