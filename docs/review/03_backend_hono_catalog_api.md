# 03 后端链路：Hono 小白也能看懂的 catalog API

这一章只看后端。你熟悉的是 `coderx_server` 的 Koa 项目，所以我们会用 Koa 的 router/controller/service 来对照 Hono。

## 这一章先看哪些文件

建议按这个顺序打开：

1. `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/server.ts`
2. `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/app.ts`
3. `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/pedals/pedals.routes.ts`
4. `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/pedals/pedals.repo.ts`
5. `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/pedals/pedals.types.ts`
6. `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/middleware/error.ts`
7. `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/pedals/pedals.routes.test.ts`
8. `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/app.test.ts`

## 先用 Koa 经验翻译 Hono

在 `coderx_server` 里，你常见的是：

```txt
main.js
  -> new Koa()
  -> app.use(middleware)
  -> Utils.useRoutes(app)
  -> router
  -> controller
  -> service
  -> sql/database
```

ToneBox 后端现在是：

```txt
server.ts
  -> createApp()
  -> app.use(middleware)
  -> app.route('/', createPedalsRoutes(...))
  -> route handler
  -> repository
  -> db.query()
```

所以可以粗略对应成：

| coderx_server / Koa | tonebox_server / Hono | 作用 |
| --- | --- | --- |
| `new Koa()` | `new Hono()` | 创建应用 |
| `app.use(cors())` | `app.use('*', cors(...))` | 全局中间件 |
| `@koa/router` | `new Hono()` route module | 定义路由 |
| `ctx.query` | `c.req.query()` | 读取 query 参数 |
| `ctx.params` | `c.req.param()` | 读取 path 参数 |
| `ctx.body = ...` | `return c.json(...)` | 返回 JSON |
| controller + service | route handler + repository | 当前项目小，层级更少 |
| service/sql | repository 内 SQL | 查询数据库 |

一句话：Hono 的 `c` 可以先理解成 Koa 的 `ctx`，但 Hono 更偏 Web Standard Request/Response 风格，handler 通常直接 `return c.json(...)`。

## 第一步：app.ts 是后端总装配间

`app.ts` 做了这些事：

```txt
new Hono()
createPostgresPedalsRepository()
app.use CORS
app.get('/health')
app.route('/', createPedalsRoutes(...))
app.notFound(...)
app.onError(...)
```

本地 CORS 可以通过逗号分隔的 `CORS_ORIGIN` 配置多个精确 origin，例如同时允许 Vite 的 `http://localhost:5173` 和自动回退的 `http://localhost:5174`。它不是无条件通配，也不会把未列出的来源回显为允许来源。

这里值得注意的是依赖注入：

```txt
createApp({ pedalsRepository })
```

测试里可以传一个假的 repository，这样 route 测试不需要真的连数据库。

对照 `coderx_server`：

- `coderx_server` 很多 controller 直接 require service。
- ToneBox 的 `createApp(dependencies)` 更方便测试替换依赖。

上述代码逻辑遵循了 `hono` skill 的 App Constructor、Middleware、Route Grouping、Error Handling 内容：用 `new Hono()` 创建 app，用 `app.use` 挂中间件，用 `app.route` 挂子路由，用 `app.notFound` 和 `app.onError` 统一处理错误。

## 第二步：pedals.routes.ts 是 catalog API 的门面

当前路由有：

```txt
GET /pedals
GET /pedals/:id
GET /tone-tags
GET /pedal-types
```

最重要的是 `GET /pedals`：

```txt
availableOnly = parseAvailableOnly(c.req.query('availableOnly'))

if invalid:
  return c.json(error, 400)

repository.listPedals({
  type,
  toneTag,
  q,
  availableOnly,
})
```

这层的职责不是写 SQL，而是：

- 从 URL 里拿参数。
- 做轻量参数校验。
- 把参数交给 repository。
- 把 repository 结果包成 `{ data: ... }` 返回。

对照 `coderx_server`：

- 类似 `article.router.js` 负责 URL 和 HTTP method。
- 也有点像 `article.controller.js` 里从 `ctx.query` / `ctx.params` 取参数，再调用 service。

ToneBox 现在规模小，所以 route handler 暂时同时扮演 router + controller 的角色。

上述代码逻辑遵循了 `hono` skill 的 HonoRequest 内容：用 `c.req.query()` 读取 query string，用 `c.req.param()` 读取路径参数，用 `c.json()` 返回 JSON。

## 第三步：availableOnly 的校验是后端契约

`availableOnly` 只接受：

```txt
undefined
"true"
"false"
```

其他值，比如 `maybe`，会返回：

```txt
400
{
  "error": {
    "code": "INVALID_QUERY",
    "message": "availableOnly must be true or false",
    "details": { "field": "availableOnly" }
  }
}
```

这很重要，因为前端虽然会正常传 `true`，但后端不能默认所有调用方都乖。

上述代码逻辑遵循了 `harden` skill 的 API 错误处理方向：对 400 类输入错误给出明确错误信息，而不是让脏参数一路掉进 SQL 或业务逻辑。

## 第四步：repository 是数据库翻译官

`pedals.repo.ts` 的核心职责：

```txt
listPedals(filters)
getPedalById(id)
listToneTags()
listPedalTypes()
```

它负责把业务参数翻译成 SQL：

- `p.is_active = true`：只返回 active pedal。
- `pt.slug = $n`：按类型筛选。
- `exists (...) tone_tags`：按 tone tag 筛选。
- `lower(...) like lower($n)`：搜索品牌、型号、描述。
- `p.stock_count > 0`：当 `availableOnly` 为 true 时，只返回有库存。

这里使用参数数组 `values`，再拼 `$1`、`$2`，避免把用户输入直接拼进 SQL 字符串。

对照 `coderx_server`：

- `coderx_server/src/service/article.service.js` 负责业务查询。
- `coderx_server/src/service/sql/article.sql.js` 负责 SQL 生成。
- ToneBox 现在把这两部分压在 `pedals.repo.ts` 里，因为 catalog 还小。后续如果 SQL 变复杂，可以再拆出 `pedals.sql.ts`。

## 第五步：mapPedal 是后端到前端的数据适配

数据库行里通常是：

```txt
daily_rate
stock_count
type_slug
tone_tags
```

前端 TypeScript 类型想要的是：

```txt
dailyRate
stockCount
type.slug
toneTags
```

`mapPedal(row)` 就是这层翻译。

这层存在的好处：

- 前端不用知道数据库字段命名。
- 数据库可以保留 snake_case。
- API 可以对外输出更适合 JS/TS 的 camelCase。

## 第六步：测试是 Hono 学习的好入口

`pedals.routes.test.ts` 里有很多这样的代码：

```txt
const app = createApp({ pedalsRepository: repository })
const res = await app.request('/pedals?availableOnly=true')
```

这非常适合 Hono 入门，因为它不需要启动真实端口，也能直接测试 app。

对照 `coderx_server`：

- Koa 项目通常要配 supertest 或启动 server-like app 去测。
- Hono 的 `app.request()` 更像直接拿 Web Request 打 app，轻量很多。

上述代码逻辑遵循了 `hono` skill 和 Hono 官方 Testing 文档的方向：用 `app.request()` 直接测试路由响应。

## 当前 API contract

前端目前依赖这些后端约定：

| API | 约定 |
| --- | --- |
| `GET /pedals?availableOnly=true` | 返回 active 且 `stockCount > 0` 的 pedals |
| `GET /pedals?availableOnly=false` | 返回 active pedals，不强制有库存 |
| `GET /pedals/:id` | 返回 active pedal，即使 `stockCount === 0` |
| `GET /tone-tags` | 返回 tone tag 列表 |
| `GET /pedal-types` | 返回 pedal type 列表 |
| 错误响应 | 使用 `{ error: { code, message, details } }` |
| 成功响应 | 使用 `{ data: ... }` |

这也是前端 `api.ts` 读取 envelope 的事实基础。

PostgreSQL `bigint` ID 在 API JSON 中使用字符串，包括 pedal、pedal type 和 tone tag ID。这样浏览器不会因为 JavaScript `number` 的安全整数上限而损坏 ID。

## Review 清单：读代码时可以逐个打勾

- [ ] 我能说出 `server.ts` 和 `app.ts` 分别负责什么。
- [ ] 我能把 `new Hono()` 对照到 Koa 的 `new Koa()`。
- [ ] 我能把 `c.req.query()` 对照到 Koa 的 `ctx.query`。
- [ ] 我能把 `return c.json(...)` 对照到 Koa 的 `ctx.body = ...`。
- [ ] 我能解释 `createApp({ pedalsRepository })` 为什么方便测试。
- [ ] 我能解释为什么本地 CORS 要允许实际运行的 Vite origin，而不是只写死 5173。
- [ ] 我能看懂 `GET /pedals` 如何处理 `availableOnly`。
- [ ] 我能解释为什么 invalid query 要返回 400。
- [ ] 我能看懂 `repository.listPedals(filters)` 如何逐步增加 where 条件。
- [ ] 我能解释为什么使用参数数组，而不是直接拼用户输入。
- [ ] 我能说出 `mapPedal` 为什么要把 snake_case 转成 camelCase。
- [ ] 我能从测试里找到“列表只看可租库存、详情允许缺货”的契约。
- [ ] 我能解释为什么 API 把数据库 `bigint` ID 序列化为字符串。
- [ ] 我能说出什么时候该把 repository 继续拆成 service/sql。

## 这一章的关键依据

- 本地 skill：`/Users/yangdanping/.agents/skills/hono/SKILL.md`
- 本地 skill：`/Users/yangdanping/.agents/skills/harden/SKILL.md`
- 官方文档：[Hono API](https://hono.dev/docs/api/hono)
- 官方文档：[Hono Testing](https://hono.dev/docs/guides/testing)
