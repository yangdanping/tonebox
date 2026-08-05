# ToneBox 下一会话交接

> 最近更新：2026-08-05
> 状态：唯一有效 handoff；前后端当前都只保留本地 `main`

## 下一会话的目标

先用真实浏览器完成一次五分钟人工冒烟；基线无误后，进入“订单履约生命周期”设计与实施，让已经确认的订单可以依次进入备货、发货、送达和归还。

不要从视觉重构、支付、物流服务商集成或单件序列号库存开始。

## 当前基线

ToneBox 已经跑通最小双角色租赁闭环：

- customer 使用数据库 session 登录、提交单型号租赁申请并查看订单时间线；
- admin 查看 `pending` 队列并确认或取消；
- 服务端计算权威租金与押金快照；
- admin 确认时通过 PostgreSQL 事务和行锁重新检查日期重叠库存；
- 同型号库存为 1 时，并发确认两笔重叠订单严格只有一笔成功。

当前两个仓库均位于 `main`，没有其他本地分支、远端分支或额外 worktree，也没有配置 Git remote。前端已有未跟踪的 `.agents/`、`.superpowers/`、`.vscode/`，它们属于本地工具配置，不要删除或提交。

权威背景按需阅读：

1. [项目状态](docs/project-status.md)
2. [系统架构](docs/architecture.md)
3. [关键决策](docs/decisions.md)
4. [双角色租赁 Agent 案例](docs/case-studies/dual-role-rental-agent-workflow.md)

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

后端从被 Git 忽略的 `.env.development` 读取 `DATABASE_URL`、`HOST`、`PORT`、`CORS_ORIGIN` 等配置。不要打印或提交实际环境值。

## 先做人工冒烟

1. 使用 customer 登录；
2. 在商品详情中通过原生日期选择器选择有效租期并提交；
3. 检查订单列表、详情、金额和 `pending` 时间线；
4. 退出后以 admin 登录并确认该申请；
5. 切回 customer，确认状态和新增事件；
6. 顺手检查 390px 视口与浅色模式。

浏览器自动化桥接此前无法向原生 `input[type=date]` 注入值。若限制仍存在，只能把组件、HTTP 和浏览器证据分开陈述，不能声称完成了全 UI 自动下单。

如果冒烟发现基线回归，先修复并重新跑完整验证，不要同时开始订单生命周期。

## 推荐的下一里程碑：订单履约生命周期

### 最小范围

- admin 只能按 `confirmed -> packing -> shipped -> delivered -> returned` 单向推进；
- 每次推进在一个事务中同时更新订单状态并新增事件，记录操作 admin；
- admin 页面能查看相关状态订单，并且只展示当前允许的下一步操作；
- customer 订单详情能看到新状态与按时间排序的事件；
- `confirmed`、`packing`、`shipped`、`delivered` 继续占用日期库存；`returned` 和 `cancelled` 不占用；
- 无效、重复或过期状态变更返回稳定的 HTTP status 与错误 code。

### 明确不做

- 支付、退款和押金结算；
- 承运商 API、运单号和实时物流轨迹；
- customer 主动取消、续租或改期；
- 单件器材编号、序列号和成色管理；
- 通知、邮件、短信和生产部署。

### 关键起点

后端：

- `src/features/orders/orders.schemas.ts`
- `src/features/orders/orders.types.ts`
- `src/features/orders/orders.repo.ts`
- `src/features/orders/orders.routes.ts`
- 对应 route、schema 和 PostgreSQL integration 测试

前端：

- `src/features/orders/AdminOrdersPage.tsx`
- `src/features/orders/OrderDetailPage.tsx`
- `src/features/orders/orders.types.ts`
- `src/features/orders/api.ts`
- `src/features/orders/queries.ts`
- 对应组件和 API 测试

数据库状态枚举已经包含 `packing`、`shipped`、`delivered`、`returned`，但当前 transition schema 和 repository 只允许从 `pending` 进入 `confirmed` 或 `cancelled`。下一会话应先设计状态转换表和错误语义，再决定是否泛化 `transitionPendingOrder`；不要直接放宽 Zod enum。

## 实施顺序与停止条件

1. 冒烟确认基线；
2. 写一个简短设计，锁定转换表、事件文案、权限、幂等与错误；
3. 后端从失败的 schema/route/repository/integration 测试开始；
4. 再扩展前端 API、query、admin 操作和 customer 时间线；
5. 用真实 PostgreSQL 跑一次完整状态链；
6. 更新现有状态、架构和决策文档，不新增第二份 handoff；
7. 阶段结束时若创建过临时 `codex/*` 分支，验证后 fast-forward 回 `main` 并删除，使仓库重新只剩 `main`。

遇到以下情况应暂停并重新定范围：

- 需要改变 `pending` 不预占库存的原则；
- 要引入真实物流、支付或单件库存；
- 状态转换需要回退或跨级；
- 需要修改已经应用的 migration，而不是新增 migration；
- 前后端对状态或错误 contract 无法达成一个权威定义。

## 当前验证命令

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

2026-08-05 分支收敛后，前端 106 项测试、后端 93 项快速测试和 10 项 PostgreSQL 集成测试均通过。该数字只是恢复基线，下一会话仍需重新运行。
