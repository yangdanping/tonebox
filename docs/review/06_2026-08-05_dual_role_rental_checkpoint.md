# ToneBox 双角色租赁闭环检查点

> - 日期：2026-08-05
> - 状态：可独立验收，已安全暂停
> - 前端分支：`codex/rentable-catalog-availability`
> - 后端分支：`codex/tonebox-quality-hardening`
> - 设计依据：`docs/superpowers/specs/2026-08-05-tonebox-dual-role-rental-flow-design.md`
> - 实施计划：`docs/superpowers/plans/2026-08-05-tonebox-dual-role-rental-flow.md`

## 本阶段交付结果

ToneBox 现在具备一个使用真实 PostgreSQL 与服务端 session 的最小双角色租赁闭环：

1. 未登录用户可以浏览目录和详情，并从详情进入登录；
2. customer 可以选择租赁日期、填写邮寄信息并提交单效果器申请；
3. 服务端以当时的日租和押金生成价格快照，原子写入订单、订单项和创建事件；
4. customer 可以查看自己的订单列表、金额、邮寄信息和事件时间线；
5. admin 可以查看待确认队列，并确认或取消申请；
6. 确认时服务端在事务中重新计算重叠租期库存，不依赖前端显示的库存；
7. customer 再次查看时可以看到已确认或已取消状态及对应事件。

这标志着项目主线从“可浏览的效果器目录”进入“可完成核心租赁动作的业务原型”。

## 用户路径与角色边界

### Customer

- `GET /auth/me` 恢复 session；
- 商品详情只在 customer 登录且商品有库存时显示申请表单；
- `POST /orders` 创建 `pending` 订单；
- `GET /orders` 只返回当前 customer 的订单；
- `GET /orders/:id` 对 customer 应用所有权范围；越权和不存在统一为 404；
- `/orders` 和 `/orders/:id` 由前端路由守卫保护。

### Admin

- admin 不能创建 customer 租赁申请；
- `GET /admin/orders?status=pending` 返回运营待处理队列；
- `PATCH /admin/orders/:id/status` 只接受 `confirmed` 或 `cancelled`；
- admin 可以查看订单详情，但 customer 不能进入 `/admin/orders`；
- 非法角色、非法参数、库存冲突和重复状态操作分别保留稳定错误语义。

## 订单与库存语义

- 起止日期都计入租期，例如 8 月 6 日到 8 月 8 日为 3 天；
- 前后端金额都用整数分或 PostgreSQL `numeric` 计算，避免浮点累积误差；
- `pending` 只表示客户意向，不预占库存；
- 只有 `confirmed`、`packing`、`shipped`、`delivered` 计入重叠租期占用；
- admin 确认事务先锁定目标订单，再锁定对应 pedal 行；当前所有确认路径遵守同一顺序；
- pedal 行锁将同型号并发确认串行化，随后用闭区间 `daterange(..., '[]')` 检查日期重叠；
- 库存不足返回 `409 INSUFFICIENT_AVAILABILITY`，订单保留为 `pending`；
- 状态更新和 `order_confirmed` / `order_cancelled` 事件在同一事务中提交或回滚。

本阶段用真实数据库构造了 `stock_count = 1`、日期完全重叠的两笔待确认订单，并同时发起确认。结果严格为一笔成功、一笔库存冲突；数据库最终只有一笔 `confirmed` 和一条确认事件。剩余待确认订单随后成功取消。

## 前端可见行为

- 商品详情根据未登录、customer、admin、无库存和认证加载状态显示互斥操作；
- 表单保留服务端失败前的输入，库存变化不会让用户重新填写邮寄信息；
- 日期预览与服务端一致，显示租赁天数、租金、押金和应付合计；
- 我的订单提供 pending/confirmed/cancelled 等中英文状态；
- 订单详情使用有序时间线展示状态事件；
- admin 队列显示客户、产品、租期、应付金额和邮寄摘要；
- 取消前有明确确认，确认成功后订单立即从 pending 队列移除；
- 库存冲突时订单留在页面，并显示中文可恢复错误。

## 本轮验证证据

### Frontend

在 `/Users/yangdanping/Desktop/personal_project/tonebox` 重新运行：

```text
pnpm test          -> 20 个测试文件，106 项测试通过
pnpm lint          -> 退出 0
pnpm typecheck     -> 退出 0
pnpm build         -> Vite 生产构建成功
pnpm audit --prod -> No known vulnerabilities found
git diff --check  -> 退出 0
```

覆盖 HTTP contract、路由解析、session UI、角色守卫、日期与金额预览、customer 下单、订单列表/详情、admin 队列、确认/取消和库存冲突保留。

### Backend

在 `/Users/yangdanping/Desktop/personal_project/tonebox_server` 重新运行：

```text
pnpm test             -> 11 个测试文件通过，93 项快速测试通过；数据库测试按设计跳过
pnpm test:integration -> 2 个测试文件，10 项真实 PostgreSQL 集成测试通过
pnpm build            -> TypeScript 检查成功
pnpm audit --prod     -> No known vulnerabilities found
git diff --check      -> 退出 0
```

真实集成覆盖目录查询、订单原子创建、所有权范围、不可用商品、价格快照、admin 队列、取消以及同型号并发确认。

### 本地真实链路

使用 `127.0.0.1:5174` 前端、`127.0.0.1:3002` API 和当前开发 PostgreSQL，创建了两个一次性验收账号：一个 customer、一个 admin。

实际观察到：

- customer 的订单 10 以 `pending` 创建，3 天租金 ¥135、押金 ¥600、合计 ¥735；
- customer 订单列表显示“等待确认”；
- admin 队列显示 1 笔待处理及正确客户、租期、金额和邮寄摘要；
- 点击“确认租赁”后队列变为 0，并显示“订单已确认”；
- customer 重新登录后看到“已确认”；
- 订单时间线同时包含“租赁申请已提交”和“租赁申请已确认”；
- 浏览器日志没有 ToneBox 应用错误。

浏览器桥接无法向原生 `input[type=date]` 注入值。页面对此正确显示必填错误并阻止提交；为继续验证完整服务端链路，本次创建动作改由同一临时 customer 通过本地 HTTP API 完成，再回到浏览器验收 customer 列表、admin 确认和 customer 时间线。这意味着组件自动化已覆盖表单提交，但仍建议项目所有者用真实鼠标日期选择器补一次人工冒烟。

验收完成后，临时订单、session 和两个临时用户已删除，查询确认临时用户剩余数量为 0；已有 `neo`、`ydp` 和其他业务数据未修改。我启动的 3002/5174 服务也已关闭。

## 提交边界

### Frontend

- `3de43e6 fix(catalog): stabilize upgraded interface`
- `1963c06 refactor(app): establish HTTP and route contracts`
- `9d518cd feat(auth): add role-aware account flow`
- `29a310b feat(orders): add customer rental workflow`
- `4ef36c5 feat(orders): add admin decision queue`

### Backend

- `536cfe1 chore: update package manager pin`
- `7437765 feat(auth): add database session login`
- `4487f4d feat(orders): define rental calculation rules`
- `0401372 feat(orders): add customer rental requests`
- `1c3b01b feat(orders): add admin availability decisions`

前端原有未跟踪目录 `.agents/`、`.superpowers/`、`.vscode/` 未加入任何提交。两个仓库没有混合提交，便于独立回滚和审查。

## 明确未做

- 在线支付、退款、押金结算；
- 物流轨迹与承运商集成；
- 单件序列号级库存和器材成色；
- `packing`、`shipped`、`delivered`、`returned` 的运营操作界面；
- customer 主动取消、改期和续租；
- 通知、邮件、短信；
- 生产环境部署、限流、CSRF 专项加固和审计日志；
- 本检查点没有重新做 390px、浅色模式的人工浏览器视觉遍历。

这些内容不影响当前最小闭环的成立，但在对真实用户或真实资金开放前必须重新评估。

## 推荐下一步

安全暂停后，先由项目所有者使用已有开发账号做一次 5 分钟人工冒烟：用日期选择器真实创建订单，并同时看一遍 390px 与浅色模式。若没有发现体验阻断，再从下面两条中只选一条：

1. **业务状态继续向后推进：** 增加 admin 的备货、发货、送达、归还操作与 customer 时间线；
2. **真实租赁准备：** 引入单件器材编号、实际照片、成色和人工可交付库存管理。

当前不建议先做支付或继续大范围视觉重构。业务状态和实际库存语义仍是更靠近真实租赁的下一处断点。

## Agent 协作复盘

本轮有效的做法：

- 先从 Git、文档、运行结果和数据库种子恢复事实，再选择产品主线；
- 先形成设计和十步实施计划，明确 pending 不预占、确认时检查库存等关键语义；
- 以 contract、组件、路由、真实 PostgreSQL、浏览器五层证据逐步收口；
- 前后端小提交并保持仓库边界，任何阶段都可回滚；
- 遇到生产构建专有 TypeScript 错误、eval 模式失败和原生日期自动化限制时，先说明实际失败范围，再选择不伪造证据的替代验证；
- 使用临时账号和临时订单完成真实验收，并在结束后验证清理结果。

待改进的做法：

- 浏览器验收前应先单独验证原生日期控件是否能被当前工具操作，以减少中途切换；
- 计划中的人工视觉矩阵应与核心业务闭环拆成两个明确检查表，避免“端到端已通过”被误读为所有视觉状态已覆盖；
- 后端仓库缺少统一 formatter/lint 脚本，当前只能依赖 TypeScript、测试和 `git diff --check`，后续可单独评估是否引入。

这个检查点的完成含义是“最小双角色租赁路径有真实证据支撑”，不是“项目已经可以生产上线”。
