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

第一课使用 pnpm、NestJS、TypeScript 和 Apollo 的 Code First 模式。数据由 Service 在内存中提供，第二课再接本地 PostgreSQL。

| 文件 | 职责 |
| --- | --- |
| `src/main.ts` | 启动 Nest 应用 |
| `src/app.module.ts` | 配置 Apollo 和 `/graphql`，加载用户模块 |
| `src/users/users.module.ts` | 注册 Resolver 和 Service |
| `src/users/user.model.ts` | 定义 GraphQL `User` 的 `id`、`name` |
| `src/users/users.resolver.ts` | 声明 `users` 查询，调用 Service |
| `src/users/users.service.ts` | 返回第一课的内存数据 |

### 启动与验收

使用 Node.js 24 和 pnpm 12，在项目根目录执行以下命令。服务默认监听 `http://127.0.0.1:3104`。

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm start
```

另开一个终端，向 `/graphql` 发送三次 POST 请求。

```sh
curl -sS http://127.0.0.1:3104/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"{ users { id } }"}'

curl -sS http://127.0.0.1:3104/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"{ users { id name } }"}'

curl -si http://127.0.0.1:3104/graphql \
  -H 'Content-Type: application/json' \
  --data '{"query":"{ users { unknownField } }"}'
```

前两个请求实测返回 HTTP 200，各自只包含查询选中的字段。第三个请求在 Schema 校验阶段被拒绝，实测返回 HTTP 400 和 `GRAPHQL_VALIDATION_FAILED`。

## 每课的工作方式

1. 在聊天中阅读对应的课程片段和可取得的源码，讲解请求链路，给出本课可运行代码和验收命令。
2. 收到落地指令后，在本目录实现本课并跑验收。
3. 收到提交指令后，检查本课改动，独立提交，再进入下一课。

第一课已落地，类型检查、构建及三项 HTTP 验收均通过。
