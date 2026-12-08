import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQardGuarantorAndDurationFields1774500000000 implements MigrationInterface {
  name = 'AddQardGuarantorAndDurationFields1774500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "qard_applications"
        ADD COLUMN IF NOT EXISTS "applicant_father_name" varchar(160),
        ADD COLUMN IF NOT EXISTS "repayment_duration" varchar(40),
        ADD COLUMN IF NOT EXISTS "guarantor_name" varchar(160),
        ADD COLUMN IF NOT EXISTS "guarantor_father_name" varchar(160),
        ADD COLUMN IF NOT EXISTS "guarantor_phone" varchar(30),
        ADD COLUMN IF NOT EXISTS "guarantor_nid" varchar(30),
        ADD COLUMN IF NOT EXISTS "guarantor_occupation" varchar(160),
        ADD COLUMN IF NOT EXISTS "guarantor_relation" varchar(40),
        ADD COLUMN IF NOT EXISTS "guarantor_address" text,
        ADD COLUMN IF NOT EXISTS "guarantor_photo" varchar(1024),
        ADD COLUMN IF NOT EXISTS "guarantor_signature" varchar(1024),
        ADD COLUMN IF NOT EXISTS "guarantor_repayment_consent" boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS "guarantor_information_consent" boolean NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS "guarantor_cooperation_consent" boolean NOT NULL DEFAULT false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "qard_applications"
        DROP COLUMN IF EXISTS "guarantor_cooperation_consent",
        DROP COLUMN IF EXISTS "guarantor_information_consent",
        DROP COLUMN IF EXISTS "guarantor_repayment_consent",
        DROP COLUMN IF EXISTS "guarantor_signature",
        DROP COLUMN IF EXISTS "guarantor_photo",
        DROP COLUMN IF EXISTS "guarantor_address",
        DROP COLUMN IF EXISTS "guarantor_relation",
        DROP COLUMN IF EXISTS "guarantor_occupation",
        DROP COLUMN IF EXISTS "guarantor_nid",
        DROP COLUMN IF EXISTS "guarantor_phone",
        DROP COLUMN IF EXISTS "guarantor_father_name",
        DROP COLUMN IF EXISTS "guarantor_name",
        DROP COLUMN IF EXISTS "repayment_duration",
        DROP COLUMN IF EXISTS "applicant_father_name"
    `);
  }
}
