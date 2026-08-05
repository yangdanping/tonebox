# ToneBox 双角色最小租赁闭环实施计划

> **For Codex:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task.

**Goal:** 在真实 PostgreSQL 数据上完成 customer 申请租赁、admin 确认或取消、customer 查看状态的双角色最小闭环，并在一个可独立验收的检查点安全暂停。

**Architecture:** 保留现有 React 19 + TanStack Query 轻量前端路由和 Hono + PostgreSQL 后端。后端以数据库 session cookie 建立身份边界，以事务写入订单、订单项和事件，并在 admin 确认时串行化库存检查。前端用一个共享 HTTP client、认证查询和角色路由消费接口；目录和订单缓存彼此独立。

**Tech Stack:** React 19、TypeScript 6、Vite 8、TanStack Query 5、Tailwind CSS 4、Vitest、Hono 4、Zod 4、PostgreSQL、bcryptjs、pnpm。

**Approved design:** `docs/superpowers/specs/2026-08-05-tonebox-dual-role-rental-flow-design.md`

**Repository boundary:** 前端工作目录为 `/Users/yangdanping/Desktop/personal_project/tonebox`；后端工作目录为 `/Users/yangdanping/Desktop/personal_project/tonebox_server`。两边必须分别提交，不得把前端未提交的依赖升级、`.agents/`、`.superpowers/`、`.vscode/` 混入文档或业务提交。

---

## Task 1：依赖和目录 UI 稳定化

**Files:**

- Modify: `vite.config.ts`
- Modify: `src/features/pedals/CatalogPage.tsx`
- Modify: `src/features/pedals/components.test.tsx`
- Modify: `src/features/pedals/pedal-copy.ts`
- Modify: `src/features/pedals/pedal-format.test.ts` 或新增 `src/features/pedals/pedal-copy.test.ts`
- Modify: `src/i18n/translation.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/package.json`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/pnpm-lock.yaml`

### Step 1：先锁定目录回归测试

在 `src/features/pedals/components.test.tsx` 增加断言：

```tsx
expect(screen.getByRole("button", { name: "全部类型" })).toHaveClass(
  "rounded-md",
  "dark:bg-foreground",
  "dark:text-background"
)
expect(screen.getByRole("alert")).toBeInTheDocument()
expect(screen.queryByText("没有符合条件的效果器")).not.toBeInTheDocument()
```

在 copy 测试中构造 `tuner`、`walrus-voyager`、`boss-tu-3`，断言中文类型或描述不回退为英文。

### Step 2：验证测试先失败

Run:

```bash
pnpm test -- src/features/pedals/components.test.tsx src/features/pedals/pedal-copy.test.ts
```

Expected: 失败原因分别指向 `rounded-full`、active dark class、错误与空状态同时渲染、缺失中文文案。

### Step 3：做最小稳定化修改

- `FilterButton` 使用 `rounded-md`；
- 无颜色类型的 active 状态显式增加 `dark:border-foreground dark:bg-foreground dark:text-background dark:hover:bg-foreground/90`；
- Catalog 主内容按 error → loading → empty → list 的互斥顺序渲染；
- 增加 Tuner 类型和 Voyager、TU-3 描述翻译；
- `vite.config.ts` 用 ESM 的 `import.meta.dirname` 代替 `__dirname`；
- 后端 `devEngines.packageManager.version` 提升至当前无审计问题的 pnpm 11.17.x，并只用 pnpm 更新 lockfile 对应 package manager 元数据。

### Step 4：验证稳定化

Run frontend:

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
```

Run backend:

```bash
pnpm test
pnpm build
pnpm audit --prod
```

Expected: 所有命令退出 0；Vite 不再输出 `__dirname` 警告；后端 pnpm 链路高危审计归零，或记录无法由当前版本消除的准确上游项。

### Step 5：分别提交

Frontend:

```bash
git add package.json pnpm-lock.yaml vite.config.ts src/features/pedals/CatalogPage.tsx src/features/pedals/components.test.tsx src/features/pedals/pedal-copy.ts src/features/pedals/pedal-copy.test.ts src/i18n/translation.ts
git commit -m "fix(catalog): stabilize upgraded interface"
```

Backend:

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: update package manager pin"
```

只添加实际存在且属于本任务的文件；若文案测试合入已有文件，调整 `git add` 清单。

## Task 2：共享 HTTP client 与可测试路由解析

**Files:**

- Create: `src/api/http.ts`
- Create: `src/api/http.test.ts`
- Modify: `src/features/pedals/api.ts`
- Create: `src/app-routes.ts`
- Create: `src/app-routes.test.ts`
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`

### Step 1：写 HTTP contract 测试

覆盖：

```ts
await requestData("/auth/me", { fetcher })
expect(fetcher).toHaveBeenCalledWith(
  "http://api.test/auth/me",
  expect.objectContaining({ credentials: "include" })
)
await expect(failedRequest).rejects.toMatchObject({
  name: "ApiError",
  status: 401,
  code: "UNAUTHENTICATED",
})
```

`ApiError` 必须保留 `status`、`code`、`message`、`details`。`requestData` 接受完整 `RequestInit`，自动设置 credentials；仅在 body 为 JSON 时设置 `Content-Type: application/json`。

### Step 2：写路径解析失败测试

定义：

```ts
export type AppRoute =
  | { name: "catalog" }
  | { name: "pedal-detail"; id: string }
  | { name: "login" }
  | { name: "orders" }
  | { name: "order-detail"; id: string }
  | { name: "admin-orders" }
  | { name: "not-found" }
```

断言合法 PostgreSQL bigint 参数被保留为字符串，`/orders/0`、尾随多余段和未知路径进入 `not-found`。

### Step 3：运行红灯测试

```bash
pnpm test -- src/api/http.test.ts src/app-routes.test.ts
```

Expected: 新模块不存在或断言失败。

### Step 4：实现并迁移目录 API

- 把 `getBaseUrl`、envelope 解析和请求行为从 pedals API 抽到 `src/api/http.ts`；
- pedals API 只负责 query string 和响应类型；
- `App.tsx` 使用 `resolveAppRoute(window.location.pathname)`，现有 catalog/detail 行为不变；
- 暂未实现的受保护页面先渲染语义化占位，后续任务替换。

### Step 5：验证并提交

```bash
pnpm test -- src/api/http.test.ts src/app-routes.test.ts src/features/pedals/api.test.ts src/App.test.tsx
pnpm typecheck
git add src/api src/app-routes.ts src/app-routes.test.ts src/App.tsx src/App.test.tsx src/features/pedals/api.ts src/features/pedals/api.test.ts
git commit -m "refactor(app): establish HTTP and route contracts"
```

## Task 3：后端 session 认证领域与路由

**Files:**

- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.types.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.schemas.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.session.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.session.test.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.repo.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.routes.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/auth/auth.routes.test.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/middleware/auth.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/app.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/app.test.ts`

### Step 1：锁定 token 和安全用户类型

```ts
export type AuthRole = "admin" | "customer"
export type AuthUser = {
  id: string
  username: string
  role: AuthRole
  displayName: string
}

export function createSessionToken(): string
export function hashSessionToken(token: string): string
```

测试 token 至少 43 个 base64url 字符、两次不同、SHA-256 为 64 位 hex，且仓储只接收 hash。

### Step 2：定义可替换仓储 contract

```ts
export interface AuthRepository {
  findLoginUser(
    username: string
  ): Promise<(AuthUser & { passwordHash: string }) | null>
  createSession(
    userId: string,
    tokenHash: string,
    expiresAt: Date
  ): Promise<void>
  findUserBySessionHash(tokenHash: string, now: Date): Promise<AuthUser | null>
  deleteSession(tokenHash: string): Promise<void>
}
```

PostgreSQL 查询必须 join `user_profiles`，用 `lower(username) = lower($1)`，且 session 查询包含 `expires_at > $2`。

### Step 3：写路由红灯测试

覆盖：正确登录、用户不存在、密码错误、`/auth/me`、过期/缺失 cookie、退出幂等。成功登录断言：

```ts
expect(res.headers.get("set-cookie")).toContain("tonebox_session=")
expect(res.headers.get("set-cookie")).toContain("HttpOnly")
expect(res.headers.get("set-cookie")).toContain("SameSite=Lax")
expect(await res.json()).toEqual({ data: safeUser })
```

错误用户名和错误密码均返回 `401 INVALID_CREDENTIALS`。

### Step 4：运行红灯测试

```bash
pnpm test -- src/features/auth/auth.session.test.ts src/features/auth/auth.routes.test.ts
```

### Step 5：实现 session 路由和认证中间件

- 用 `node:crypto` 的 `randomBytes(32)` 和 `createHash("sha256")`；
- 用 `bcryptjs.compare`；
- cookie 选项统一由纯函数生成，production 才 `secure: true`；
- `requireUser` 把 `AuthUser` 放入 Hono context；
- `requireRole("customer" | "admin")` 返回 `403 FORBIDDEN`；
- `createApp` 注入 `authRepository`，CORS 未配置时只允许空 origin 的 server-to-server 请求，浏览器 origin 必须命中 allowlist；credentials true，methods 为 GET/POST/PATCH/OPTIONS。

### Step 6：验证并提交

```bash
pnpm test -- src/features/auth src/app.test.ts
pnpm build
git add src/app.ts src/app.test.ts src/features/auth src/middleware/auth.ts
git commit -m "feat(auth): add database session login"
```

## Task 4：前端登录、当前用户和角色导航

**Files:**

- Create: `src/features/auth/auth.types.ts`
- Create: `src/features/auth/api.ts`
- Create: `src/features/auth/api.test.ts`
- Create: `src/features/auth/queries.ts`
- Create: `src/features/auth/AuthNavigation.tsx`
- Create: `src/features/auth/LoginPage.tsx`
- Create: `src/features/auth/auth-components.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`
- Modify: `src/i18n/translation.ts`

### Step 1：写认证 UI 红灯测试

- `GET /auth/me` 的 `UNAUTHENTICATED` 解析为 `null` 用户，其他错误继续抛出；
- 登录表单提交 `{ username, password }`，成功后 invalidates `authKeys.me()` 并回到安全的站内 `returnTo`；
- `returnTo` 只允许以单个 `/` 开头且不以 `//` 开头；
- customer 导航显示“我的订单”，admin 显示“订单管理”；
- 退出调用后移除 auth/order/admin query。

### Step 2：运行红灯测试

```bash
pnpm test -- src/features/auth src/App.test.tsx
```

### Step 3：实现认证查询与页面

```ts
export const authKeys = { me: () => ["auth", "me"] as const }

export function currentUserQueryOptions() {
  return queryOptions({
    queryKey: authKeys.me(),
    queryFn: getCurrentUser,
    staleTime: 30_000,
    retry: false,
  })
}
```

App 顶层只发一次 me 查询，并把结果传给共享导航及路由守卫。加载认证期间不渲染受保护数据；登录页面保留服务端错误且不清空用户名。

### Step 4：验证并提交

```bash
pnpm test -- src/features/auth src/App.test.tsx
pnpm lint
pnpm typecheck
git add src/App.tsx src/App.test.tsx src/features/auth src/i18n/translation.ts
git commit -m "feat(auth): add role-aware account flow"
```

## Task 5：订单日期、金额与输入规则

**Files:**

- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.types.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.schemas.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.calculations.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.calculations.test.ts`

### Step 1：写纯函数红灯测试

```ts
parseMoneyToCents("45.00") === 4500
formatMoneyFromCents(4500) === "45.00"
calculateRentalDays("2026-08-05", "2026-08-05") === 1
calculateRentalDays("2026-08-05", "2026-08-07") === 3
calculateOrderAmounts("45.00", "600.00", 3) ===
  {
    subtotalAmount: "135.00",
    depositAmount: "600.00",
    totalDueAmount: "735.00",
  }
```

同时覆盖非法 decimal、闰日、结束早于开始、开始早于 `Asia/Shanghai` 今天。日期函数只接受严格 `YYYY-MM-DD`，通过 UTC 日序号计算天数，今天由调用方显式注入以保证测试确定。

### Step 2：运行红灯测试

```bash
pnpm test -- src/features/orders/orders.calculations.test.ts
```

### Step 3：实现 schema 和纯函数

创建输入：

```ts
export const createOrderSchema = z.object({
  pedalId: postgresBigintIdSchema,
  rentalStartDate: isoDateSchema,
  rentalEndDate: isoDateSchema,
  shippingName: z.string().trim().min(1).max(80),
  shippingPhone: z.string().trim().min(6).max(30),
  shippingAddress: z.string().trim().min(5).max(300),
})
```

公共 bigint/date schema 放在 orders 内，避免为了本阶段重构整个 catalog。

### Step 4：验证并提交

```bash
pnpm test -- src/features/orders/orders.calculations.test.ts
pnpm build
git add src/features/orders
git commit -m "feat(orders): define rental calculation rules"
```

## Task 6：Customer 创建和读取订单 API

**Files:**

- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.repo.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.routes.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.routes.test.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.repo.integration.test.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/app.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/package.json`

### Step 1：定义订单响应 contract

```ts
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packing"
  | "shipped"
  | "delivered"
  | "returned"
  | "cancelled"

export type OrderDetail = {
  id: string
  userId: string
  status: OrderStatus
  rentalStartDate: string
  rentalEndDate: string
  rentalDays: number
  subtotalAmount: string
  depositAmount: string
  totalDueAmount: string
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  createdAt: string
  item: {
    pedalId: string
    brand: string
    model: string
    dailyRate: string
    quantity: 1
  }
  events: Array<{
    id: string
    type: string
    title: string
    description: string
    createdAt: string
  }>
}
```

### Step 2：写 route 红灯测试

覆盖：未登录 401、admin 创建 403、无效输入 400 `INVALID_ORDER`、inactive/stock 0 返回 409 `PEDAL_UNAVAILABLE`、customer list 自动注入自己的 userId、详情越权和不存在统一 404。

### Step 3：实现事务仓储

`createOrder(userId, input, today)` 必须：

1. `pool.connect()`；
2. `BEGIN`；
3. 查询 active pedal；
4. 以整数分计算快照；
5. 插入 `orders`、`order_items`、`order_events`；
6. 查询标准 `OrderDetail`；
7. `COMMIT`，错误时 `ROLLBACK`，finally release。

列表和详情查询将 bigint 转换为字符串、timestamptz 转 ISO string、numeric 保持字符串。customer 详情 SQL 必须带 `orders.user_id = $currentUserId`；admin 详情可以省略该条件。

### Step 4：运行单元和真实 DB 测试

```bash
pnpm test -- src/features/orders/orders.routes.test.ts
RUN_DB_INTEGRATION=true pnpm exec vitest run src/features/orders/orders.repo.integration.test.ts
```

集成测试在事务或唯一未来日期中创建自己的订单数据，结束时只删除测试创建的行，不重置用户现有数据库。

### Step 5：接入 app 并验证提交

```bash
pnpm test
pnpm test:integration
pnpm build
git add package.json src/app.ts src/features/orders
git commit -m "feat(orders): add customer rental requests"
```

`test:integration` 脚本扩展为同时执行 pedals 和 orders integration 测试。

## Task 7：Customer 下单表单、订单列表和详情

**Files:**

- Create: `src/features/orders/orders.types.ts`
- Create: `src/features/orders/api.ts`
- Create: `src/features/orders/api.test.ts`
- Create: `src/features/orders/queries.ts`
- Create: `src/features/orders/order-preview.ts`
- Create: `src/features/orders/order-preview.test.ts`
- Create: `src/features/orders/RentalRequestForm.tsx`
- Create: `src/features/orders/OrdersPage.tsx`
- Create: `src/features/orders/OrderDetailPage.tsx`
- Create: `src/features/orders/order-components.test.tsx`
- Modify: `src/features/pedals/PedalDetailPage.tsx`
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`
- Modify: `src/i18n/translation.ts`

### Step 1：写 UI 红灯测试

覆盖：

- 未登录详情显示“登录后申请租赁”；
- admin 不显示 customer 下单表单；
- customer 选择同一天预览 1 天金额；
- 缺字段和结束日期更早时显示字段错误；
- 成功后导航 `/orders/:id`；
- `ApiError` 不清空日期和邮寄信息；
- `/orders` 只渲染当前用户响应；
- 详情显示金额、邮寄信息、状态和事件时间线。

### Step 2：运行红灯测试

```bash
pnpm test -- src/features/orders src/App.test.tsx src/features/pedals/components.test.tsx
```

### Step 3：实现 API 和查询

```ts
export const orderKeys = {
  all: ["orders"] as const,
  list: () => ["orders", "list"] as const,
  detail: (id: string) => ["orders", "detail", id] as const,
}
```

`createOrder` POST JSON；成功后 set detail data、invalidate list。预览同样使用整数分 helper；提交结果始终以服务端金额覆盖预览。

### Step 4：实现响应式页面

- 表单控件都有 label、autocomplete（name/tel/street-address）和 inline error；
- 日期默认空值，min 使用上海时区今天；
- submit pending 时禁用按钮并显示状态；
- 订单列表为移动端单列、桌面表格式卡片，不出现横向滚动；
- timeline 使用有序列表；
- 所有状态提供中文和英文 label。

### Step 5：验证并提交

```bash
pnpm test -- src/features/orders src/features/pedals src/App.test.tsx
pnpm lint
pnpm typecheck
pnpm build
git add src/App.tsx src/App.test.tsx src/features/orders src/features/pedals/PedalDetailPage.tsx src/features/pedals/components.test.tsx src/i18n/translation.ts
git commit -m "feat(orders): add customer rental workflow"
```

## Task 8：Admin 状态流转和并发库存保护

**Files:**

- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.types.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.schemas.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.repo.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/admin-orders.routes.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/admin-orders.routes.test.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/orders/orders.repo.integration.test.ts`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/app.ts`

### Step 1：写 admin route 红灯测试

覆盖 customer 403、默认 pending filter、显式合法 status、非法 status 400、只允许目标 confirmed/cancelled、repository 冲突映射到稳定的 409 错误码。

### Step 2：写真实并发红灯测试

准备 stock_count=1 的测试 pedal 和两个相同日期的 pending 订单，用两个独立 PoolClient 同时调用确认：

```ts
const results = await Promise.allSettled([
  repository.transitionPendingOrder(firstId, "confirmed", adminId),
  repository.transitionPendingOrder(secondId, "confirmed", adminId),
])
expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(
  1
)
expect(results.filter(isAvailabilityConflict)).toHaveLength(1)
```

数据库最终必须恰好一个 confirmed、一个 pending，且 confirmed 订单只有一个 `order_confirmed` 事件。

### Step 3：实现锁和库存 SQL

确认事务按统一顺序锁定 pedal 行，然后读取 pending order item。重叠统计：

```sql
select coalesce(sum(oi.quantity), 0)::text as reserved_quantity
from order_items oi
join orders o on o.id = oi.order_id
where oi.pedal_id = $1
  and o.id <> $2
  and o.status = any($3::text[])
  and o.rental_start_date <= $4::date
  and o.rental_end_date >= $5::date
```

pedal 行锁把同型号的并发确认串行化。库存不足抛出可识别领域错误，事务 rollback 后 route 映射为 `409 INSUFFICIENT_AVAILABILITY`。取消仍需锁订单并验证 pending，但不做库存统计。

### Step 4：验证并提交

```bash
pnpm test -- src/features/orders
pnpm test:integration
pnpm build
git add src/app.ts src/features/orders
git commit -m "feat(orders): add admin availability decisions"
```

## Task 9：Admin 订单页面

**Files:**

- Modify: `src/features/orders/api.ts`
- Modify: `src/features/orders/queries.ts`
- Create: `src/features/orders/AdminOrdersPage.tsx`
- Create: `src/features/orders/admin-orders.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`
- Modify: `src/i18n/translation.ts`

### Step 1：写红灯测试

- customer 路由守卫不能触发 admin API；
- admin 默认加载 pending；
- 点击确认/取消只在 mutation pending 时禁用当前行；
- 成功后 invalidate admin list、customer list 和 detail；
- `INSUFFICIENT_AVAILABILITY` 显示日期库存冲突，订单仍留在 pending 列表；
- `INVALID_ORDER_TRANSITION` 提示订单已被其他操作更新并 refetch。

### Step 2：运行红灯测试

```bash
pnpm test -- src/features/orders/admin-orders.test.tsx src/App.test.tsx
```

### Step 3：实现页面和缓存同步

```ts
export const adminOrderKeys = {
  all: ["admin-orders"] as const,
  list: (status: OrderStatus) => ["admin-orders", "list", status] as const,
}
```

页面显示订单号、用户、产品、租期、金额和邮寄摘要。确认是主操作，取消是次要危险操作；不添加无效物流按钮。

### Step 4：验证并提交

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
git add src/App.tsx src/App.test.tsx src/features/orders src/i18n/translation.ts
git commit -m "feat(admin): add rental decision workspace"
```

## Task 10：完整数据库、双角色浏览器与安全暂停检查点

**Files:**

- Create: `docs/review/06_2026-08-05_dual_role_rental_checkpoint.md`
- Modify: `docs/agent-collaboration-methodology.md`
- Modify if necessary: `.gitignore` or example env documentation only when verification exposes a real missing setup instruction

### Step 1：运行全量自动化

Frontend:

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
```

Backend:

```bash
pnpm test
pnpm test:integration
pnpm build
pnpm audit --prod
```

保存准确测试文件数、测试数、警告和 audit 结果，不用“应该通过”替代输出证据。

### Step 2：以同站本地地址启动验收环境

不得读取或输出 `.env` 密钥。用命令行覆盖非秘密地址参数，让页面和 API 主机名统一为 `localhost`，并复用用户已经配置的数据库和 seed password 环境：

```bash
HOST=localhost PORT=3002 CORS_ORIGIN=http://localhost:5174 pnpm dev
VITE_API_BASE_URL=http://localhost:3002 pnpm dev -- --host localhost --port 5174
```

如果现有 shell 没有 seed 密码，不需要重新 seed；使用数据库中已有 ydp/neo 账号，由用户本人输入密码或只在不回显的受控方式中读取当前进程环境，绝不把密码写进日志、截图或文档。

### Step 3：执行两个隔离会话浏览器验收

1. customer 登录并创建未来日期 pending 订单；
2. admin 在另一隔离会话登录并确认；
3. customer 刷新看到 confirmed 与事件；
4. 创建同型号重叠订单并验证库存上限冲突；
5. 验证 customer/admin 专属路由；
6. 验证退出后 API 401；
7. 检查桌面、390px、浅色、深色、控制台与网络错误；
8. 只查询本次订单相关行，确认订单、订单项、事件一致且 session 仅存 hash。

### Step 4：记录检查点与方法复盘

检查点必须写明：

- 实际可用路径和角色；
- API contract 与状态机；
- 数据库事务和库存策略；
- 自动化与浏览器证据；
- 两个仓库的提交列表、dirty 文件归属；
- 未做的支付、物流追踪、序列号库存、生产安全；
- 本轮 agent 协作中“先证据、后决策、小提交、真实验收”的有效和待改进之处。

### Step 5：验证文档并分别提交

```bash
pnpm exec prettier --check docs/review/06_2026-08-05_dual_role_rental_checkpoint.md docs/agent-collaboration-methodology.md
rg -n "TODO|TBD|placeholder|待定|以后补" docs/review/06_2026-08-05_dual_role_rental_checkpoint.md docs/agent-collaboration-methodology.md
git diff --check
git add docs/review/06_2026-08-05_dual_role_rental_checkpoint.md docs/agent-collaboration-methodology.md
git commit -m "docs: record dual-role rental checkpoint"
```

最后再次运行 `git status --short` 于两个仓库，确保没有遗失本阶段源码；保留并明确列出用户原有的无关未提交文件，然后安全暂停。
