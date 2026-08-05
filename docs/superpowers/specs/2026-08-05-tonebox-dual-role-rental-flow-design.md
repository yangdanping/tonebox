# ToneBox 双角色最小租赁闭环设计

日期：2026-08-05

## 目标

ToneBox 从“只能浏览效果器目录”进入可由一个开发者完整验收的最小租赁闭环：

```text
customer 登录
  → 在效果器详情选择租期并填写邮寄信息
  → 提交 pending 订单
  → 查看自己的订单与状态时间线

admin 登录
  → 查看待处理订单
  → 在日期库存充足时确认，或取消订单
  → customer 看到状态变化
```

本阶段继续使用开发种子中的两个角色：

- `neo / customer`：承租人；
- `ydp / admin`：ToneBox 出租方运营人员。

`admin` 不是多商户平台中的出租方账号。本阶段只有一个 ToneBox 运营主体，不增加 `vendor` 或 `lessor` 角色。

## 成功标准

在两个独立浏览器会话中可以重复完成以下验收：

1. customer 使用种子账号登录；
2. customer 为一个有库存的效果器选择有效起止日期，填写收件人、手机号和地址；
3. 页面显示由服务端规则一致计算的租赁天数、租金、押金和应付总额；
4. 提交后生成 `pending` 订单、一个订单项和一个创建事件；
5. customer 只能查看自己的订单；
6. admin 可以查看所有订单，并确认或取消 `pending` 订单；
7. admin 确认时重新检查重叠日期库存，库存不足返回可理解冲突且不改变订单状态；
8. customer 刷新订单详情后能看到新状态和事件；
9. 退出登录后受保护接口和页面不可继续访问；
10. 前后端测试、类型检查、lint、构建、数据库集成测试与真实浏览器验收通过。

## 阶段拆分

完整闭环按依赖顺序实现，但作为同一个可验收大阶段交付：

1. **稳定化准备**：收拢依赖升级、Vite 警告、筛选样式、错误/空状态和新增产品中文文案；
2. **认证基础**：真实 session 登录、退出、当前用户和角色授权；
3. **Customer 下单**：单效果器、数量 1、邮寄信息、服务端报价和订单查询；
4. **Admin 处理**：待处理列表、确认/取消、事件记录和日期库存校验；
5. **安全暂停**：完整验证、独立提交和最新检查点。

每个子阶段必须保持可测试；后续阶段不得绕过前一阶段的服务端权限边界。

## 认证设计

### API

- `POST /auth/login`
  - 输入：`username`、`password`；
  - 成功：设置 session cookie，返回安全用户视图；
  - 失败：统一返回 `INVALID_CREDENTIALS`，不区分用户名不存在或密码错误。
- `GET /auth/me`
  - 成功：返回当前安全用户视图；
  - 未登录：返回 `401 UNAUTHENTICATED`。
- `POST /auth/logout`
  - 删除当前 session，清除 cookie；
  - 已过期或不存在的 session 也返回成功，使退出具备幂等性。

安全用户视图只包含：

```ts
type AuthUser = {
  id: string
  username: string
  role: "admin" | "customer"
  displayName: string
}
```

### Session

- 登录成功后使用加密安全随机数生成 32 字节 token；
- 原始 token 只写入浏览器 cookie；数据库 `sessions.session_token_hash` 保存 SHA-256；
- cookie 名为 `tonebox_session`；
- `HttpOnly`、`SameSite=Lax`、`Path=/`；
- 有效期 7 天；
- production 环境设置 `Secure`，本地 HTTP 开发环境不设置；
- 每次鉴权同时检查 `expires_at > now()`；
- 退出时按 token hash 删除 session；
- 本阶段不实现滑动续期、多设备管理或“退出所有设备”。

### CORS 与请求真实性

认证接口需要跨源 cookie，因此后端 CORS 必须：

- 只允许显式 `CORS_ORIGIN` allowlist；
- 未配置 origin 时不回退为 `*`；
- 开启 credentials；
- 允许 `GET`、`POST`、`PATCH`、`OPTIONS`；
- 前端所有 API 请求使用 `credentials: "include"`；
- 写接口只接受经过 Zod 校验的 JSON。

`SameSite=Lax`、JSON 预检和精确 CORS allowlist 共同构成本阶段的 CSRF 防线。本阶段不增加独立 CSRF token；如果未来支持跨站嵌入、第三方客户端或宽松 SameSite，必须重新评估。

`SameSite` 判断的是站点而不只是端口。本地浏览器验收必须让前后端都使用 `localhost` 主机名，不能让页面位于 `localhost`、API 却位于 Tailscale IP 或 `127.0.0.1`。生产部署也必须保持前端与 API 同站；跨站部署需要改用 HTTPS、`SameSite=None; Secure`，并补充独立 CSRF 保护，不属于本阶段。

## 订单设计

### Customer 创建订单

详情页在已有租赁信息下增加订单表单：

- 开始日期；
- 结束日期；
- 收件人；
- 手机号；
- 邮寄地址。

规则：

- 只有 `customer` 可以创建订单；
- 开始日期不得早于服务器当天日期；
- 结束日期不得早于开始日期；
- 开始和结束日期都计费；
- `rentalDays = end - start + 1`；
- 每个订单只有一个效果器，`quantity = 1`；
- 创建时效果器必须 active 且 `stock_count > 0`；
- pending 订单不占用库存，页面明确说明“提交申请不代表已确认”；
- 所有金额由服务端读取数据库价格后计算；客户端报价只用于即时预览。
- 本阶段业务日期固定按 `Asia/Shanghai` 解释；服务端测试和数据库连接不能依赖运行机器的隐式时区；
- 收件人去除首尾空白后长度为 1–80，手机号为 6–30，邮寄地址为 5–300；本阶段不假装验证手机号真实归属，只阻止空值和异常长度。

金额契约：

```text
subtotalAmount = dailyRate × rentalDays
depositAmount = pedal.depositAmount
totalDueAmount = subtotalAmount + depositAmount
```

服务端不得用二进制浮点数直接计算金额。数据库的 `numeric` 字符串先转换为整数分，完成乘加后再格式化为两位小数字符串写入订单快照；不能精确转换的价格视为服务端数据错误。前端也以服务端返回的金额字符串为准。

服务端在一个数据库事务中：

1. 读取效果器当前品牌、型号、日租、押金和库存；
2. 插入 `orders`，状态为 `pending`；
3. 插入一个包含价格快照的 `order_items`；
4. 插入 `order_events`，事件为 `order_created`；
5. 提交后返回完整订单详情。

任一步失败都回滚，不允许留下没有订单项或事件的半成品订单。

### Customer 查询

- `GET /orders`：只返回当前 customer 自己的订单，按创建时间倒序；
- `GET /orders/:id`：customer 只能读取自己的订单，admin 可以读取任意订单；
- 不存在或无权访问时统一返回 404，避免泄露其他用户的订单编号。

### Admin 处理

- `GET /admin/orders?status=pending`：只允许 admin，默认显示待处理订单；
- `PATCH /admin/orders/:id/status`：只接受 `confirmed` 或 `cancelled`；
- 只有 `pending` 可以变为 `confirmed` 或 `cancelled`；
- 重复或非法流转返回 `409 INVALID_ORDER_TRANSITION`；
- 状态更新和对应 `order_events` 写入同一事务。

取消事件为 `order_cancelled`，确认事件为 `order_confirmed`。事件记录 `created_by_user_id`，customer 创建事件同样记录 customer 用户 ID。

## 日期库存校验

pending 订单不预占库存。admin 确认时才建立库存承诺。

确认事务必须：

1. `SELECT ... FOR UPDATE` 锁定目标订单及效果器行；
2. 确认订单仍为 `pending`；
3. 统计同一效果器所有占用状态订单在重叠日期内的数量；
4. 若 `已占用数量 + 当前订单数量 > stock_count`，返回 `409 INSUFFICIENT_AVAILABILITY`；
5. 否则更新为 `confirmed` 并写入事件；
6. 提交事务。

占用库存的状态为：

```text
confirmed, packing, shipped, delivered
```

`returned` 和 `cancelled` 不占用库存。日期区间使用闭区间，以下条件视为重叠：

```sql
existing.rental_start_date <= candidate.rental_end_date
and existing.rental_end_date >= candidate.rental_start_date
```

本阶段不按序列号管理具体实物单元。`stock_count` 仍表示同型号可出租数量；具体单元、成色和维修状态是后续独立里程碑。

## 前端页面与导航

继续使用当前轻量路由，不在本阶段引入 React Router。把路径解析抽成可测试的纯函数，支持：

- `/`：目录；
- `/pedals/:id`：效果器详情和 customer 下单表单；
- `/login`：登录；
- `/orders`：customer 订单列表；
- `/orders/:id`：订单详情与时间线；
- `/admin/orders`：admin 订单列表和处理操作。

页面共享一个轻量账号导航：

- 未登录显示“登录”；
- customer 显示“我的订单”和“退出”；
- admin 显示“订单管理”和“退出”。

访问受保护页面时：

- 当前用户查询未完成，显示结构化加载状态；
- 未登录，导航到 `/login`；
- 角色不匹配，显示明确的无权限页面，不渲染敏感数据；
- 登录成功后回到登录前目标路径；
- 退出后清除认证、订单和 admin 查询缓存，再返回目录。

订单详情展示：

- 产品品牌和型号；
- 起止日期及租赁天数；
- 租金、押金和总额；
- 邮寄信息；
- 当前状态；
- 按时间排列的事件。

## 错误处理

后端沿用现有 `{ data }` / `{ error }` envelope，并增加稳定错误码：

- `INVALID_CREDENTIALS`：用户名或密码错误；
- `UNAUTHENTICATED`：没有有效 session；
- `FORBIDDEN`：角色不允许该操作；
- `INVALID_ORDER`：订单输入不合法；
- `PEDAL_UNAVAILABLE`：创建时型号无当前库存；
- `INVALID_ORDER_TRANSITION`：订单状态已变化或不能执行目标动作；
- `INSUFFICIENT_AVAILABILITY`：确认时所选日期库存不足。

前端表单错误分两层：

- 字段错误显示在对应字段旁；
- 认证失效、库存冲突和未知服务错误显示页面级提示。

提交期间禁用重复操作。网络失败不会清空用户已经填写的日期和邮寄信息。admin 状态更新成功后使 admin 列表、订单详情和 customer 订单缓存失效。

## 稳定化准备

正式闭环前收拢当前未提交的依赖升级，并修复已确认问题：

- Vite 配置从 `__dirname` 改为 `import.meta.dirname`；
- 目录错误时不再同时渲染空结果；
- 补齐 Tuner、Voyager 和 TU-3 中文文案；
- 筛选按钮从 `rounded-full` 改为 `rounded-md`；
- 选中的“全部类型/全部音色”显式覆盖 dark mode 背景、文字和 hover 色；
- 后端 package manager 依赖不再锁定存在已知高危问题的 pnpm 11.2.2；
- 保留用户已升级的其余依赖版本，不重新生成已有 shadcn 组件。

这些变更形成独立提交，不与认证或订单业务混在一起。

## 测试与验收

### 后端自动化

- session token 只以哈希存储；
- 正确/错误登录、退出幂等、过期 session；
- customer/admin 角色授权；
- 服务端日期与金额计算；
- 创建订单事务的成功与回滚；
- customer 订单所有权隔离；
- admin 合法和非法状态流转；
- 重叠日期库存充足与不足；
- 两个并发确认不能共同超卖；
- migration、约束和真实 PostgreSQL 集成测试。

### 前端自动化

- 路径解析和受保护导航；
- 登录、退出和当前用户缓存；
- 详情页报价预览与表单字段；
- 服务端错误不清空表单；
- customer 订单列表与详情；
- admin 确认/取消操作与冲突提示；
- 筛选圆角、dark mode 选中色、错误/空状态和新增中文文案回归。

### 真实浏览器

至少使用两个独立浏览器会话验收 customer 和 admin：

1. customer 登录并创建 pending 订单；
2. admin 登录并看到该订单；
3. admin 确认订单；
4. customer 看到 confirmed 和事件；
5. 创建重叠订单直到达到库存上限；
6. admin 确认超出库存的订单时看到冲突；
7. customer/admin 互相不能访问对方专属页面；
8. 中文桌面和 390px 移动端无横向溢出或控制台错误；
9. 浅色和深色目录筛选按钮样式正确。

### 完整命令

前端：

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
```

后端：

```bash
pnpm test
pnpm test:integration
pnpm build
pnpm audit --prod
```

## 明确不做

- 公开注册、邮箱/短信验证、找回密码；
- 第三方登录、JWT 或 refresh token；
- 多出租方、多租户和权限管理后台；
- 购物车、多商品、多数量订单；
- 在线支付、优惠券、退款；
- 自动物流、地图轨迹和物流状态；
- 具体实物序列号、维修、成色和损坏赔付；
- pending 订单预占库存；
- 通知、邮件或短信；
- 生产部署和真实用户数据导入。

## 安全暂停

完成后新增最新 review 检查点，记录：

- customer/admin 可走通的真实路径；
- 前后端验证命令和测试数量；
- 浏览器与数据库验收证据；
- migration 和数据状态；
- Git 分支、提交边界和仍未提交内容；
- 尚未解决的支付、物流、实物库存和生产安全事项；
- 方法论文档中“下一次方法实验”的复盘结果。
