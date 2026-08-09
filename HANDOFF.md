# ToneBox 下一会话交接

> 最近更新：2026-08-09
> 状态：唯一有效 handoff；“单件库存与订单分配”及开发角色登录入口已完成

## 下一会话的最小目标

先核对 Git、数据库 migration、运行进程和本文，再为“单件库存运营入口”写简短设计。建议先做 admin 只读单件列表，然后只增加三类必要变更：新增实际单件、补录厂家序列号、在 `available`、`maintenance`、`retired` 间执行受约束的状态转换。

不要同时开始支付、退款、承运商、维修工单、库位、多仓调度、媒体上传或视觉重构。当前分配事务已经成立，下一阶段应补运营入口，不要重做库存权威和订单状态机。

## 当前基线

ToneBox 已跑通单件级双角色租赁履约闭环：

- customer 使用数据库 session 登录、提交单型号数量 1 的申请并查看订单时间线；
- Vite development 登录页可一键创建租客或运营人员的真实数据库 session，并可返回游客目录；production 继续显示用户名/密码表单；
- `pending` 不占库存，admin 确认时才原子分配一个实际单件；
- `pedal_units` 是库存唯一权威，目录 `stockCount` 由 `available` 单件数量派生；
- 每个单件有必填唯一 asset tag、可选唯一 serial number，以及 `available`、`maintenance`、`retired` 状态；
- allocation 独立记录订单项、实际单件、分配 admin 和时间；归还后保留历史；
- 重叠活跃订单不能分到同一单件，非重叠订单可以复用；
- admin 队列与详情显示 asset tag/serial number；customer 查询不 join 或返回这些内部字段；
- 状态主链为 `pending -> confirmed -> packing -> shipped -> delivered -> returned`，另有 `pending -> cancelled`；
- 每次成功转换在同一 PostgreSQL 事务中更新状态、新增事件并记录操作 admin。

稳定背景按需阅读：

1. [项目状态](docs/project-status.md)
2. [系统架构](docs/architecture.md)
3. [关键决策](docs/decisions.md)
4. [双角色租赁 Agent 案例](docs/case-studies/dual-role-rental-agent-workflow.md)

本阶段完成型设计与执行计划已经从工作树删除，可从 2026-08-08 的前端 Git 历史恢复。

## 库存与事务边界

确认事务的锁顺序固定为：

1. 订单行；
2. 型号 `pedals` 行，使同型号选择串行化；
3. 按 ID 排序的首个合格 `pedal_units` 行。

合格单件必须为 `available`，且没有 `confirmed`、`packing`、`shipped`、`delivered` 订单在闭区间租期内重叠。插入 allocation、更新订单和写事件处于同一事务；失败全部回滚并返回 `INSUFFICIENT_AVAILABILITY`。

`returned` 不再阻止复用，但 allocation 不删除。当前取消只允许未分配的 `pending -> cancelled`。不要在没有新设计和真实 PostgreSQL 并发测试的情况下改变这些语义。

## 数据库迁移

新增 migration：

```text
004_unit_inventory_and_allocations.sql
005_remove_legacy_stock_count.sql
```

004 先取得 `orders` 的 `EXCLUSIVE` 表锁，再在存在 `confirmed`、`packing`、`shipped`、`delivered` 订单时主动拒绝，避免并发窗口与伪造历史单件映射；否则按旧数量回填确定性 asset tag、安装短期兼容触发器，并永久要求活跃订单已有 allocation。这个不变量会阻止仍运行的旧后端在兼容窗口确认订单。

实际分阶段命令为：

```bash
pnpm db:migrate --to 004_unit_inventory_and_allocations.sql
# 新后端接管并通过健康/目录检查后
pnpm db:migrate
```

第二条命令只应用 005，删除兼容触发器、函数和 `pedals.stock_count`，但保留活跃订单 allocation 不变量。

004/005 是一次发布中的分阶段切换协议，不是长期双写。如果未来环境仍停在 003 且已有活跃订单，必须先设计人工映射，不能删除 guard 或强行迁移。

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

后端从被 Git 忽略的 `.env.development` 读取 `DATABASE_URL`、`HOST`、`PORT`、`CORS_ORIGIN` 等。前端 API 地址、后端实际监听地址和 CORS origin 必须一致；不要打印或提交环境值。

2026-08-08 收尾时保留了用户原有进程：前端在 `127.0.0.1:5173`，API 在 `100.107.181.55:3001`。前端已指向该 API，但后端预检没有允许 `http://127.0.0.1:5173`，所以直接 API/HTML 烟测通过，现有浏览器目录请求仍会被 CORS 阻断。本轮没有覆盖或重启用户进程；下次恢复先把 `CORS_ORIGIN` 加入实际前端 origin，再由项目所有者重启后端。

开发角色登录只在后端 `NODE_ENV=development` 时工作：`customer`/`admin` 分别解析到既有 `neo`/`ydp`，并验证实际数据库角色；非 development 返回 404。它不读取密码，也不隐式创建账号。若提示 `DEV_ACCOUNT_UNAVAILABLE`，先运行 `pnpm db:seed`；生产凭证登录仍可能需要显式重置历史密码。种子脚本不会重新激活维护/退役单件或删除额外库存。

## 当前验证基线

前端：

```bash
pnpm test       # 22 files / 140 tests
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
```

后端：

```bash
pnpm test              # 121 passed / 20 DB tests skipped by design
pnpm test:integration  # 3 files / 20 tests against PostgreSQL
pnpm build
pnpm audit --prod
```

真实 PostgreSQL 已覆盖迁移竞态与活跃订单不变量、派生目录库存、分配 actor、重叠并发、闭区间端点、所有活跃状态、归还复用、维护单件排除、事务回滚与客户隐私。`--to 004` 与后续 005 的真实 CLI 演练也已通过。

真实浏览器已覆盖 customer 待确认详情、admin 确认分配、队列/详情单件信息、完整履约链、customer 六事件终态和单件信息不泄露。admin 队列与 customer 详情在 390px 下均无横向溢出。

开发角色入口还通过隔离端口真实浏览器覆盖游客、租客 `/orders`、运营人员 `/admin/orders` 和 390×844 响应式布局；生产预览只显示用户名/密码表单，浏览器控制台无 warning/error。本次角色 session 均通过退出删除，数据库复查残留为 0。

浏览器桥接仍不能可靠操作原生 `input[type=date]`，因此日期表单由组件测试覆盖，真实订单由同一临时 customer 的 HTTP session 创建，后续路径走浏览器。浅色模式仍缺人工视觉复核；不要把这两个边界描述成完整浏览器覆盖。

## 下一阶段建议验收

- admin 能按型号查看单件、asset tag、serial number 和状态；
- 新增单件后目录派生库存增加，asset tag/serial 的大小写唯一约束有 API 与数据库测试；
- 活跃分配中的单件不能被直接送修或退役，规则先设计再实现；
- customer API 继续不暴露内部单件字段；
- 所有状态变更有真实 PostgreSQL 集成测试，不只依赖 mock；
- 一次性数据精确命名并在验收后逐表查询为 0。

## Git 与本地状态

前后端是两个独立本地 Git 仓库，没有 remote。里程碑结束时都只保留 `main` 和单一 worktree；若新阶段创建 `codex/*` 分支，验证后 fast-forward 回 `main` 并删除。

前端未跟踪的 `.agents/`、`.superpowers/`、`.vscode/` 属于本地工具配置，不要删除或提交。工作树只维护根目录这一份 `HANDOFF.md`；不要新建第二份 handoff。
