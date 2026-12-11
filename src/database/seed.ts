import { AuthAccountEntity, Role } from "../auth/auth-account.entity.js";
import { hashPassword } from "../auth/password.js";
import {
  PostEntity,
  ProfileEntity,
  TagEntity,
} from "../users/user-relations.entity.js";
import { UserEntity } from "../users/user.entity.js";
import dataSource from "./data-source.js";

const ninaId = "00000000-0000-4000-8000-000000000001";
const drewId = "00000000-0000-4000-8000-000000000002";
const firstPostId = "00000000-0000-4000-8000-000000000011";
const secondPostId = "00000000-0000-4000-8000-000000000012";
const graphqlTagId = "00000000-0000-4000-8000-000000000021";
const postgresTagId = "00000000-0000-4000-8000-000000000022";

const demoAccounts = [
  {
    userId: ninaId,
    email: "nina@example.test",
    role: Role.ADMIN,
    passwordHash: await hashPassword("Nina-Lab-Password-06"),
  },
  {
    userId: drewId,
    email: "drew@example.test",
    role: Role.USER,
    passwordHash: await hashPassword("Drew-Lab-Password-06"),
  },
];

await dataSource.initialize();

try {
  await dataSource.transaction(async (manager) => {
    await manager
      .createQueryBuilder()
      .insert()
      .into(UserEntity)
      .values([
        { id: ninaId, name: "Nina" },
        { id: drewId, name: "Drew" },
      ])
      .orIgnore()
      .execute();

    await manager
      .createQueryBuilder()
      .insert()
      .into(AuthAccountEntity)
      .values(demoAccounts)
      .orIgnore()
      .execute();

    await manager
      .createQueryBuilder()
      .insert()
      .into(ProfileEntity)
      .values({ userId: ninaId, displayName: "Nina Chen" })
      .orIgnore()
      .execute();

    await manager
      .createQueryBuilder()
      .insert()
      .into(PostEntity)
      .values([
        { id: firstPostId, userId: ninaId, title: "GraphQL in NestJS" },
        { id: secondPostId, userId: ninaId, title: "Reading from PostgreSQL" },
      ])
      .orIgnore()
      .execute();

    await manager
      .createQueryBuilder()
      .insert()
      .into(TagEntity)
      .values([
        { id: graphqlTagId, name: "GraphQL" },
        { id: postgresTagId, name: "PostgreSQL" },
      ])
      .orIgnore()
      .execute();

    await manager.query(
      `INSERT INTO "post_tags" ("post_id", "tag_id")
       VALUES ($1, $3), ($1, $4), ($2, $4)
       ON CONFLICT DO NOTHING`,
      [firstPostId, secondPostId, graphqlTagId, postgresTagId],
    );
  });
} finally {
  await dataSource.destroy();
}
