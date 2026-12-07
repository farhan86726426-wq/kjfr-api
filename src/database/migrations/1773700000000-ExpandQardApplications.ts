import { MigrationInterface, QueryRunner } from 'typeorm';

export class ExpandQardApplications1773700000000 implements MigrationInterface {
  name = 'ExpandQardApplications1773700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "qard_applications"
        ADD COLUMN IF NOT EXISTS "application_number" varchar(40),
        ADD COLUMN IF NOT EXISTS "application_date" date,
        ADD COLUMN IF NOT EXISTS "applicant_phone" varchar(30),
        ADD COLUMN IF NOT EXISTS "applicant_nid" varchar(30),
        ADD COLUMN IF NOT EXISTS "occupation" varchar(160),
        ADD COLUMN IF NOT EXISTS "monthly_income" numeric(14,2),
        ADD COLUMN IF NOT EXISTS "family_members" integer,
        ADD COLUMN IF NOT EXISTS "present_address" text,
        ADD COLUMN IF NOT EXISTS "applicant_photo" varchar(1024),
        ADD COLUMN IF NOT EXISTS "requested_loan_amount" numeric(14,2),
        ADD COLUMN IF NOT EXISTS "approved_loan_amount" numeric(14,2),
        ADD COLUMN IF NOT EXISTS "monthly_installment" numeric(14,2),
        ADD COLUMN IF NOT EXISTS "loan_purpose" varchar(160),
        ADD COLUMN IF NOT EXISTS "repayment_period" integer,
        ADD COLUMN IF NOT EXISTS "business_description" text,
        ADD COLUMN IF NOT EXISTS "disbursement_date" date,
        ADD COLUMN IF NOT EXISTS "nominee_name" varchar(160),
        ADD COLUMN IF NOT EXISTS "nominee_phone" varchar(30),
        ADD COLUMN IF NOT EXISTS "nominee_nid" varchar(30),
        ADD COLUMN IF NOT EXISTS "nominee_occupation" varchar(160),
        ADD COLUMN IF NOT EXISTS "nominee_relation" varchar(40),
        ADD COLUMN IF NOT EXISTS "nominee_date_of_birth" date,
        ADD COLUMN IF NOT EXISTS "nominee_address" text,
        ADD COLUMN IF NOT EXISTS "nominee_photo" varchar(1024),
        ADD COLUMN IF NOT EXISTS "loan_terms" text,
        ADD COLUMN IF NOT EXISTS "special_conditions" text,
        ADD COLUMN IF NOT EXISTS "applicant_consent" boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS "nominee_consent" boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS "declaration" text,
        ADD COLUMN IF NOT EXISTS "verified_by" varchar(160),
        ADD COLUMN IF NOT EXISTS "verification_date" date,
        ADD COLUMN IF NOT EXISTS "approved_by" varchar(160),
        ADD COLUMN IF NOT EXISTS "approval_date" date,
        ADD COLUMN IF NOT EXISTS "approval_remarks" text,
        ADD COLUMN IF NOT EXISTS "application_status" varchar(20) NOT NULL DEFAULT 'pending',
        ADD COLUMN IF NOT EXISTS "applicant_signature" varchar(1024),
        ADD COLUMN IF NOT EXISTS "nominee_signature" varchar(1024),
        ADD COLUMN IF NOT EXISTS "verifier_signature" varchar(1024),
        ADD COLUMN IF NOT EXISTS "officer_signature" varchar(1024),
        ADD COLUMN IF NOT EXISTS "approver_signature" varchar(1024),
        ADD COLUMN IF NOT EXISTS "final_approval_signature" varchar(1024),
        ADD COLUMN IF NOT EXISTS "signature_date" date
    `);

    await queryRunner.query(`
      UPDATE "qard_applications"
      SET
        "application_number" = COALESCE("application_number", 'KJFR-QH-' || to_char(COALESCE("created_at", now()), 'YYYY') || '-' || substr(replace("id"::text, '-', ''), 1, 8)),
        "application_date" = COALESCE("application_date", ("created_at"::date)),
        "applicant_phone" = COALESCE("applicant_phone", "mobile_number", ''),
        "applicant_nid" = COALESCE("applicant_nid", ''),
        "present_address" = COALESCE("present_address", "address", ''),
        "requested_loan_amount" = COALESCE("requested_loan_amount", "requested_amount", 0),
        "loan_purpose" = COALESCE("loan_purpose", "purpose_category", ''),
        "nominee_name" = COALESCE("nominee_name", ''),
        "nominee_phone" = COALESCE("nominee_phone", ''),
        "nominee_nid" = COALESCE("nominee_nid", ''),
        "nominee_relation" = COALESCE("nominee_relation", 'অন্যান্য'),
        "nominee_address" = COALESCE("nominee_address", '')
    `);

    await queryRunner.query(`
      ALTER TABLE "qard_applications"
        ALTER COLUMN "application_number" SET NOT NULL,
        ALTER COLUMN "application_date" SET NOT NULL,
        ALTER COLUMN "applicant_phone" SET NOT NULL,
        ALTER COLUMN "applicant_nid" SET NOT NULL,
        ALTER COLUMN "present_address" SET NOT NULL,
        ALTER COLUMN "requested_loan_amount" SET NOT NULL,
        ALTER COLUMN "loan_purpose" SET NOT NULL,
        ALTER COLUMN "nominee_name" SET NOT NULL,
        ALTER COLUMN "nominee_phone" SET NOT NULL,
        ALTER COLUMN "nominee_nid" SET NOT NULL,
        ALTER COLUMN "nominee_relation" SET NOT NULL,
        ALTER COLUMN "nominee_address" SET NOT NULL
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "uq_qard_applications_application_number"
      ON "qard_applications" ("application_number")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "uq_qard_applications_application_number"`);
    await queryRunner.query(`
      ALTER TABLE "qard_applications"
        DROP COLUMN IF EXISTS "signature_date",
        DROP COLUMN IF EXISTS "final_approval_signature",
        DROP COLUMN IF EXISTS "approver_signature",
        DROP COLUMN IF EXISTS "officer_signature",
        DROP COLUMN IF EXISTS "verifier_signature",
        DROP COLUMN IF EXISTS "nominee_signature",
        DROP COLUMN IF EXISTS "applicant_signature",
        DROP COLUMN IF EXISTS "application_status",
        DROP COLUMN IF EXISTS "approval_remarks",
        DROP COLUMN IF EXISTS "approval_date",
        DROP COLUMN IF EXISTS "approved_by",
        DROP COLUMN IF EXISTS "verification_date",
        DROP COLUMN IF EXISTS "verified_by",
        DROP COLUMN IF EXISTS "declaration",
        DROP COLUMN IF EXISTS "nominee_consent",
        DROP COLUMN IF EXISTS "applicant_consent",
        DROP COLUMN IF EXISTS "special_conditions",
        DROP COLUMN IF EXISTS "loan_terms",
        DROP COLUMN IF EXISTS "nominee_photo",
        DROP COLUMN IF EXISTS "nominee_address",
        DROP COLUMN IF EXISTS "nominee_date_of_birth",
        DROP COLUMN IF EXISTS "nominee_relation",
        DROP COLUMN IF EXISTS "nominee_nid",
        DROP COLUMN IF EXISTS "nominee_phone",
        DROP COLUMN IF EXISTS "nominee_name",
        DROP COLUMN IF EXISTS "disbursement_date",
        DROP COLUMN IF EXISTS "business_description",
        DROP COLUMN IF EXISTS "repayment_period",
        DROP COLUMN IF EXISTS "loan_purpose",
        DROP COLUMN IF EXISTS "monthly_installment",
        DROP COLUMN IF EXISTS "approved_loan_amount",
        DROP COLUMN IF EXISTS "requested_loan_amount",
        DROP COLUMN IF EXISTS "applicant_photo",
        DROP COLUMN IF EXISTS "present_address",
        DROP COLUMN IF EXISTS "family_members",
        DROP COLUMN IF EXISTS "monthly_income",
        DROP COLUMN IF EXISTS "occupation",
        DROP COLUMN IF EXISTS "applicant_nid",
        DROP COLUMN IF EXISTS "applicant_phone",
        DROP COLUMN IF EXISTS "application_date",
        DROP COLUMN IF EXISTS "application_number",
        DROP COLUMN IF EXISTS "nominee_occupation"
    `);
  }
}
