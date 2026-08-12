# ToneBox 系统架构

> 最近更新：2026-08-12

## 系统边界

ToneBox 由两个同级仓库和一个 PostgreSQL 数据库组成：

```mermaid
flowchart LR
  U["浏览器"] --> F["tonebox / React"]
  F --> Q["TanStack Query + shared HTTP client"]
  Q --> H["tonebox_server / Hono"]
  H --> V["Zod + auth middleware"]
  V --> R["feature repository / transaction"]
  R --> D[("PostgreSQL")]
```

- 前端负责页面、轻量客户端路由、表单交互、缓存和本地预览；
- 后端负责身份、权限、输入校验、价格权威值、状态流转和库存并发；
- PostgreSQL 保存用户、session hash、目录、实际单件、订单、订单项、分配和事件。

## 前端结构

```text
src/
├── api/http.ts            共享 fetch、credentials、响应 envelope 和 ApiError
├── app-routes.ts          轻量路径解析，BIGINT ID 保持字符串
├── features/auth/         登录、当前用户、角色导航
├── features/inventory/    admin 单件库存只读页
├── features/pedals/       目录、筛选、详情和可信媒体状态
├── features/orders/       customer 表单/列表/详情和 admin 履约队列
├── i18n/                  中英文翻译
└── query-client.ts        TanStack Query 全局策略
```

业务页面不直接拼接 API base URL。领域 `api.ts` 调用 `requestData()`，它统一：

- 要求 `VITE_API_BASE_URL`；
- 发送 `credentials: "include"`；
- 在 JSON body 存在时设置 `Content-Type`；
- 解析 `{ data }`；
- 把 `{ error: { code, message, details } }` 转成带 HTTP status 的 `ApiError`。

TanStack Query key 按领域分为 `auth`、`pedals`、`orders`、`admin-orders` 和 `admin-inventory`。退出登录时清理身份相关订单与单件缓存，避免角色切换后看到旧的 admin 内部数据。

## 后端结构

```text
src/
├── app.ts                 Hono 装配、CORS、依赖注入和 route mount
├── server.ts              环境加载与 Node 端口监听
├── features/auth/         session token、登录仓储和路由
├── features/inventory/    admin-only 单件 route 与 PostgreSQL 查询
├── features/pedals/       catalog schema、route 和 PostgreSQL 查询
├── features/orders/       日期/金额规则、route 和订单事务
├── middleware/            auth 与统一错误边界
├── http/api-response.ts   成功/错误 JSON envelope
└── db/                    pool、migration、seed 和 SQL migrations
```

Hono feature route 通过工厂函数接收 repository。catalog 保持最短的 `route -> repository -> PostgreSQL`；订单领域在 repository 事务旁使用独立纯函数计算日期和金额，没有为了层级完整而增加空 service。

`createApp()` 可以注入 mock repository 和固定时间，因此 route 测试不监听端口、不连接数据库；真实 SQL 和并发行为由显式 integration suite 验证。

## API

成功业务响应统一为 `{ "data": ... }`，失败为 `{ "error": { "code", "message", "details" } }`。`/health` 和协议响应不强制使用业务 envelope。

| 范围     | Method | Path                           | 权限                    |
| -------- | ------ | ------------------------------ | ----------------------- |
| 健康检查 | GET    | `/health`                      | public                  |
| 目录     | GET    | `/pedals`                      | public                  |
| 商品详情 | GET    | `/pedals/:id`                  | public                  |
| 类型     | GET    | `/pedal-types`                 | public                  |
| 音色标签 | GET    | `/tone-tags`                   | public                  |
| 登录     | POST   | `/auth/login`                  | public                  |
| 开发登录 | POST   | `/auth/dev-login`              | development only        |
| 当前用户 | GET    | `/auth/me`                     | session                 |
| 退出     | POST   | `/auth/logout`                 | optional session        |
| 创建订单 | POST   | `/orders`                      | customer                |
| 我的订单 | GET    | `/orders`                      | customer                |
| 订单详情 | GET    | `/orders/:id`                  | owner customer 或 admin |
| 运营队列 | GET    | `/admin/orders?status=:status` | admin                   |
| 单件库存 | GET    | `/admin/pedal-units`           | admin                   |
| 状态转换 | PATCH  | `/admin/orders/:id/status`     | admin                   |

PostgreSQL `bigint` ID 在 API、URL、前端类型和 query key 中都使用字符串。不要用 `Number(id)`，否则超过 JavaScript 安全整数的值会被静默改写。

## Session 与权限

1. 普通登录用 `bcryptjs` 验证密码；
2. development 的角色入口只接受 `customer`/`admin`，分别解析既有 `neo`/`ydp`，并要求数据库中的实际角色一致；非 development 请求在解析 body 前返回 404；
3. 两种登录都由服务端生成随机 session token；
4. 浏览器只收到 `HttpOnly`、`SameSite=Lax` cookie；production 才启用 `Secure`；
5. 数据库只保存 token 的 SHA-256 hash 和过期时间；
6. `requireUser` 恢复安全用户对象，`requireRole` 执行 customer/admin 边界；
7. 退出删除 hash 对应的 session，操作保持幂等。

浏览器 CORS 使用显式 `CORS_ORIGIN` allowlist并允许 credentials，不使用任意来源通配。开发时前端 origin 必须与后端配置完全一致。

## 订单与金额

customer 一次只申请一个型号、数量 1。服务端不信任前端预览，而是读取 pedal 当前日租和押金，生成不可变快照：

```text
rentalDays = endDate - startDate + 1
subtotal = dailyRateSnapshot × rentalDays
totalDue = subtotal + depositSnapshot
```

前后端纯函数使用整数分，数据库使用 `numeric(10, 2)`。订单、订单项和 `order_created` 事件在一个事务中写入。

customer 查询始终按 `user_id` 限定；越权订单和不存在订单都返回 404，避免泄露其他用户订单是否存在。customer 查询路径不 join 分配表，也不选择或返回资产标签与序列号；admin 队列和详情才包含 `allocatedUnit`。

## 单件库存、确认分配与履约状态机

`pedal_units` 是库存数量的唯一权威来源。每个单件属于一个型号，使用大小写不敏感的唯一 `asset_tag`、可选且大小写不敏感的唯一 `serial_number`，状态只有 `available`、`maintenance`、`retired`。目录 `stockCount` 是 API 兼容字段，查询时由 `available` 单件数量派生。

`order_item_allocations` 保留订单项实际使用的单件、分配 admin 和分配时间。当前订单项数量固定为 1，因此 `order_item_id` 唯一；归还后不删除分配历史，但 `returned` 不参与未来租期冲突判断。

admin 只读库存入口使用独立 `inventory` feature，从 `pedal_units` join `pedals` 后按型号分组，包含 inactive 型号和三种单件状态。它返回单件内部 ID、asset tag、可选 serial number 与时间戳，但不 join 用户、session、订单、shipping 或 allocation。公开 catalog 与 customer order API 的查询和类型不包含 inventory group，因此 customer 隐私边界不会依赖前端隐藏字段。

只读入口不修改 schema、不加锁、不启动业务事务，也不创建 migration。新增、补录序列号和状态转换到来时，必须单独设计 `pedals -> pedal_units` 锁序、活跃 allocation 检查、失败回滚和同事务审计记录。

`pending` 表示客户意向，不预占单件。admin 确认时，事务使用固定锁顺序：

1. 锁定目标订单并验证仍为 `pending`；
2. 锁定对应 pedal 行，使同型号的候选选择串行化；
3. 按单件 ID 排序，锁定第一个状态为 `available` 且没有活跃重叠分配的 `pedal_units` 行；
4. 插入 allocation，再更新为 `confirmed` 并写入事件；
5. 任一步失败都回滚 allocation、状态和事件，并返回稳定冲突；
6. 取消只允许从未分配的 `pending` 进入 `cancelled`，状态和事件仍在同一事务提交。

租期使用闭区间 `daterange(..., '[]')`。只有 `confirmed`、`packing`、`shipped`、`delivered` 的分配会阻止同一单件在重叠日期内再次分配；非重叠日期可以复用，`maintenance` 和 `retired` 从候选中排除。

确认后的履约状态严格单向：

```text
pending ──> confirmed ──> packing ──> shipped ──> delivered ──> returned
   └──────> cancelled
```

- `returned` 和 `cancelled` 是终态；不允许跨级、回退或重复转换；
- body 中不支持的目标状态返回 `400 INVALID_ORDER_TRANSITION`；
- 目标状态受支持但不适用于数据库当前状态时返回 `409 INVALID_ORDER_TRANSITION`；
- 只有 `pending -> confirmed` 执行 pedal/单件行锁和重叠分配检查；后续状态只锁定订单；
- 每次成功转换都在同一事务中更新订单并插入事件，`created_by_user_id` 记录操作 admin；
- 前端状态表只决定显示哪些按钮，服务端状态机始终是权威边界。

004 migration 先取得 `orders` 的 `EXCLUSIVE` 表锁，再在存在活跃已确认订单时拒绝迁移，避免并发确认窗口与无法推断的历史单件；否则按旧 `stock_count` 回填确定性 asset tag，并暂时用触发器同步兼容字段。004 还永久要求订单进入活跃状态前已有 allocation，阻止旧后端在兼容窗口写出无分配确认单。runner 的 `--to 004_unit_inventory_and_allocations.sql` 使新后端接管前可以停在兼容 schema；随后 005 删除兼容触发器与 `pedals.stock_count`。这是一次分阶段部署协议，不允许长期保留两套库存权威。

## 媒体契约

- `inventory_photo`：当前仍是型号级的实际库存代表图，不绑定某一 `pedal_unit`；
- `reference_photo`：同型号参考图，必须包含作者、许可证和来源；
- `pending`：没有可信图片，不保留图片 URL。

数据库约束保护媒体字段组合。前端不再生成虚构的旋钮、接口或机身作为商品图。具体授权记录见[产品媒体授权清单](product-media-attribution.md)。

## 验证分层

| 层级                   | 保护内容                                       |
| ---------------------- | ---------------------------------------------- |
| 纯函数测试             | 日期、金额、路由解析、session hash、媒体配置   |
| 组件测试               | 表单、状态、错误恢复、角色界面                 |
| Hono route 测试        | schema、权限、HTTP status、repository contract |
| PostgreSQL integration | SQL 映射、迁移、分配原子性、锁顺序、并发与隐私 |
| 生产构建与审计         | TypeScript、Vite、依赖与配置                   |
| 浏览器验收             | 真实 API、session、页面导航和可见时间线        |

当前事实与验证日期见[项目状态](project-status.md)，设计原因见[关键决策](decisions.md)。
