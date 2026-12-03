import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1733250000000 implements MigrationInterface {
  name = 'InitialSchema1733250000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "public"."admin_users_role_enum" AS ENUM('SUPER_ADMIN');
    `);
    await queryRunner.query(`
      CREATE TYPE "public"."payment_methods_type_enum" AS ENUM('BKASH', 'NAGAD', 'ROCKET', 'BANK_TRANSFER');
    `);
    await queryRunner.query(`
      CREATE TYPE "public"."donations_status_enum" AS ENUM('PENDING', 'APPROVED', 'REJECTED');
    `);
    await queryRunner.query(`
      CREATE TYPE "public"."activities_status_enum" AS ENUM('ONGOING', 'COMPLETED', 'UPCOMING', 'ARCHIVED');
    `);

    await queryRunner.query(`
      CREATE TABLE "admin_users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" character varying(255) NOT NULL,
        "password_hash" character varying(255) NOT NULL,
        "full_name" character varying(150) NOT NULL,
        "role" "public"."admin_users_role_enum" NOT NULL DEFAULT 'SUPER_ADMIN',
        "is_active" boolean NOT NULL DEFAULT true,
        "last_login_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "uq_admin_users_email" UNIQUE ("email"),
        CONSTRAINT "pk_admin_users" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "idx_admin_users_email" ON "admin_users" ("email");
    `);

    await queryRunner.query(`
      CREATE TABLE "refresh_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "admin_user_id" uuid NOT NULL,
        "token_family" uuid NOT NULL,
        "token_hash" character varying(255) NOT NULL,
        "user_agent" character varying(500),
        "ip_address" character varying(100),
        "expires_at" TIMESTAMPTZ NOT NULL,
        "revoked_at" TIMESTAMPTZ,
        "revoked_reason" character varying(120),
        "replaced_by_session_id" uuid,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "pk_refresh_sessions" PRIMARY KEY ("id"),
        CONSTRAINT "fk_refresh_sessions_admin" FOREIGN KEY ("admin_user_id")
          REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      );
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_refresh_sessions_admin_active" ON "refresh_sessions" ("admin_user_id", "revoked_at");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_refresh_sessions_token_family" ON "refresh_sessions" ("token_family");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_refresh_sessions_expires_at" ON "refresh_sessions" ("expires_at");
    `);

    await queryRunner.query(`
      CREATE TABLE "hero_contents" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "singleton_key" character varying(40) NOT NULL DEFAULT 'homepage',
        "heading_bn" text NOT NULL,
        "heading_en" text,
        "subtitle" text,
        "description" text,
        "image_url" character varying(1024),
        "primary_button_text" character varying(120),
        "primary_button_url" character varying(512),
        "secondary_button_text" character varying(120),
        "secondary_button_url" character varying(512),
        "is_active" boolean NOT NULL DEFAULT true,
        "is_published" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "uq_hero_contents_singleton_key" UNIQUE ("singleton_key"),
        CONSTRAINT "pk_hero_contents" PRIMARY KEY ("id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "donation_funds" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "slug" character varying(160) NOT NULL,
        "title" character varying(200) NOT NULL,
        "title_en" character varying(200),
        "short_description" text,
        "description_bn" text NOT NULL,
        "image_url" character varying(1024),
        "target_amount" numeric(14,2),
        "display_order" integer NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        "is_published" boolean NOT NULL DEFAULT false,
        "is_donation_enabled" boolean NOT NULL DEFAULT true,
        "is_featured" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        CONSTRAINT "uq_donation_funds_slug" UNIQUE ("slug"),
        CONSTRAINT "pk_donation_funds" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "idx_donation_funds_slug" ON "donation_funds" ("slug");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_donation_funds_public_listing"
        ON "donation_funds" ("is_active", "is_published", "is_donation_enabled", "display_order");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_donation_funds_featured"
        ON "donation_funds" ("is_active", "is_published", "is_featured", "display_order");
    `);

    await queryRunner.query(`
      CREATE TABLE "payment_methods" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "type" "public"."payment_methods_type_enum" NOT NULL,
        "name" character varying(120) NOT NULL,
        "account_number" character varying(120) NOT NULL,
        "account_holder_name" character varying(180) NOT NULL,
        "bank_name" character varying(180),
        "branch_name" character varying(180),
        "routing_number" character varying(60),
        "instructions" text,
        "additional_notes" text,
        "logo_url" character varying(1024),
        "display_order" integer NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        CONSTRAINT "pk_payment_methods" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_payment_methods_active_order" ON "payment_methods" ("is_active", "display_order");
    `);

    await queryRunner.query(`
      CREATE TABLE "donations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "fund_id" uuid NOT NULL,
        "payment_method_id" uuid NOT NULL,
        "donor_name" character varying(150),
        "donor_mobile" character varying(30) NOT NULL,
        "amount" numeric(14,2) NOT NULL,
        "sender_account_number" character varying(100) NOT NULL,
        "transaction_id" character varying(120) NOT NULL,
        "payment_screenshot_url" character varying(1024),
        "donor_notes" text,
        "status" "public"."donations_status_enum" NOT NULL DEFAULT 'PENDING',
        "admin_notes" text,
        "reviewed_by_id" uuid,
        "reviewed_at" TIMESTAMPTZ,
        "ip_address" character varying(100),
        "user_agent" character varying(500),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "pk_donations" PRIMARY KEY ("id"),
        CONSTRAINT "chk_donations_amount_positive" CHECK ("amount" > 0),
        CONSTRAINT "fk_donations_fund" FOREIGN KEY ("fund_id")
          REFERENCES "donation_funds"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "fk_donations_payment_method" FOREIGN KEY ("payment_method_id")
          REFERENCES "payment_methods"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "fk_donations_reviewed_by" FOREIGN KEY ("reviewed_by_id")
          REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      );
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_donations_status_created" ON "donations" ("status", "created_at");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_donations_fund_status" ON "donations" ("fund_id", "status");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_donations_tx_payment_method" ON "donations" ("payment_method_id", "transaction_id");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_donations_transaction_id" ON "donations" ("transaction_id");
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "idx_donations_unique_active_tx"
        ON "donations" ("payment_method_id", LOWER("transaction_id"))
        WHERE "status" IN ('PENDING', 'APPROVED');
    `);

    await queryRunner.query(`
      CREATE TABLE "beneficiary_stories" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "slug" character varying(160) NOT NULL,
        "title" character varying(220) NOT NULL,
        "beneficiary_name" character varying(160),
        "has_consent" boolean NOT NULL DEFAULT false,
        "short_description" text NOT NULL,
        "full_description" text NOT NULL,
        "cover_image_url" character varying(1024),
        "additional_images" jsonb NOT NULL DEFAULT '[]',
        "assistance_info" text,
        "assistance_amount" numeric(14,2),
        "is_active" boolean NOT NULL DEFAULT true,
        "is_published" boolean NOT NULL DEFAULT false,
        "is_featured" boolean NOT NULL DEFAULT false,
        "display_order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        CONSTRAINT "uq_beneficiary_stories_slug" UNIQUE ("slug"),
        CONSTRAINT "pk_beneficiary_stories" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "idx_beneficiary_stories_slug" ON "beneficiary_stories" ("slug");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_beneficiary_stories_public"
        ON "beneficiary_stories" ("is_active", "is_published", "display_order");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_beneficiary_stories_featured"
        ON "beneficiary_stories" ("is_active", "is_published", "is_featured", "display_order");
    `);

    await queryRunner.query(`
      CREATE TABLE "activities" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "slug" character varying(160) NOT NULL,
        "title" character varying(220) NOT NULL,
        "short_description" text,
        "description" text NOT NULL,
        "cover_image_url" character varying(1024),
        "additional_images" jsonb NOT NULL DEFAULT '[]',
        "location" character varying(200),
        "start_date" TIMESTAMPTZ,
        "end_date" TIMESTAMPTZ,
        "status" "public"."activities_status_enum" NOT NULL DEFAULT 'ONGOING',
        "is_published" boolean NOT NULL DEFAULT false,
        "display_order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        CONSTRAINT "uq_activities_slug" UNIQUE ("slug"),
        CONSTRAINT "pk_activities" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "idx_activities_slug" ON "activities" ("slug");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_activities_public_status" ON "activities" ("is_published", "status", "display_order");
    `);

    await queryRunner.query(`
      CREATE TABLE "advisors" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "slug" character varying(160) NOT NULL,
        "full_name" character varying(180) NOT NULL,
        "designation" character varying(180) NOT NULL,
        "profile_image_url" character varying(1024),
        "short_biography" text NOT NULL,
        "detailed_biography" text,
        "contact_email" character varying(255),
        "contact_phone" character varying(40),
        "display_order" integer NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        "is_featured" boolean NOT NULL DEFAULT false,
        "is_published" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        CONSTRAINT "uq_advisors_slug" UNIQUE ("slug"),
        CONSTRAINT "pk_advisors" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "idx_advisors_slug" ON "advisors" ("slug");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_advisors_public" ON "advisors" ("is_active", "is_published", "display_order");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_advisors_featured" ON "advisors" ("is_active", "is_published", "is_featured", "display_order");
    `);

    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "admin_user_id" uuid,
        "action" character varying(120) NOT NULL,
        "resource_type" character varying(80),
        "resource_id" character varying(120),
        "status" character varying(32) NOT NULL,
        "http_method" character varying(16),
        "endpoint" character varying(500),
        "ip_address" character varying(100),
        "user_agent" character varying(500),
        "request_id" character varying(100),
        "metadata" jsonb,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "pk_audit_logs" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_audit_logs_action_created" ON "audit_logs" ("action", "created_at");
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_audit_logs_admin_created" ON "audit_logs" ("admin_user_id", "created_at");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "advisors"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "activities"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "beneficiary_stories"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "donations"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "payment_methods"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "donation_funds"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "hero_contents"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "refresh_sessions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin_users"`);

    await queryRunner.query(`DROP TYPE IF EXISTS "public"."activities_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."donations_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."payment_methods_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."admin_users_role_enum"`);
  }
}
