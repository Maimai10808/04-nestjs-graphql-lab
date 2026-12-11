import { UserEntity } from "../users/user.entity.js";
import dataSource from "./data-source.js";

const users = [
  { id: "00000000-0000-4000-8000-000000000001", name: "Nina" },
  { id: "00000000-0000-4000-8000-000000000002", name: "Drew" },
];

await dataSource.initialize();

try {
  await dataSource
    .getRepository(UserEntity)
    .createQueryBuilder()
    .insert()
    .into(UserEntity)
    .values(users)
    .orIgnore()
    .execute();
} finally {
  await dataSource.destroy();
}
