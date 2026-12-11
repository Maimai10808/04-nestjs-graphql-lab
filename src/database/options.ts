import type { DataSourceOptions } from "typeorm";
import { AuthAccountEntity } from "../auth/auth-account.entity.js";
import {
  PostEntity,
  ProfileEntity,
  TagEntity,
} from "../users/user-relations.entity.js";
import { UserEntity } from "../users/user.entity.js";
import { CreateUsers1770000000000 } from "./migrations/1770000000000-create-users.js";
import { AddUserRelations1770000000001 } from "./migrations/1770000000001-add-user-relations.js";
import { AddAuthAccounts1770000000002 } from "./migrations/1770000000002-add-auth-accounts.js";

export function databaseOptions(): DataSourceOptions {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL must be set.");
  }

  return {
    type: "postgres",
    url,
    entities: [
      UserEntity,
      ProfileEntity,
      PostEntity,
      TagEntity,
      AuthAccountEntity,
    ],
    migrations: [
      CreateUsers1770000000000,
      AddUserRelations1770000000001,
      AddAuthAccounts1770000000002,
    ],
    migrationsTableName: "typeorm_migrations",
    synchronize: false,
    migrationsRun: false,
    logging: process.env.DB_LOG_QUERIES === "1" ? ["query"] : false,
    uuidExtension: "pgcrypto",
    installExtensions: false,
  };
}
