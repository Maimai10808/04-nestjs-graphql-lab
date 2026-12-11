import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddAuthAccounts1770000000002 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "auth_accounts" (
        "user_id" uuid NOT NULL,
        "email" varchar(254) NOT NULL,
        "password_hash" varchar(161) NOT NULL,
        "role" varchar(5) NOT NULL DEFAULT 'user',
        CONSTRAINT "PK_auth_accounts" PRIMARY KEY ("user_id"),
        CONSTRAINT "FK_auth_accounts_user" FOREIGN KEY ("user_id")
          REFERENCES "users" ("id") ON DELETE CASCADE,
        CONSTRAINT "UQ_auth_accounts_email" UNIQUE ("email"),
        CONSTRAINT "CK_auth_accounts_role" CHECK ("role" IN ('user', 'admin'))
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "auth_accounts"');
  }
}
