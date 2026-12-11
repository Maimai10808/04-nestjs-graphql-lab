# 04 · NestJS GraphQL Lab

工程学习目录 `engineering-lab/backend` 下的独立项目。以用户、资料、文章和标签为示例，练习怎样设计 GraphQL 契约、组织 NestJS 业务代码、访问 PostgreSQL，以及测试 API 的权限和错误行为。

## 课程参考

Sakura Dev 的上集使用 NestJS、Apollo、GraphQL Code First、TypeORM 和 PostgreSQL。视频从 Schema 和 Resolver 起步，随后加入关联字段、参数校验、异常处理及用户的创建、修改和删除。后续视频单独讲认证与角色授权。第七课是本 Lab 的工程练习。 [GraphQL with NestJS Crash Course](https://www.youtube.com/watch?v=dP_QfmnghnQ) · [GraphQL Authentication & Role-Based Authorization in NestJS](https://www.youtube.com/watch?v=j4h43YJv4Og)

## 学习顺序

| 课次 | 主题 | 实现与验收 | 视频参考 |
| --- | --- | --- | --- |
| 1 | Code First 与请求链路 | 用内存数据跑通 `users`。比较两个字段选择，并验证请求未知字段时返回 GraphQL 校验错误。 | [3:20 Schema](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=200s) · [13:57 Resolver](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=837s) |
| 2 | TypeORM 与 PostgreSQL | 接入本地数据库、迁移和种子数据。把持久化实体与 API 输出类型分开，验证重启后能读到相同数据。 | [17:40 Object Types](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=1060s) |
| 3 | 关联与字段解析 | 建模 User、Profile、Post、Tag，理解 `@ResolveField` 和 `@Parent`。验证仅查用户和查询关联数据的区别。 | [27:48 Nested Objects](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=1668s) · [31:34 ResolveField](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=1894s) |
| 4 | Mutation 与输入校验 | 做用户创建、修改和删除，理解 `@InputType`、`PartialType` 与 `ValidationPipe`。验证无效输入拒绝和局部更新。 | [44:08 Mutations](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=2648s) · [48:53 Validation](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=2933s) |
| 5 | GraphQL 错误处理 | 区分 Schema 校验、输入错误、资源不存在和数据库异常，验证响应的 `errors` 与 `extensions.code`。 | [38:49 Exception Filters](https://www.youtube.com/watch?v=dP_QfmnghnQ&t=2329s) |
| 6 | 认证与角色授权 | 把 JWT、GraphQL Context、Guard 和 `me` 串起来。验证缺少凭据、令牌过期与普通用户访问管理员操作。 | [认证与授权专集](https://www.youtube.com/watch?v=j4h43YJv4Og) |
| 7 | 分页、查询次数和端到端测试 | 加入稳定分页，测量嵌套查询的 SQL 次数，按实测结果引入批量加载。用 E2E 测试覆盖主流程。 | Lab 扩展练习 |

## 第一课 · 一个查询走完整条链路

从课程的第一个 Resolver 入手，理解 `@ObjectType` 和 `@Field` 怎样声明输出结构，`@Query` 怎样绑定查询入口，以及 Resolver 怎样调用 Service。这里的 `UsersResolver.findAll()` 对外注册为 `users` 查询，和 Autospace 的 `CompaniesResolver.myCompany()` 一样，把取数据交给 Service。 [Sakura Dev 首集源码](https://github.com/vahid-nejad/nestjs-graphql-course/tree/d1e53f21e9b032fe354aae830809548293b31d5c)

第一课使用 pnpm、NestJS、TypeScript 和 Apollo 的 Code First 模式。提交 `612c246` 中的 Service 使用内存数据，用来观察查询字段选择和 Schema 校验。

| 文件 | 职责 |
| --- | --- |
| `src/main.ts` | 启动 Nest 应用 |
| `src/app.module.ts` | 配置 Apollo 和 `/graphql`，加载用户模块 |
| `src/users/users.module.ts` | 注册 Resolver 和 Service |
| `src/users/user.model.ts` | 定义 GraphQL `User` 的 `id`、`name` |
| `src/users/users.resolver.ts` | 声明 `users` 查询，调用 Service |
| `src/users/users.service.ts` | 返回第一课的内存数据 |

## 第二课 · TypeORM 与 PostgreSQL

`UsersService` 通过 TypeORM Repository 从 PostgreSQL 读取用户。GraphQL 的 `users { id name }` 保留原有字段和类型，`id` 的具体值变成 UUID 字符串。Entity 还把 `createdAt` 映射到数据库列 `created_at`。

`db:migrate` 执行尚未记录的迁移，第一次运行会创建 `users` 表。应用启动时关闭自动同步。`db:seed` 插入 Nina 和 Drew，每个用户使用固定 ID，遇到已存在的记录就跳过，重复运行会保留已有修改。

### 启动

在项目根目录使用 Node.js 24、pnpm 12 和 Docker。以下命令创建一个独立的 PostgreSQL 17 容器，并为数据库分配本地端口。

```sh
docker run --detach --rm --name graphql-lab-lesson2-db \
  --publish 127.0.0.1::5432 \
  --env POSTGRES_USER=lab \
  --env POSTGRES_PASSWORD=lab \
  --env POSTGRES_DB=graphql_lab \
  postgres:17

until docker exec graphql-lab-lesson2-db \
  pg_isready -h 127.0.0.1 -U lab -d graphql_lab >/dev/null 2>&1; do
  sleep 1
done

lesson_db_address="$(docker port graphql-lab-lesson2-db 5432/tcp)"
export DATABASE_URL="postgresql://lab:lab@${lesson_db_address}/graphql_lab"
export JWT_SECRET="${JWT_SECRET:-$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')}"

pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm db:migrate
pnpm db:seed
pnpm start
```

### 验证查询与持久化

服务默认监听 `http://127.0.0.1:3104`。以下请求是第二课的匿名查询示例。用当前版本复验时，先按第六课登录，再为请求添加 `-H "Authorization: Bearer $lesson_token"`。

```sh
curl -sS http://127.0.0.1:3104/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"{ users { id } }"}'

curl -sS http://127.0.0.1:3104/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"{ users { id name } }"}'

curl -si http://127.0.0.1:3104/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"{ users { createdAt } }"}'
```

前两个请求实测返回 HTTP 200，各自只包含查询选中的字段。第三个请求在 Schema 校验阶段返回 HTTP 400 和 `GRAPHQL_VALIDATION_FAILED`。

直接在演示库修改 Nina 的名字，确认表中有两条记录。

```sh
docker exec graphql-lab-lesson2-db \
  psql -U lab -d graphql_lab -v ON_ERROR_STOP=1 \
  -c "UPDATE users SET name = 'Nina updated'
      WHERE id = '00000000-0000-4000-8000-000000000001';"

docker exec graphql-lab-lesson2-db \
  psql -U lab -d graphql_lab -Atc "SELECT count(*) FROM users;"
```

回到第一个终端，按 `Ctrl+C` 停止 Nest，保留数据库容器。在同一个终端重跑 `pnpm db:migrate`、`pnpm db:seed` 和 `pnpm start`。迁移应报告没有待执行的版本，再查 `users { id name }` 应读到 `Nina updated`，总行数仍为两行。

练习结束后，停止 Nest，再执行 `docker stop graphql-lab-lesson2-db` 清理本次的临时数据库。

## 第三课 · 关联与字段解析

一个用户最多有一份资料，可以写多篇文章。文章和标签通过 `post_tags` 建立多对多关系。GraphQL 的 `@ResolveField()` 声明如何读取关联字段，`@Parent()` 提供上一层用户或文章的 ID。只有请求了对应的关联字段，GraphQL 才会执行其 Resolver。

沿用第二课的 Docker 启动和环境变量配置。若 Nest 正在运行，先停止它并保留数据库。在项目根目录执行以下命令，让应用输出 SQL 日志。

```sh
pnpm typecheck
pnpm build
pnpm db:migrate
pnpm db:seed
DB_LOG_QUERIES=1 pnpm start
```

另开一个终端，依次发送基础查询和嵌套查询。以下是第三课的匿名请求，用当前版本复验时按第六课添加 Bearer 请求头。

```sh
curl -sS http://127.0.0.1:3104/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"{ users { id name } }"}'

curl -sS http://127.0.0.1:3104/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"{ users { name profile { displayName } posts { title tags { name } } } }"}'
```

在新库运行 Seed 后，基础查询应返回 Nina 和 Drew。嵌套查询应得到以下关联数据。

| 用户 | 资料 | 文章与标签 |
| --- | --- | --- |
| Nina | `Nina Chen` | `GraphQL in NestJS` 有 `GraphQL`、`PostgreSQL` 两个标签，`Reading from PostgreSQL` 有 `PostgreSQL` 标签 |
| Drew | `null` | `[]` |

观察两次请求各自产生的 SQL。第三课版本的基础查询读取 `users` 一次。用这组种子数据查询上面的嵌套字段时，实测执行 7 条 SELECT，包括 1 条用户查询、2 条资料查询、2 条文章查询和 2 条标签查询。第六课版本还会查询认证账号。数据量增加时，逐条读取关联会产生 N+1 查询，后面的课程会练习批量读取。

## 第四课 · Mutation 与输入校验

`createUser`、`updateUser` 和 `removeUser` 由 TypeORM 写入 PostgreSQL。沿用第二课的 Docker 和环境变量配置。在现有练习库上继续时，停止 Nest，再执行 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm build`、`pnpm db:migrate`、`pnpm db:seed` 和 `pnpm start`。

`CreateUserInput` 会先去掉名字首尾的空白，再校验是否为 1 到 100 个字符。`UpdateUserInput` 用 `PartialType` 将字段设为可省略。当前只有 `name` 可以修改，所以空对象由 Resolver 拒绝，显式的 `null` 由 `ValidationPipe` 拒绝。更新和删除的 `id` 必须是 UUID v4。

另开终端定义一个发送 GraphQL 请求的函数。第四课版本允许匿名调用，用当前版本复验时，把第六课取得的管理员令牌赋给 `lesson_token`。创建成功后，复制返回的 `id` 用于后续验证。

```sh
lesson_graphql() {
  node -e 'const [query, id] = process.argv.slice(1); console.log(JSON.stringify({ query, variables: { id } }));' "$@" |
    curl -sS http://127.0.0.1:3104/graphql \
      -H 'Content-Type: application/json' \
      -H "Authorization:${lesson_token:+ Bearer $lesson_token}" \
      --data-binary @-
  printf '\n'
}

lesson_graphql 'mutation { createUser(input: { name: "  Ada Lovelace  " }) { id name } }'

lesson_user_id='替换成上一步返回的 id'
lesson_graphql 'mutation($id: ID!) { updateUser(id: $id, input: {}) { id name } }' "$lesson_user_id"
lesson_graphql 'mutation($id: ID!) { updateUser(id: $id, input: { name: null }) { id name } }' "$lesson_user_id"
lesson_graphql 'mutation($id: ID!) { updateUser(id: $id, input: { name: "Ada Byron" }) { id name } }' "$lesson_user_id"

lesson_remove='mutation($id: ID!) { removeUser(id: $id) }'
lesson_graphql "$lesson_remove" "$lesson_user_id"
lesson_graphql "$lesson_remove" "$lesson_user_id"
lesson_graphql 'mutation($id: ID!) { updateUser(id: $id, input: { name: "Ada Byron" }) { id name } }' "$lesson_user_id"
```

创建应返回 `Ada Lovelace`。空更新和 `null` 应返回 `errors`，随后有效更新应返回 `Ada Byron`。首次删除应返回 `true`，重复删除应返回 `false`。最后一次更新时，Service 会抛出 `NotFoundException`。第四课版本的默认错误码为 `INTERNAL_SERVER_ERROR`，第五课将此异常映射为 `NOT_FOUND`。

## 第五课 · GraphQL 错误处理

沿用第二课的数据库启动与种子数据，重新构建并启动 Nest。收到 GraphQL 响应时，结合 HTTP 状态、`errors[].extensions.code` 和 `data` 判断结果。这些错误在本项目中的响应如下。

| 场景 | HTTP | `extensions.code` |
| --- | --- | --- |
| 查询语法不完整 | 400 | `GRAPHQL_PARSE_FAILED` |
| 查询 Schema 中未声明的字段 | 400 | `GRAPHQL_VALIDATION_FAILED` |
| 变量 `input` 省略必填的 `name` | 400 | `BAD_USER_INPUT` |
| 名字为空白、UUID 无效或更新内容为空 | 200 | `BAD_REQUEST` |
| 更新不存在的用户 | 200 | `NOT_FOUND` |
| PostgreSQL 查询失败 | 200 | `INTERNAL_SERVER_ERROR` |

在第四课定义的 `lesson_graphql` 函数所在的终端运行以下请求。用当前版本复验时，给 `lesson_token` 设置管理员令牌，让 Mutation 通过角色校验。单独的 curl 示例传入 `input` 变量，以观察变量校验。

```sh
lesson_graphql '{ users {'
lesson_graphql '{ users { unknownField } }'

curl -si http://127.0.0.1:3104/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"mutation($input: CreateUserInput!) { createUser(input: $input) { id } }","variables":{"input":{}}}'

lesson_graphql 'mutation { createUser(input: { name: "   " }) { id } }'
lesson_graphql 'mutation($id: ID!) { updateUser(id: $id, input: { name: "Ada" }) { id } }' \
  '00000000-0000-4000-8000-000000000099'
```

前三类错误由 GraphQL 在执行操作前处理。进入 Nest 的执行流程后，Exception Filter 会把参数校验和业务异常转成 GraphQL 错误。DTO 校验的具体原因可以通过 `extensions.details` 查看。

`errors[].path` 标出执行失败的位置。例如 `["users", 0, "profile"]` 指向第一条用户记录的资料字段。该字段允许为空，所以资料查询失败时，响应仍可返回用户姓名，出错的 `profile` 为 `null`，同时带有 `errors`。如果根字段 `users` 查询失败，由于它不可为空，响应的 `data` 为 `null`。

数据库错误统一返回 `Internal server error.`。过滤器在服务端记录 SQLSTATE，客户端错误体保留路径和错误码，并省略 SQL 文本、参数和堆栈。

## 第六课 · 认证与角色授权

沿用第二课的 Docker 和环境变量配置。已有练习库可以继续使用，先停止 Nest，然后运行构建、迁移和 Seed。`JWT_SECRET` 至少需要 32 字节，用同一个密钥重启时可以继续使用尚未过期的令牌。

```sh
export JWT_SECRET="${JWT_SECRET:-$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')}"
pnpm install --frozen-lockfile
pnpm build
pnpm db:migrate
pnpm db:seed
pnpm start
```

迁移创建 `auth_accounts`，Seed 为 Nina 和 Drew 添加演示账号，数据库保存密码哈希。用第四课的 `lesson_graphql` 函数分别登录，取响应中的 `data.login.accessToken`。

```sh
lesson_graphql 'mutation { login(input: { email: "nina@example.test", password: "Nina-Lab-Password-06" }) { accessToken } }'
lesson_graphql 'mutation { login(input: { email: "drew@example.test", password: "Drew-Lab-Password-06" }) { accessToken } }'

nina_token='替换成 Nina 的 accessToken'
drew_token='替换成 Drew 的 accessToken'
lesson_token="$nina_token" lesson_graphql '{ me { id name role } }'
lesson_token="$drew_token" lesson_graphql '{ me { id name role } }'
lesson_token="$drew_token" lesson_graphql '{ users { id name profile { displayName } } }'
```

Nina 的角色是 `ADMIN`，Drew 的角色是 `USER`。两个角色都能查询 `me` 和 `users`。设置 `lesson_token="$nina_token"` 后可复用第四课的创建、更新和删除示例。同样的操作用 Drew 的令牌会返回 `FORBIDDEN`。

| 场景 | `errors[].extensions.code` |
| --- | --- |
| 邮箱或密码错误 | `UNAUTHENTICATED` |
| 受保护的操作缺少 Bearer 令牌，或令牌无效、已过期 | `UNAUTHENTICATED` |
| 登录正常，角色权限不足 | `FORBIDDEN` |

执行 `lesson_token="" lesson_graphql '{ me { id } }'` 可验证缺少令牌。令牌有效期为 15 分钟，过期后重发查询也会收到 `UNAUTHENTICATED`。这些错误出现在 HTTP 200 响应的 `errors` 数组中。

Guard 在每次请求中用 JWT 的 `sub` 从数据库读取当前账号和角色。在临时练习库运行以下命令把 Nina 降为 `user`，然后用原令牌查询 `me` 和尝试创建用户。预期角色变为 `USER`，创建返回 `FORBIDDEN`。验证完成后把角色恢复为 `admin`。

```sh
docker exec graphql-lab-lesson2-db psql -U lab -d graphql_lab -v ON_ERROR_STOP=1 \
  -c "UPDATE auth_accounts SET role = 'user' WHERE email = 'nina@example.test';"
lesson_token="$nina_token" lesson_graphql '{ me { id name role } }'
lesson_token="$nina_token" lesson_graphql 'mutation { createUser(input: { name: "Ada" }) { id } }'
docker exec graphql-lab-lesson2-db psql -U lab -d graphql_lab -v ON_ERROR_STOP=1 \
  -c "UPDATE auth_accounts SET role = 'admin' WHERE email = 'nina@example.test';"
```

## 第七课 · 分页、查询次数和端到端测试

`usersPage(first, after)` 需要 Bearer 令牌，`USER` 和 `ADMIN` 都可以查询。结果按用户 UUID 升序排列，`first` 默认 10，范围为 1 到 50。服务多取一条记录来判断还有没有下一页。有下一页时，`nextCursor` 为当前页最后一条记录的 ID，下一次把它传给 `after`。末页和空页的 `nextCursor` 为 `null`。

按第六课获取 Drew 的令牌，使用第四课的函数逐页请求。

```sh
lesson_token="$drew_token" lesson_graphql '{ usersPage(first: 1) { items { id name } nextCursor } }'
lesson_token="$drew_token" lesson_graphql 'query($id: ID!) { usersPage(first: 1, after: $id) { items { id name } nextCursor } }' \
  '替换成第一页的 nextCursor'
```

三个 DataLoader 分别按用户 ID 批量查资料和文章，按文章 ID 批量查标签。它们在一次 GraphQL 请求内合并同类查询，同一个 ID 通过别名重复读取时可以共享结果。下一次请求会创建新的 Loader。

### 运行 E2E 并查看 SQL

按第二课的启动步骤创建一个新 PostgreSQL 容器，配置 `DATABASE_URL` 和 `JWT_SECRET`，运行安装、构建、迁移和 `pnpm db:seed`。在第一个终端以 `DB_LOG_QUERIES=1 pnpm start` 启动 API，另开终端从项目根目录运行测试。

```sh
pnpm test:e2e
```

测试登录种子账号，对真实 API 检查分页边界、认证和参数校验，以及嵌套字段、重复标签和空关联。默认请求 `http://127.0.0.1:3104/graphql`。如果 API 使用 `PORT=3105` 启动，可运行 `TEST_GRAPHQL_URL=http://127.0.0.1:3105/graphql pnpm test:e2e`。

观察第三课相同的 `users` 嵌套查询时，只统计该次请求的 SELECT。用同一套种子数据对比第六课基线与当前实现，业务查询实测从 7 条降到 4 条，认证查询均为 2 条。查询相同的分页数据时也是 4 条业务查询和 2 条认证查询。

## 代码格式化

在项目根目录运行 `pnpm format` 自动格式化，或运行 `pnpm format:check` 检查格式。Prettier 覆盖 TypeScript、JavaScript、JSON 和 YAML，忽略生成产物和 `pnpm-lock.yaml`。

## 每课的工作方式

1. 在聊天中阅读对应的课程片段和可取得的源码，讲解请求链路，给出本课可运行代码和验收命令。
2. 收到落地指令后，在本目录实现本课并跑验收。
3. 收到提交指令后，检查本课改动，独立提交，再进入下一课。

第二课已落地，类型检查、构建、迁移重跑、Seed 重跑、GraphQL 查询及 API 重启后的数据持久化均已在 PostgreSQL 17 上验证。

第三课已在独立的 PostgreSQL 17 上验证，覆盖从第二课升级、重复 Seed、GraphQL 关联查询以及回滚第三课迁移后保留用户记录。

第四课通过类型检查和构建，并在独立的 PostgreSQL 17.12 上验证了创建、更新、删除和重复删除。输入校验覆盖缺失名字、空白、超长、空更新、显式 `null`、无效 UUID 和未声明字段。也验证了更新不存在的用户时的错误响应，以及删除用户时级联清理资料、文章和文章标签关联。

第五课通过类型检查和构建，并在独立的 PostgreSQL 17.12 上验证了错误码映射、数据库错误脱敏、字段失败时返回部分数据，以及数据库恢复后无需重启即可继续查询。

第六课通过类型检查和构建，并在独立的 PostgreSQL 17.12 上验证了迁移升级、Seed 重跑、账号登录、令牌校验和角色授权。数据库角色变更会立即影响已有令牌的权限，删除用户后原令牌也会失去访问权限。

第七课通过格式检查、类型检查和构建，独立 PostgreSQL 17.12 上的 3 项 E2E 均通过。SQL 日志也验证了别名复用同一条标签查询，以及再次发送 HTTP 请求时会创建新的 Loader。
