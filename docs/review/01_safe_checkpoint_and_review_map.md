# 01 安全检查点与总览地图

> 历史快照（2026-05-26）：本文记录的是当时的功能与 Git 状态，其中 Tone Lab 和“尚未提交”的描述已经过期。当前检查点请以 `04_2026-07-17_stabilization_checkpoint.md` 为准。

日期：2026-05-26
项目：

- 前端：`/Users/yangdanping/Desktop/personal_project/tonebox`
- 后端：`/Users/yangdanping/Desktop/personal_project/tonebox_server`
- 对照项目：`coderx`、`coderx_server`

## 先说结论：可以停下来 review，但还不是干净的 Git 存档点

当前状态适合暂停开发、开始回看和学习。

原因很简单：功能验证是安全的，运行时也能通；但 Git 工作区还有未提交和未跟踪文件，所以它是“功能安全检查点”，不是“版本管理干净检查点”。

可以这样理解：

- 功能上：像是你已经把车停进停车位，发动机也熄火了，可以下车检查路线图。
- Git 上：车里还有新买的东西没整理进后备箱，暂时别随手清理或回滚。

## 本次安全检查证据

刚刚重新跑过一轮非破坏性检查：

| 范围 | 命令/检查 | 结果 |
| --- | --- | --- |
| 前端测试 | `pnpm test` | 5 个测试文件通过，23 条测试通过 |
| 前端 lint | `pnpm lint` | 通过 |
| 前端构建 | `pnpm build` | 通过 |
| 后端测试 | `pnpm test` | 3 个测试文件通过，13 条测试通过 |
| 后端构建 | `pnpm build` | 通过 |
| 后端健康检查 | `GET /health` | 200，返回 `tonebox_server` |
| 后端参数校验 | `GET /pedals?availableOnly=maybe` | 400，返回 `INVALID_QUERY` |
| 前端页面 | `GET http://localhost:5174/` | 200，HTML 默认 `lang="zh-CN"` |

## 当前用户视角能深入到哪一步

现在用户可以走完整条“看器材 -> 筛选 -> 进详情 -> 试听方向 demo”的链路：

1. 打开首页 `/`，看到当前可租库存列表。
2. 输入搜索词，按类型和音色标签筛选。
3. 列表请求默认带 `availableOnly=true`，也就是只展示当前可租库存。
4. 鼠标悬停或聚焦卡片入口时，会预取详情数据。
5. 点击卡片标题或“预览”，进入 `/pedals/:id`。
6. 详情页会按 id 再请求一次 pedal 详情。
7. 如果直接打开缺货但仍 active 的 pedal 详情，页面不会消失，而是展示 `暂无库存`。
8. 在详情页可以播放 Tone Lab 的短音色方向 demo。

一句话版：用户已经可以从首页一路深入到单个效果器详情和音色预览，但还没有登录、下单、租赁结算、收藏、真实音频素材库。

## 建议 review 顺序

这几份文档建议按下面顺序看，不需要一次吞完。

1. `01_safe_checkpoint_and_review_map.md`
   先确认现在能不能安心回看，建立“前端、后端、测试、运行时”四块地图。

2. `02_frontend_request_flow_react_query.md`
   重点看前端请求层：React Query 怎么接管请求、缓存、loading、error、预取。这里会和 `coderx` 的 `@tanstack/vue-query`、`src/global/request`、`src/service/*` 做对照。

3. `03_backend_hono_catalog_api.md`
   重点看 Hono 后端：`createApp`、route、repository、Postgres、错误响应。这里会和 `coderx_server` 的 Koa router/controller/service 做对照。

## 先记住这张大地图

前端：

```txt
main.tsx
  -> QueryClientProvider
  -> App.tsx 轻量路由
  -> CatalogPage / PedalDetailPage
  -> queries.ts
  -> api.ts
  -> tonebox_server
```

后端：

```txt
server.ts
  -> createApp()
  -> createPedalsRoutes()
  -> PedalsRepository
  -> PostgreSQL
```

如果对照你熟悉的项目：

- `tonebox/src/features/pedals/api.ts` 有点像 `coderx/src/service/*/*.request.ts`，都是“某个业务域的接口函数集合”。
- `tonebox/src/features/pedals/queries.ts` 有点像 `coderx/src/composables/useArticleList.ts` 里定义 query key、queryFn、缓存行为的部分。
- `tonebox_server/src/features/pedals/pedals.routes.ts` 类似 `coderx_server/src/router/*.router.js + controller` 的轻量合体版。
- `tonebox_server/src/features/pedals/pedals.repo.ts` 类似 `coderx_server/src/service/*.service.js + service/sql/*.sql.js` 的组合，只是 ToneBox 目前规模小，所以还没拆那么细。

## 这轮 review 的重点不是背 API

你已经有 React 基础，所以这轮不用重点复习：

- `useState`
- `useMemo`
- `useCallback`
- 条件渲染
- props 传递
- 列表渲染

真正值得细看的，是下面几类“项目骨架问题”：

- 请求在哪里发起？
- 请求参数在哪里标准化？
- loading/error/data 状态由谁管理？
- 前端和后端约定的数据 envelope 长什么样？
- 后端 route 怎样把 query 参数转成 repository 参数？
- SQL 里怎样保证只返回 active pedal，以及怎样处理 `availableOnly`？
- 哪些测试在保护这些约定？

## 相关依据

这轮文档主要参考：

- TanStack Query skill：`/Users/yangdanping/.agents/skills/tanstack-query/SKILL.md`
- Hono skill：`/Users/yangdanping/.agents/skills/hono/SKILL.md`
- Vercel React Best Practices skill：`/Users/yangdanping/.agents/skills/vercel-react-best-practices/SKILL.md`
- harden skill：`/Users/yangdanping/.agents/skills/harden/SKILL.md`
- TanStack Query 官方文档：[Overview](https://tanstack.com/query/latest/docs/framework/react/overview)、[Query Options](https://tanstack.com/query/latest/docs/framework/react/guides/query-options)、[Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)、[Query Cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation)、[Testing](https://tanstack.com/query/latest/docs/framework/react/guides/testing)
- Hono 官方文档：[Hono API](https://hono.dev/docs/api/hono)、[Testing](https://hono.dev/docs/guides/testing)

## 当前还有哪些小心事项

- 前端和后端都有未提交改动，不要在 review 中随手 `git checkout`、`git reset` 或删除未跟踪目录。
- `src/features/`、`src/i18n/`、`src/query-client.ts` 是当前前端主体成果的一部分。
- 后端 `pedals.routes.ts` 的 `availableOnly` 参数校验是最近补上的，不要把它当作无关改动删掉。
- 如果之后要做“可提交检查点”，建议先单独整理改动范围，再决定是否拆前端 commit 和后端 commit。
