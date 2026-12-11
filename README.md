# 04 · NestJS GraphQL Lab

用一个用户、资料、文章和标签的 API，完整练习 NestJS GraphQL 的七个阶段。从 Code First 的第一个查询出发，接入 PostgreSQL，逐步完成关联查询、数据写入、错误处理、JWT 鉴权、游标分页和批量加载。仓库当前是第七课完成版，可以直接启动、动手验证，也可以按提交顺序回看每一课。

课程前六课参考 Sakura Dev，第七课是本项目的工程练习。本地课程到第七课收尾。 [GraphQL with NestJS Crash Course](https://www.youtube.com/watch?v=dP_QfmnghnQ) · [课程源码](https://github.com/vahid-nejad/nestjs-graphql-course/tree/d1e53f21e9b032fe354aae830809548293b31d5c) · [GraphQL Authentication & Role-Based Authorization in NestJS](https://www.youtube.com/watch?v=j4h43YJv4Og)

## 1. 启动项目

在 `04-nestjs-graphql-lab` 根目录执行。复验使用 Node.js 24、pnpm 12 和 PostgreSQL 17。以下命令在 Docker 中启动单独的演示库，并随机分配一个仅本机可访问的端口。

**终端 A** 启动数据库、运行迁移和种子，再启动 NestJS。

```sh
docker run --detach --rm --name graphql-lab-readme-db \
  --publish 127.0.0.1::5432 \
  --env POSTGRES_USER=lab \
  --env POSTGRES_PASSWORD=lab \
  --env POSTGRES_DB=graphql_lab \
  postgres:17

until docker exec graphql-lab-readme-db \
  pg_isready -h 127.0.0.1 -U lab -d graphql_lab >/dev/null 2>&1; do
  sleep 1
done

lab_db_address="$(docker port graphql-lab-readme-db 5432/tcp)"
export DATABASE_URL="postgresql://lab:lab@${lab_db_address}/graphql_lab"
export JWT_SECRET="$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')"

pnpm install --frozen-lockfile
pnpm format:check
pnpm typecheck
pnpm build
pnpm db:migrate
pnpm db:seed
DB_LOG_QUERIES=1 pnpm start
```

API 地址为 `http://127.0.0.1:3104/graphql`。迁移需要先构建。首次迁移建立表和约束，再次运行应提示没有待执行迁移。Seed 可以重复运行，按固定 ID 保留已有记录。重启 Nest 时在原终端执行最后一行即可，原有数据库和 JWT 密钥会继续生效。日常练习可以省略 `DB_LOG_QUERIES=1`。

## 2. 登录并执行第一个查询

**终端 B** 定义一个 shell 函数。第一个参数是 GraphQL 文档，第二个参数是可选的 JSON 变量。设置 `LAB_ACCESS_TOKEN` 后，函数会随请求发送 Bearer 令牌。

```sh
export LAB_GRAPHQL_URL="${LAB_GRAPHQL_URL:-http://127.0.0.1:3104/graphql}"

gql() {
  node -e 'const [query, variables = "{}"] = process.argv.slice(1); console.log(JSON.stringify({ query, variables: JSON.parse(variables) }));' "$@" |
    curl -sS -w '\n' "$LAB_GRAPHQL_URL" \
      -H 'Content-Type: application/json' \
      -H "Authorization:${LAB_ACCESS_TOKEN:+ Bearer $LAB_ACCESS_TOKEN}" \
      --data-binary @-
}

gql_token() {
  node -e 'const response = JSON.parse(require("node:fs").readFileSync(0, "utf8")); const token = response.data?.login?.accessToken; if (!token) { console.error(response.errors); process.exit(1); } console.log(token);'
}

LAB_ADMIN_TOKEN="$(gql 'mutation { login(input: { email: "nina@example.test", password: "Nina-Lab-Password-06" }) { accessToken } }' | gql_token)"
LAB_USER_TOKEN="$(gql 'mutation { login(input: { email: "drew@example.test", password: "Drew-Lab-Password-06" }) { accessToken } }' | gql_token)"

LAB_ACCESS_TOKEN="$LAB_ADMIN_TOKEN" gql '{ me { id name role } }'
LAB_ACCESS_TOKEN="$LAB_USER_TOKEN" gql '{ me { id name role } }'
LAB_ACCESS_TOKEN="$LAB_USER_TOKEN" gql '{ users { id } }'
LAB_ACCESS_TOKEN="$LAB_USER_TOKEN" gql '{ users { id name } }'
```

Nina 是 `ADMIN`，Drew 是 `USER`，两者都是 Seed 带入的演示账号。令牌有效期为 15 分钟，到期可以重新运行对应的登录命令。两次 `users` 查询分别返回每行的 `id` 和 `id name`，Service 的基础查询一致。可以对照终端 A 的 SQL 日志，观察 GraphQL 响应字段和数据库投影由不同层控制。

## 3. 源码学习路线

从表中的推荐文件进入，配合第四节的练习观察请求结果。提交号对应每课结束时的代码，运行 `git show 612c246:src/users/users.service.ts` 可以查看第一课的内存数据实现。当前目录的同名文件已经演进到最终版。

| 课次 | 主题 | 推荐阅读与观察 | 提交与课程 |
| --- | --- | --- | --- |
| 1 | Code First 与第一个 Resolver | 读 [AppModule](src/app.module.ts)、[User 模型](src/users/user.model.ts) 和 [UsersResolver](src/users/users.resolver.ts)。用 `@ObjectType`、`@Field`、`@Query` 从 TypeScript 生成 Schema。比较 `users { id }` 和 `users { id name }`。 | `612c246` · [3:20 Schema](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=200s) · [13:57 Resolver](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=837s) |
| 2 | TypeORM 与 PostgreSQL | 读 [数据库配置](src/database/options.ts)、[User Entity](src/users/user.entity.ts)、[UsersService](src/users/users.service.ts) 和 [迁移目录](src/database/migrations)。跟踪一次 `Repository.find()`，修改数据、重启 API 后再读。 | `f72148b` · [17:40 Object Types](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=1060s) |
| 3 | 关联与字段解析 | 读 [关联 Entity](src/users/user-relations.entity.ts) 和 [字段 Resolver](src/users/users.resolver.ts)。用 `@Parent()` 获取父级 ID，按请求加载 Profile、Post 和 Tag。 | `01fcc4e` · [27:48 Nested Objects](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=1668s) · [31:34 ResolveField](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=1894s) |
| 4 | Mutation 与输入校验 | 读 [输入类型](src/users/user.input.ts)、[ValidationPipe](src/main.ts) 和 [写入方法](src/users/users.service.ts)。跟踪创建、更新、删除，比较省略字段、显式 `null` 与空字符串。 | `9264391` · [44:08 Mutations](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=2648s) · [48:53 Validation](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=2933s) |
| 5 | GraphQL 错误处理 | 读 [Exception Filter](src/graphql/graphql-exception.filter.ts) 和 [Apollo 配置](src/app.module.ts)。定位错误发生在 Schema 校验、Resolver 执行还是数据库访问。 | `039d652` · [38:49 Exception Filters](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=2329s) |
| 6 | 认证与角色授权 | 读 [AuthResolver 与 JWT 配置](src/auth/auth.module.ts)、[AuthService](src/auth/auth.service.ts) 和 [Guards](src/auth/auth.guards.ts)。用两个账号验证 `me`、读操作和管理员写入。 | `a5bb7b7` · [认证与授权专集](https://www.youtube.com/watch?v=j4h43YJv4Og) |
| 7 | 游标分页、DataLoader 和 E2E | 读 [分页参数与响应](src/users/users-page.model.ts)、[分页查询](src/users/users.service.ts)、[DataLoader](src/users/users.loaders.ts) 和 [E2E](test/users.e2e.mjs)。用 SQL 日志验证嵌套查询次数。 | `90fa7e8` · Lab 工程练习 |

### 一次 GraphQL 请求经过哪些层

1. [AppModule](src/app.module.ts) 注册 TypeORM、Apollo 和用户模块。Nest 启动时根据 GraphQL 装饰器生成 Schema，并挂载 `POST /graphql`。
2. Apollo 先解析请求和验证 Schema。开始执行后，受保护的 Resolver 由 Guard 读取 GraphQL Context 里的 HTTP 请求，验证 JWT，并从数据库读取当前账号角色。
3. 根 Resolver 接收参数并调用 Service。Service 通过 TypeORM Repository 做排序、分页、写入和按 ID 批量读取。基础 `users` 一次读取用户列表，GraphQL 按客户端选择的字段组装结果。
4. 请求包含 `profile`、`posts` 或 `tags` 时，GraphQL 调用相应的字段 Resolver。字段 Resolver 用父级 ID 调用本次请求的 DataLoader，再由 Service 批量查询关联。
5. 客户端从 `data` 读结果。执行失败时结合 `errors[].path` 和 `errors[].extensions.code` 判断哪一个字段出错。

GraphQL 模型维护 API 字段，TypeORM Entity 维护数据表映射。数据库里的 `created_at` 用于持久化，当前 `User` Schema 没有暴露 `createdAt`。数据关系包括 User 与 Profile 的一对一、User 与 Post 的一对多、Post 与 Tag 通过 `post_tags` 的多对多。删除用户会级联删除资料、文章、文章标签关联和登录账号，公用标签仍保留。

## 4. 跟着当前版本动手

以下命令沿用终端 B 的 `gql` 函数和令牌。先用新库的 Seed 复验分页和自动测试，再用管理员执行写入练习。

### 读关联与翻页

```sh
LAB_ACCESS_TOKEN="$LAB_USER_TOKEN" gql '{ users { name profile { displayName } posts { title tags { name } } } }'

LAB_ACCESS_TOKEN="$LAB_USER_TOKEN" gql '{ usersPage(first: 1) { items { id name } nextCursor } }'

LAB_ACCESS_TOKEN="$LAB_USER_TOKEN" gql \
  'query($after: ID!) { usersPage(first: 1, after: $after) { items { id name } nextCursor } }' \
  '{"after":"00000000-0000-4000-8000-000000000001"}'
```

Nina 的资料为 `Nina Chen`，有两篇文章。Drew 的 `profile` 是 `null`，`posts` 是 `[]`。在初始 Seed 上，第一页返回 Nina，并给出与上面 `after` 相同的游标。第二页返回 Drew，`nextCursor` 为 `null`。分页按 UUID 升序，`first` 默认 10，范围 1 到 50。Service 多取一条判断是否还有下一页，客户端把 `nextCursor` 传给下一次请求的 `after`。末页和空页的游标都是 `null`。

读取关联的三个 Loader 分别按用户 ID 批量取资料和文章、按文章 ID 批量取标签。它们只在当前 HTTP 请求内复用结果。把 `tags { name }` 写两次并为第二次加上别名 `again: tags { name }`，可在 SQL 日志中观察到同一次请求只发出一条标签查询。

### 写数据与验证角色

| 操作 | 凭据 |
| --- | --- |
| `login(input)` | 公开，提交邮箱和密码 |
| `me`、`users`、`usersPage` | `USER` 或 `ADMIN` 的 Bearer 令牌 |
| `createUser`、`updateUser`、`removeUser` | `ADMIN` 的 Bearer 令牌 |

```sh
lab_create='mutation { createUser(input: { name: "  Ada Lovelace  " }) { id name } }'
LAB_ACCESS_TOKEN="$LAB_USER_TOKEN" gql "$lab_create"

lab_created="$(LAB_ACCESS_TOKEN="$LAB_ADMIN_TOKEN" gql "$lab_create")"
printf '%s\n' "$lab_created"
lab_id="$(printf '%s' "$lab_created" |
  node -e 'console.log(JSON.parse(require("node:fs").readFileSync(0, "utf8")).data.createUser.id)')"
lab_vars="$(printf '{"id":"%s"}' "$lab_id")"

LAB_ACCESS_TOKEN="$LAB_ADMIN_TOKEN" gql \
  'mutation($id: ID!) { updateUser(id: $id, input: { name: "Ada Byron" }) { id name } }' \
  "$lab_vars"

lab_remove='mutation($id: ID!) { removeUser(id: $id) }'
LAB_ACCESS_TOKEN="$LAB_ADMIN_TOKEN" gql "$lab_remove" "$lab_vars"
LAB_ACCESS_TOKEN="$LAB_ADMIN_TOKEN" gql "$lab_remove" "$lab_vars"
```

Drew 的写入返回 `FORBIDDEN`。Nina 能创建用户记录，名字会去掉首尾空格，随后可修改和删除。首次删除返回 `true`，重复删除返回 `false`。本项目的 `createUser` 只写用户档案，登录账号和密码哈希单独存放在 `auth_accounts`。Seed 创建两种账号。JWT 用 `sub` 标识用户，Guard 会在后续请求中按数据库里的当前角色授权。

### 读懂错误响应

```sh
gql '{ users {'
gql '{ users { createdAt } }'
LAB_ACCESS_TOKEN='' gql '{ me { id } }'
LAB_ACCESS_TOKEN="$LAB_ADMIN_TOKEN" gql 'mutation { createUser(input: { name: "   " }) { id } }'
```

| 场景 | HTTP | `errors[].extensions.code` |
| --- | --- | --- |
| 查询语法错误 | 400 | `GRAPHQL_PARSE_FAILED` |
| 请求 Schema 中未定义的字段 | 400 | `GRAPHQL_VALIDATION_FAILED` |
| GraphQL 变量缺少必填输入字段 | 400 | `BAD_USER_INPUT` |
| 名字非法、UUID 无效或提交空更新 | 200 | `BAD_REQUEST` |
| 更新不存在的用户 | 200 | `NOT_FOUND` |
| 登录失败，或令牌缺失、无效、过期 | 200 | `UNAUTHENTICATED` |
| 已登录角色权限不足 | 200 | `FORBIDDEN` |
| 数据库执行异常 | 200 | `INTERNAL_SERVER_ERROR` |

执行阶段应同时检查 HTTP 响应、`data` 和 `errors`。例如 `errors[].path` 为 `["users", 0, "profile"]` 时，首条用户的可空资料字段可返回 `null`，姓名等字段继续返回。根字段 `users` 失败时，`data` 为 `null`。数据库错误在客户端显示 `Internal server error.`，服务端日志保留 SQLSTATE 供排查。

## 5. 自动测试与最终复验

在终端 B 的项目根目录执行。E2E 会连接已启动的 Nest API，使用新库里的原始 Seed，检查分页边界、认证与参数校验、嵌套字段和别名结果。若 API 用自定义 `PORT` 启动，将 `TEST_GRAPHQL_URL` 指向对应的 `/graphql`。

```sh
pnpm test:e2e
# 示例：终端 A 使用 PORT=3105 启动时
TEST_GRAPHQL_URL=http://127.0.0.1:3105/graphql pnpm test:e2e
```

打开 SQL 日志后，分别执行第二节的基础查询和第四节的完整关联查询，只统计各自一次 HTTP 请求期间的 SELECT。认证查询来自账号与用户读取。第七课对比第六课相同的两用户 Seed、同一条带资料、文章和标签的查询，业务 SELECT 从 7 条降到 4 条，认证 SELECT 均为 2 条。当前只查用户基础字段时是 1 条业务 SELECT 和 2 条认证 SELECT。

### 收尾复验 · 2026-12-11

在全新的 PostgreSQL 17.12 容器中测试 `main` 的第七课版本 `90fa7e8`。

| 检查 | 结果 |
| --- | --- |
| 工程命令 | 锁定依赖安装、`pnpm format:check`、`pnpm typecheck` 和 `pnpm build` 通过。需要应用格式时可运行 `pnpm format`。 |
| 迁移与数据 | 3 个迁移在空库上执行成功，重跑无待执行迁移，Entity 与数据库无结构差异。Seed 重跑保留记录与密码哈希，重启 API 后读到此前写入的数据。 |
| HTTP 与权限 | 实跑本 README 的登录、字段选择、关联读取、分页、写入和错误示例。额外验证错误密码、无效及过期 JWT、当前角色读取、删除账号关联后旧 JWT 失效。 |
| 错误语义 | 语法、字段、变量、DTO 和资源不存在的错误码符合预期。临时模拟数据库错误后验证了客户端脱敏、部分数据、根字段失败、SQLSTATE 日志及数据库恢复。 |
| E2E 与 SQL | 3 项 E2E 全部通过。实测完整关联查询为 4 条业务 SELECT 和 2 条认证 SELECT，同一请求内重复标签字段复用查询，下一次请求重新加载。 |

练习结束后，在终端 A 按 `Ctrl+C` 停止 API，再执行 `docker stop graphql-lab-readme-db` 清理这次的临时数据库。需要重新验证原始 Seed 时，从第一节创建新容器。

## 6. 学完以后可以复用什么

- 新加一个 GraphQL 资源时，先定 Schema、读写入口和权限，再将数据库操作放入 Service。只有客户端请求关联字段时，才经字段 Resolver 按父级 ID 加载。
- 遇到慢查询时，先量一次 HTTP 请求中的数据库查询次数，再决定是否分页或批量加载。用同一份数据对比改动前后的结果和 SQL。
- 写回归测试时，用实际 HTTP 请求覆盖返回字段、权限拒绝、输入错误、关联为空和数据库异常。这个 Lab 的验收范围是本地 API 和 PostgreSQL。
