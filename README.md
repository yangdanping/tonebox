# ToneBox

ToneBox 是一个吉他效果器租赁原型。它由 React 前端和 Hono + PostgreSQL 后端组成，当前重点不是模拟音色或支付，而是用可信的商品信息跑通客户申请、运营履约与客户追踪闭环。

## 当前里程碑

当前已经可以：

- 浏览、搜索和筛选可租效果器；
- 区分实物图、型号参考图和照片待补；
- 开发环境可一键以租客或运营人员身份进入，生产构建保留用户名/密码登录；
- 两种入口都使用服务端数据库 session，不在前端模拟角色；
- 由 customer 提交单效果器租赁申请并查看订单时间线；
- 由 admin 按状态查看队列，确认或取消申请，并依次推进备货、发货、送达和归还；
- 以可追踪单件作为库存权威，在确认事务中原子分配一个实际单元；
- 由 admin 查看分配单件的内部资产标签和可选厂家序列号，同时不向 customer 暴露这些内部信息；
- 由 admin 在 `/admin/inventory` 按型号只读核对全部实际单件、厂家序列号、状态和目录启用情况；
- 用真实 PostgreSQL 行锁和日期重叠检查避免并发超租，并允许非重叠订单复用同一单件。

支付、物流轨迹、单件新增/编辑/状态操作、维修流程和生产部署不在当前里程碑中。准确状态见[项目状态](docs/project-status.md)。

## 快速启动

前置条件：Node.js、pnpm、PostgreSQL，以及与本仓库同级的 `tonebox_server` 后端仓库。

先启动后端：

```bash
cd ../tonebox_server
pnpm install
pnpm db:migrate
pnpm dev
```

后端从被 Git 忽略的 `.env.development` 读取配置。首次需要种子账号时，再配置 `NODE_ENV=development` 和 `SEED_USER_PASSWORD` 后运行 `pnpm db:seed`；不要把真实环境文件提交到仓库。

在 Vite 开发模式打开 `/login`，可以直接选择“租客”或“运营人员”；这个入口只查找既有的 `neo`/`ydp` 种子用户并创建普通 session，不读取或向浏览器发送种子密码。生产构建仍显示用户名与密码表单。

再启动前端：

```bash
pnpm install
VITE_API_BASE_URL=http://127.0.0.1:3001 pnpm dev
```

如果端口或主机名不同，前端的 `VITE_API_BASE_URL` 和后端的 `CORS_ORIGIN` 必须使用实际地址。

## 两个仓库

```text
tonebox/         React 19、TanStack Query、Vite、Tailwind CSS
tonebox_server/  Hono、Zod、PostgreSQL、session 与订单事务
```

跨仓库的产品状态、架构、决策和 Agent 案例统一放在本仓库；后端仓库的 README 保持独立启动所需的最小信息。

## 文档入口

- [下一会话交接](HANDOFF.md)：恢复环境、人工冒烟和下一候选里程碑
- [项目状态](docs/project-status.md)：现在能做什么、验证到哪里、下一步是什么
- [系统架构](docs/architecture.md)：前端、API、session、订单和库存数据流
- [关键决策](docs/decisions.md)：保留与废弃方向背后的原因
- [双角色租赁 Agent 案例](docs/case-studies/dual-role-rental-agent-workflow.md)：一次完整协作和纠错过程
- [个人 Agent 协作方法论](docs/agent-collaboration-methodology.md)：可复用流程与面试回答
- [产品媒体授权清单](docs/product-media-attribution.md)：图片来源、许可证和维护规则

工作树只保留一份当前 `HANDOFF.md`。已完成的 review、历史 handoff、spec 和 plan 需要通过 Git 历史追溯。

## 验证

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
```

涉及数据库、session 或库存事务时，还应在后端运行 `pnpm test:integration`。
