# ToneBox 下一会话交接

> 最近更新：2026-08-07
> 状态：唯一有效 handoff；前后端里程碑结束时都只保留本地 `main`

## 下一会话的目标

先用真实浏览器做一次五分钟人工冒烟，然后为“单件库存与订单分配”写简短设计。当前型号级履约闭环已经完成，下一处产品断点是系统只知道型号总库存，不知道实际出租的是哪一台器材。

不要直接创建 migration，也不要同时开始支付、承运商、维修工单、复杂仓储或新一轮视觉重构。先审计现有库存和订单表，再确定最小数据模型、迁移策略与事务锁顺序。

## 当前基线

ToneBox 已跑通完整双角色租赁履约闭环：

- customer 使用数据库 session 登录、提交单型号租赁申请并查看订单时间线；
- admin 按七种状态查看队列，只能执行服务端允许的下一步；
- 状态主链为 `pending -> confirmed -> packing -> shipped -> delivered -> returned`，另有 `pending -> cancelled`；
- `returned` 与 `cancelled` 是终态，不允许跨级、回退或重复转换；
- 每次成功转换在一个 PostgreSQL 事务中更新状态、新增事件并记录操作 admin；
- 只有确认步骤锁定 pedal 并重新检查日期重叠库存；
- 同型号库存为 1 时，并发确认两笔重叠订单严格只有一笔成功。

权威背景按需阅读：

1. [项目状态](docs/project-status.md)
2. [系统架构](docs/architecture.md)
3. [关键决策](docs/decisions.md)
4. [双角色租赁 Agent 案例](docs/case-studies/dual-role-rental-agent-workflow.md)

已完成的履约设计与实施计划不再常驻工作树，可从前端提交 `87de39e`、`12d7f5e` 附近的 Git 历史恢复。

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

后端从被 Git 忽略的 `.env.development` 读取 `DATABASE_URL`、`HOST`、`PORT`、`CORS_ORIGIN` 等配置。前端 origin 必须出现在 CORS allowlist 中；不要打印或提交实际环境值。

种子脚本不会覆盖既有账号的密码哈希。若 `.env.development` 中的种子口令无法登录历史数据库，应显式重置开发账号或创建可清理的一次性账号，不要先改 session 代码。

## 先做五分钟人工冒烟

1. 使用 customer 登录；
2. 在商品详情中通过原生日期选择器提交一笔未来租期申请；
3. 检查 3 天金额示例：租金 ¥135、押金 ¥600、合计 ¥735；
4. 退出并使用 admin 登录；
5. 把同一订单依次推进为确认、备货、发货、送达、归还；
6. 切回 customer，确认最终状态和六条时间线事件；
7. 顺手检查 390px 视口与浅色模式；
8. 删除人工冒烟订单或明确保留原因。

浏览器自动化桥接仍无法向原生 `input[type=date]` 注入值。本轮因此用组件测试覆盖日期表单、真实 HTTP 覆盖订单创建、浏览器覆盖后续完整履约。人工冒烟要补的是原生日期控件和浅色模式，不必重复伪造一套自动化结论。

## 推荐下一里程碑：单件库存与分配

### 先回答的设计问题

- `pedals.stock_count` 是继续保留、迁移为派生值，还是只作为过渡字段；
- 单件器材使用内部 asset tag、厂家 serial number，还是两者都要；
- 单件状态最少需要哪些值，例如 `available`、`maintenance`、`retired`；
- `pending -> confirmed` 时如何原子选择一个在租期内无冲突的单元；
- 分配记录放在 `order_items` 还是独立 allocation 表；
- 取消、归还和改期未来如何影响分配，历史订单如何保留实际单元；
- `inventory_photo` 应归属于型号还是具体单元。

### 最小验收草案

- 数据库能保存同型号的多个真实单元，并有唯一内部标识；
- admin 确认时在同一事务中分配一个可用单元；
- 两笔重叠订单不能分到同一单元，非重叠订单可以复用；
- 订单详情对 admin 显示分配单元，customer 只显示经过筛选的必要信息；
- 现有目录库存语义有明确迁移路径，不出现两套互相漂移的权威数量；
- 真实 PostgreSQL 集成测试覆盖并发分配和回滚；
- 不要求本阶段同时建设维修流程、仓库库位或实物照片上传后台。

### 关键起点

后端：

- `src/db/migrations/001_initial.sql` 与现有增量 migrations；
- `src/features/pedals/pedals.repo.ts`；
- `src/features/orders/orders.repo.ts`；
- `src/features/orders/orders.repo.integration.test.ts`。

前端：

- `src/features/orders/AdminOrdersPage.tsx`；
- `src/features/orders/OrderDetailPage.tsx`；
- `src/features/pedals/pedals.types.ts`；
- `src/features/orders/orders.types.ts`。

## 停止条件

遇到以下情况应暂停并重新定范围：

- 需要修改已经应用的 migration，而不是新增 migration；
- 型号库存和单件库存要长期同时作为权威值；
- 分配算法需要回退当前 `pending` 不预占库存原则；
- 需求扩张到支付、外部物流、维修工单或多仓调度；
- 要向 customer 暴露不必要的序列号或内部资产信息；
- 前后端和数据库对“可用单元”无法形成一个权威定义。

## 当前验证基线

前端：

```bash
pnpm test       # 21 files / 123 tests
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
```

后端：

```bash
pnpm test              # 108 passed / 12 DB tests skipped by design
pnpm test:integration  # 2 files / 12 tests against PostgreSQL
pnpm build
pnpm audit --prod
```

以上命令在 2026-08-07 重新运行并通过，两端生产依赖审计均无已知漏洞。下一会话仍需按实际改动重新验证。

## Git 与本地状态

前后端是两个独立仓库，没有配置 Git remote。阶段结束时若创建临时 `codex/*` 分支，验证后 fast-forward 回 `main` 并删除，使两个仓库重新只剩 `main`。

前端未跟踪的 `.agents/`、`.superpowers/`、`.vscode/` 属于本地工具配置，不要删除或提交。工作树只保留这一份 `HANDOFF.md`；不要新建第二份 handoff。
