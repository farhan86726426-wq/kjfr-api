import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVolunteerMembers1773600000000 implements MigrationInterface {
  name = 'AddVolunteerMembers1773600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "volunteer_members" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "full_name" varchar(180) NOT NULL,
        "role" varchar(160) NOT NULL,
        "department" varchar(160) NOT NULL DEFAULT 'স্বেচ্ছাসেবী দল',
        "bio" text NOT NULL,
        "image_url" varchar(1024),
        "tenure" varchar(80),
        "display_order" integer NOT NULL DEFAULT 0,
        "is_published" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "volunteer_members";`);
  }
}
