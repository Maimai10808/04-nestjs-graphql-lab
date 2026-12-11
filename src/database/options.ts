import type { DataSourceOptions } from "typeorm";
import { UserEntity } from "../users/user.entity.js";
import { CreateUsers1770000000000 } from "./migrations/1770000000000-create-users.js";

export function databaseOptions(): DataSourceOptions {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL must be set.");
  }

  return {
    type: "postgres",
    url,
    entities: [UserEntity],
    migrations: [CreateUsers1770000000000],
    migrationsTableName: "typeorm_migrations",
    synchronize: false,
    migrationsRun: false,
    uuidExtension: "pgcrypto",
    installExtensions: false,
  };
}
