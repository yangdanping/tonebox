# ToneBox Admin 只读单件库存设计

> 日期：2026-08-12
> 状态：已完成现状审计；按项目所有者“无需询问常规实现细节、持续推进”的授权进入实施

## 1. 审计事实

- 前端 `main` 为 `282ec6c`，后端 `main` 为 `da6f6fe`；两个仓库均只有一个 worktree、没有 remote，tracked 工作树干净。
- 前端未跟踪的 `.agents/`、`.superpowers/`、`.vscode/` 是用户工具配置，保持不动。
- PostgreSQL 已应用 001–005；`pedals.stock_count` 已删除，`pedal_units` 是库存数量唯一权威。
- 当前数据库有 9 个型号、21 台单件，全部为 `available`；订单、订单项、事件和 allocation 均为 0。两条既有 session 属于用户当前状态，本阶段不修改。
- `pedal_units_asset_tag_lower_unique` 与部分唯一索引 `pedal_units_serial_number_lower_unique` 已保证 asset tag 和非空 serial number 的大小写不敏感唯一性。
- 当前 5173/3001 用户进程均在运行；3001 的实测 CORS 预检已允许 `http://127.0.0.1:5173`，旧 handoff 中“仍需重启”已经过时。
- 当前基线重新验证为：前端 22 文件/140 测试；后端 121 项快速测试，20 项按设计跳过；真实 PostgreSQL 3 文件/20 测试。

## 2. 本阶段目标与停止条件

本阶段只交付一个可独立验收能力：admin 可以进入 `/admin/inventory`，按型号查看所有实际单件的 asset tag、可选厂家序列号、状态以及型号是否在目录启用。

完成条件：

- 只有真实 admin session 能调用只读单件 API；未登录返回 401，customer 返回 403。
- admin 页面有可发现入口，并覆盖加载、失败、空数据与正常分组列表。
- customer catalog 与 customer order API 继续不包含单件内部字段。
- 真实 PostgreSQL 测试证明 SQL 映射、三种状态、缺失序列号、inactive 型号和稳定排序。
- 真实浏览器在隔离端口验证 development admin 登录、导航、列表内容与 390px 无横向溢出。

本阶段不实现新增、编辑序列号、状态写入、分页、搜索、筛选、CSV、维修工单、库位、多仓、图片、支付、退款或视觉重构。

## 3. 方案比较

### A. 独立 admin inventory feature（采用）

后端新增 `inventory` route/repository/types，提供 `GET /admin/pedal-units`；前端新增同领域 API/query/page 和 `/admin/inventory` 路由。API 按型号返回分组单件。

优点是内部库存字段只存在于 admin 边界，未来写操作也有明确归属；现有 orders 与公开 catalog 不承担无关职责。代价是新增少量 feature 文件和一次 `createApp()` 依赖装配。

### B. 扩展公开 `/pedals` 响应（不采用）

在 catalog 对 admin 条件返回 units 看似少一个 endpoint，但会让同一路径按 cookie 改变数据形状，增加缓存和隐私误配风险，也容易让 customer 类型意外包含内部字段。

### C. 扩展 orders repository 或复用 admin 订单响应（不采用）

订单只展示已分配单件，无法表达没有订单的维护/退役/额外库存；把完整库存塞进订单领域会制造职责耦合。

## 4. API 与数据模型

新增 admin-only endpoint：

```text
GET /admin/pedal-units
```

成功响应继续使用 `{ data }` envelope：

```json
{
  "data": [
    {
      "pedalId": "1",
      "brand": "EarthQuaker Devices",
      "model": "Dispatch Master",
      "isActive": true,
      "units": [
        {
          "id": "1",
          "assetTag": "TB-P000001-U001",
          "serialNumber": null,
          "status": "available",
          "createdAt": "2026-08-08T09:09:00.000Z",
          "updatedAt": "2026-08-08T09:09:00.000Z"
        }
      ]
    }
  ]
}
```

所有 bigint ID 都是十进制字符串。查询从 `pedal_units` inner join `pedals`，因此每个返回分组至少有一台实际单件；inactive 型号仍返回，因为物理资产不能因目录下架而从运营视图消失。型号按 brand、model、ID 排序；单件按 asset tag 的大小写不敏感顺序、ID 排序。

API 不返回用户、session、订单、租期、shipping 或 allocation 数据。customer catalog 和订单查询不修改，也不会 import inventory 类型。

## 5. 前端交互

- `AuthNavigation` 对 admin 显示“订单管理”和“单件库存”两个入口；customer 仍只显示“我的订单”。退出登录时同时清除 inventory query cache。
- `/admin/inventory` 继续使用现有 `ProtectedRoute role="admin"`，但安全边界仍是后端 middleware。
- 页面沿用 admin orders 的页宽、留白、边框、loading/error/empty 语义，不做视觉重构。
- 每个型号一个 section；单件用响应式 definition-list 卡片显示 asset tag、厂家序列号和状态，避免窄屏表格横向滚动。
- 状态只显示本地化标签，不提供按钮或暗示已存在写能力。

## 6. 库存权威、唯一语义与目录影响

- `pedal_units` 继续是库存数量唯一权威；本阶段只读，不创建计数缓存。
- asset tag 和非空 serial number 保留数据库中原始大小写用于展示；唯一判断继续由 PostgreSQL `lower(...)` 索引执行，同一值仅大小写不同也冲突。
- 当前列表不修改单件，所以不会改变目录派生库存，也不需要 migration。
- 后续新增一台 `available` 单件会使对应 catalog `stockCount` 增加 1；新增为 `maintenance`/`retired` 不增加。
- 后续从 `available` 送修或退役会使派生库存减少 1；从 `maintenance`/`retired` 恢复为 `available` 会增加 1。

## 7. 后续写操作的事务与锁边界

本阶段不实现写操作，但下一阶段必须沿用以下边界，避免先写 migration 再补语义：

1. 新增单件在数据库事务内插入 unit 和审计事件；唯一冲突映射为稳定 409，二者一起提交或回滚。
2. 补录 serial number 先锁所属 `pedals` 行，再锁目标 `pedal_units` 行；重新读取当前值后更新并写审计事件。
3. 状态变更同样使用 `pedals -> pedal_units` 锁序，与订单确认事务的 `orders -> pedals -> pedal_units` 后缀一致。
4. 目标为 `maintenance` 或 `retired` 时，在持锁后检查是否存在关联状态为 `confirmed`、`packing`、`shipped`、`delivered` 的 allocation；存在则返回 409，不修改状态或审计。
5. 可用状态的受约束图为：`available -> maintenance|retired`、`maintenance -> available|retired`、`retired -> available`；同状态重复和 `retired -> maintenance` 返回冲突。退役恢复必须是显式动作并留下审计。
6. 写操作需要 append-only `pedal_unit_events`，至少记录 unit、actor、event type、前后状态/serial 和发生时间；该表需要新 migration，但只在第一个写阶段创建。本只读阶段没有 schema 变化，所以绝不创建 migration。

上述锁序保证：若确认先锁定型号并分配，后到的送修/退役会看到活跃 allocation 并拒绝；若送修/退役先提交，后到的确认只会重新选择仍为 `available` 的候选。任何 SQL、唯一约束、审计写入或状态检查失败都回滚整笔事务。

## 8. 测试与验收

TDD 顺序：

1. 后端 route 测试先因缺少 admin inventory endpoint/repository contract 失败；实现权限和 envelope。
2. 新增真实 PostgreSQL integration test，以 `CODEX_ADMIN_INVENTORY_*_20260812` 精确命名 fixture，先因 repository 不存在失败，再实现查询与分组。
3. 前端 API/query/route/component 测试先失败，再实现 API、缓存 key、admin 路由、导航和响应式页面。
4. 聚焦测试转绿后运行两端完整回归。
5. 自行启动隔离后端/前端端口，只关闭自己启动的进程；用隔离浏览器上下文通过 development admin session 验收。
6. 删除测试 fixture，并逐表查询 `CODEX_ADMIN_INVENTORY_*_20260812` 残留为 0；保留用户原有进程和两条既有 session。
7. 完成前运行前后端测试、lint（前端）、类型检查、构建、真实 PostgreSQL integration、`pnpm audit --prod` 与 `git diff --check`，再做独立代码审查并修复所有 Critical/Important。

## 9. 过度设计判断

现有 `route -> repository`、共享 HTTP、TanStack query options 和轻量路由与项目规模匹配，没有发现需要在本阶段重构的过度设计。

当前最明显的过度设计风险是：为 21 台单件提前增加分页/搜索服务、空 service 层、通用表格框架、写接口、维修模型或审计 migration。本设计全部排除；只在第一个真实写操作到来时增加事务、审计和必要 schema。
