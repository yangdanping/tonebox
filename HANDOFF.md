# ToneBox 下一会话交接

> 最近更新：2026-08-12
> 状态：唯一有效 handoff；admin 单件库存只读入口已完成

## 下一会话的最小目标

先重新核对 Git、数据库 migration、运行进程和本文，再只评估“新增实际单件”。在写 API 或创建 migration 前，先明确输入校验、大小写唯一冲突、目录派生库存、失败回滚和同事务审计。完成新增后，再分别评估补录厂家序列号与受约束的状态转换。

不要同时开始支付、退款、承运商、维修工单、库位、多仓、媒体上传或视觉重构。当前库存权威、订单分配事务和订单状态机已经成立，不要重做。

## 当前基线

ToneBox 已跑通单件级双角色租赁履约闭环，并增加 admin 盘点入口：

- customer 使用数据库 session 登录、提交单型号数量 1 的申请并查看订单时间线；
- Vite development 登录页可一键创建租客或运营人员的真实数据库 session，并可返回游客目录；production 继续显示用户名与密码；
- `/auth/dev-login` 只在后端 `NODE_ENV=development` 时存在，使用既有 `neo`/`ydp` 并核验数据库角色，不读取或向前端发送密码；
- `pending` 不占库存，admin 确认时才原子分配一个实际单件；
- `pedal_units` 是库存数量唯一权威，目录 `stockCount` 只由 `available` 单件数量派生；
- allocation 独立记录订单项、实际单件、分配 admin 和时间；归还后保留历史；
- 重叠活跃订单不能分到同一单件，非重叠订单可以复用；
- admin 队列与详情显示 asset tag/serial number；customer 查询不 join 或返回这些内部字段；
- admin 可在 `/admin/inventory` 按型号只读查看全部单件、厂家序列号、状态和目录启用情况；
- admin 只读 API 是 `GET /admin/pedal-units`，包含 inactive 型号，但不返回 customer、订单、shipping 或 allocation；
- 状态主链为 `pending -> confirmed -> packing -> shipped -> delivered -> returned`，另有 `pending -> cancelled`；
- 每次成功订单转换在同一 PostgreSQL 事务中更新状态、新增事件并记录操作 admin。

稳定背景按需阅读：

1. [项目状态](docs/project-status.md)
2. [系统架构](docs/architecture.md)
3. [关键决策](docs/decisions.md)
4. [双角色租赁 Agent 案例](docs/case-studies/dual-role-rental-agent-workflow.md)

本阶段完成型设计与执行计划已从工作树删除，可从 2026-08-12 的前端 Git 历史恢复。

## 单件库存边界

### 已实现的只读阶段

只读入口使用独立 inventory feature，从 `pedal_units` join `pedals` 后按型号分组。它不修改 schema、不加业务锁、不启动写事务，也没有新增 migration。权限由后端 admin middleware 强制，不能依赖前端路由或隐藏字段保护内部数据。

`asset_tag` 和非空 `serial_number` 在 PostgreSQL 中已有 `lower(...)` 唯一索引，因此唯一语义不区分大小写；展示时保留原始大小写。`serial_number IS NULL` 可以重复，空字符串不应被写 API 当成有效序列号。当前只读阶段没有改变这些约束。

### 后续写阶段必须保留的设计

- 新增 `available` 单件会自动提高目录派生库存；新增 `maintenance`/`retired` 单件不会提高库存；
- `available -> maintenance/retired` 会降低目录派生库存，`maintenance/retired -> available` 会提高；
- 已分配给 `confirmed`、`packing`、`shipped`、`delivered` 订单的单件不能直接送修或退役，应返回稳定冲突且不产生部分写入；
- 建议状态图为 `available -> maintenance/retired`、`maintenance -> available/retired`、`retired -> available`；是否允许退役恢复必须在状态写阶段重新确认；
- 写事务按 `pedals -> pedal_units` 取得行锁，与确认事务 `orders -> pedals -> pedal_units` 保持相同后缀；锁定后再检查活跃 allocation；
- 确认事务若与状态写并发，会先后串行在型号锁上，后取得锁的一方必须重新读取单件状态或 allocation，不能相信锁前结果；
- 唯一冲突、非法转换或活跃 allocation 冲突都应整笔回滚；
- 新增、序列号变更和状态变更需要 append-only admin 审计时，应在业务写入的同一事务记录 actor、单件、动作、前后值和时间；不要先创建无人写入的审计空表。

只有写阶段确实需要新 schema（例如审计表）时才新增下一号 migration。不要修改已经应用的 004/005，也不要为了只读或纯 API 校验创建 migration。

## 订单分配事务

确认事务的锁顺序固定为：

1. 订单行；
2. 型号 `pedals` 行，使同型号选择串行化；
3. 按 ID 排序的首个合格 `pedal_units` 行。

合格单件必须为 `available`，且没有 `confirmed`、`packing`、`shipped`、`delivered` 订单在闭区间租期内重叠。插入 allocation、更新订单和写事件处于同一事务；失败全部回滚并返回 `INSUFFICIENT_AVAILABILITY`。

`returned` 不再阻止复用，但 allocation 不删除。当前取消只允许未分配的 `pending -> cancelled`。不要在没有新设计和真实 PostgreSQL 并发测试的情况下改变这些语义。

## 数据库迁移

当前已应用：

```text
001_initial.sql
002_drop_unused_catalog_search_index.sql
003_authentic_product_media.sql
004_unit_inventory_and_allocations.sql
005_remove_legacy_stock_count.sql
```

004/005 已完成从 `pedals.stock_count` 到实际单件的分阶段切换：004 在安全 guard 下创建/回填单件与 allocation，并建立活跃订单 allocation 不变量；005 删除兼容同步和旧数量字段，但保留不变量。当前 schema 中没有 `pedals.stock_count`。

本轮只读入口没有 schema 变化，未创建 006。不要未经证据修改已应用 migration；若旧环境仍停在 003 且已有活跃订单，必须先设计人工单件映射，不能删除 guard 或强行迁移。

## 恢复运行

两个仓库应保持同级目录：

```text
tonebox/
tonebox_server/
```

后端：

```bash
cd ../tonebox_server
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm dev
```

前端：

```bash
cd ../tonebox
pnpm install --frozen-lockfile
VITE_API_BASE_URL=http://127.0.0.1:3001 pnpm dev
```

后端从被 Git 忽略的 `.env.development` 读取 `DATABASE_URL`、`HOST`、`PORT`、`CORS_ORIGIN` 等。不要打印或提交环境值。

2026-08-12 收尾时继续保留用户原有进程：前端监听 `127.0.0.1:5173`，API 监听 `100.107.181.55:3001`。实测 3001 已允许 `http://127.0.0.1:5173` 的 CORS 和 private-network 预检，旧 handoff 中“仍需项目所有者重启才生效”的结论已经失效。后端是用户持有的 `tsx watch`；本轮改源码时 watcher 自动替换了子进程，但 Agent 没有停止父进程或占用 3001。自行启动验收服务仍要使用隔离端口，并只关闭自己启动的进程。

普通浏览器标签共享 cookie。需要同时手测 customer/admin 时，应使用两个隔离浏览器上下文；顺序切换角色时必须先退出。

## 当前验证基线

前端：

```bash
pnpm test       # 25 files / 154 tests
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
```

后端：

```bash
pnpm test              # 124 passed / 22 DB tests skipped by design
pnpm test:integration  # 4 files / 22 tests against PostgreSQL
pnpm build
pnpm audit --prod
```

真实 PostgreSQL 已覆盖迁移竞态与活跃订单不变量、派生目录库存、分配 actor、重叠并发、闭区间端点、所有活跃状态、归还复用、维护单件排除、事务回滚、客户隐私，以及 inventory 对 inactive 型号、三种状态、null/non-null serial、字符串 bigint、ISO 时间戳和稳定单件排序的读取。

2026-08-12 隔离端口真实浏览器验收证明：admin development 登录进入 `/admin/orders`，可导航到 `/admin/inventory` 并看到 9 个型号、21 台单件；390×844 下 document/body/main 的 `scrollWidth` 均为 390；customer 登录进入 `/orders`，直达 admin 单件页只看到“无权访问”；控制台 warning/error 为 0。

验收没有创建临时账号、型号、单件或订单；按约定命名的临时数据逐表复查为 0。浏览器退出后数据库仍保留原有 2 条 session，没有误删用户状态。浅色模式仍缺人工视觉复核。

## 已知限制

- 单件列表当前是只读且一次返回全部 21 台，没有新增、编辑、筛选、分页或状态操作；当前规模下不提前建设这些抽象；
- 没有支付、退款、承运商、真实物流、维修工单、库位、多仓或媒体上传；
- customer 不能主动取消、改期或续租；
- 后端仍没有统一 formatter/lint 脚本；
- 原生日期选择器与浅色模式仍建议由项目所有者做一次五分钟人工冒烟。

## Git 与本地状态

前后端是两个独立本地 Git 仓库，没有 remote。里程碑结束时都只保留 `main` 和单一 worktree。只读阶段的核心提交为前端 `6f72062`、后端 `ad9a458`；设计与计划可从前端 `a1e9911`、`40ba282` 恢复。

前端未跟踪的 `.agents/`、`.superpowers/`、`.vscode/` 属于本地工具配置，必须保留且不要提交。工作树只维护根目录这一份 `HANDOFF.md`；不要新建第二份 handoff。
