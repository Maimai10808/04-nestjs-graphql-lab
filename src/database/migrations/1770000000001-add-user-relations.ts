import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserRelations1770000000001 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "profiles" (
        "user_id" uuid NOT NULL,
        "display_name" varchar(100) NOT NULL,
        CONSTRAINT "PK_profiles" PRIMARY KEY ("user_id"),
        CONSTRAINT "FK_profiles_user" FOREIGN KEY ("user_id")
          REFERENCES "users" ("id") ON DELETE CASCADE
      );

      CREATE TABLE "tags" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(50) NOT NULL,
        CONSTRAINT "PK_tags" PRIMARY KEY ("id")
      );

      CREATE TABLE "posts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "title" varchar(200) NOT NULL,
        CONSTRAINT "PK_posts" PRIMARY KEY ("id"),
        CONSTRAINT "FK_posts_user" FOREIGN KEY ("user_id")
          REFERENCES "users" ("id") ON DELETE CASCADE
      );
      CREATE INDEX "IDX_posts_user_id" ON "posts" ("user_id");

      CREATE TABLE "post_tags" (
        "post_id" uuid NOT NULL,
        "tag_id" uuid NOT NULL,
        CONSTRAINT "PK_deee54a40024b7afc16d25684f8" PRIMARY KEY ("post_id", "tag_id"),
        CONSTRAINT "FK_post_tags_post" FOREIGN KEY ("post_id")
          REFERENCES "posts" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "FK_post_tags_tag" FOREIGN KEY ("tag_id")
          REFERENCES "tags" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
      CREATE INDEX "IDX_5df4e8dc2cb3e668b962362265" ON "post_tags" ("post_id");
      CREATE INDEX "IDX_192ab488d1c284ac9abe2e3035" ON "post_tags" ("tag_id");
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP TABLE "post_tags", "posts", "tags", "profiles"',
    );
  }
}
