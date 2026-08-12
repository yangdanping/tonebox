# ToneBox 当前项目状态

> 最近核对：2026-08-12
> 前端分支：`main`
> 后端分支：`main`

## 一句话状态

ToneBox 已经成为可验收的单件级双角色租赁原型：customer 可以申请并追踪订单，admin 确认时会分配一台实际器材、把订单单向推进到归还，并按型号只读盘点全部实际单件。

开发构建还提供“租客/运营人员”一键角色入口和游客返回路径，方便手动复现双用户流程；生产构建继续使用用户名与密码登录。

## 当前可用路径

### 公共目录

- 目录、搜索、类型和音色筛选；
- 只看有库存商品；
- 目录库存由状态为 `available` 的 `pedal_units` 实时派生，不再维护型号总量字段；
- active 但缺货的商品仍可直接查看详情；
- 产品媒体区分 `inventory_photo`、`reference_photo` 和 `pending`；
- 中文和英文商品、媒体、库存、订单状态与履约事件文案。

### Customer

- development 可一键以租客身份创建真实 HttpOnly session；生产使用数据库账号密码登录；
- 在有库存的商品详情填写租期和邮寄信息；
- 预览包含首尾日期的租赁天数、租金、押金和合计；
- 创建 `pending` 订单；
- 查看自己的订单列表、详情、邮寄信息和完整履约时间线；
- customer 响应不查询也不返回单件内部资产标签、厂家序列号或分配记录。

### Admin

- development 可一键以运营人员身份创建真实 HttpOnly session；生产使用数据库账号密码登录；
- 按 `pending`、`confirmed`、`packing`、`shipped`、`delivered`、`returned`、`cancelled` 查看订单队列；
- 查看客户、商品、租期、金额和邮寄摘要；
- 对每种状态只执行服务端允许的下一步操作；
- 从 `pending` 确认或取消，并把已确认订单依次推进到备货、发货、送达和归还；
- 确认时由服务端原子选择一个状态为 `available` 且租期不冲突的单件，并记录分配 admin 与时间；
- 在运营队列和 admin 订单详情查看分配单件的内部资产标签与可选厂家序列号；
- 从订单工作台进入 `/admin/inventory`，按型号查看全部单件、asset tag、可选厂家序列号、状态和目录启用情况；
- 只读库存 API 包含 inactive 型号但不包含 customer、订单、shipping 或 allocation 信息；
- 库存或状态冲突时回滚分配、状态和事件，保留当前订单并返回稳定错误。

## 2026-08-12 验证证据

### Frontend

- 25 个测试文件、154 项测试通过；
- ESLint、TypeScript 类型检查和 Vite 生产构建通过；
- `pnpm audit --prod` 无已知漏洞。

### Backend

- 124 项快速测试通过，22 项数据库测试在快速套件中按设计跳过；
- 4 个真实 PostgreSQL 集成文件、22 项集成测试通过；
- TypeScript 构建通过；
- `pnpm audit --prod` 无已知漏洞。

### 真实链路

使用精确命名的一次性 customer/admin 账号、型号、单件和真实 PostgreSQL 验证了：

1. customer 订单以 `pending` 创建并显示 3 天、租金 ¥135、押金 ¥600、合计 ¥735；
2. 目录把两个 `available` 单件派生为“2 件可租”；admin 确认时分配按 ID 排序的第一个单件；
3. admin 队列和详情显示该单件的内部资产标签与厂家序列号，数据库记录的分配 actor 为操作 admin；
4. admin 通过真实 UI 完成 `pending -> confirmed -> packing -> shipped -> delivered -> returned`，另一台单件未被误占；
5. customer 在确认前后和归还后都看不到资产标签、厂家序列号或“已分配单件”，最终看到六条中文时间线事件；
6. 390px 的 admin 队列和 customer 详情均满足 `scrollWidth === innerWidth === 390`；
7. 真实 PostgreSQL 集成测试证明重叠并发确认只成功一笔、日期端点相接在四个活跃状态均冲突、归还后可复用、维护中单件不参与分配且失败事务不留 allocation；
8. 一次性订单、事件、分配、session、账号、型号和单件在验收后全部删除，逐表查询残留均为 0。
9. 隔离端口上的真实浏览器证明：游客返回目录，租客进入 `/orders`，运营人员进入 `/admin/orders`；390×844 下角色入口纵向排列且无溢出；生产预览只包含用户名/密码表单；控制台无 warning/error。
10. 新的隔离端口浏览器验收证明：admin 从 `/admin/orders` 导航到 `/admin/inventory` 后看到 9 个型号、21 台单件；390×844 下 document/body/main 的 `scrollWidth` 均为 390，customer 直达只看到“无权访问”，控制台 warning/error 为 0。
11. inventory PostgreSQL 集成测试用精确 fixture 证明 inactive 型号、三种状态、null/non-null serial、字符串 bigint、ISO 时间戳和单件稳定排序；验收后临时型号、单件和订单逐表查询均为 0，原有 2 条 session 未减少。

迁移测试还在旧版 003 schema 上持有一笔正在确认的订单：004 等待旧事务完成，再以 `P0001` 整笔拒绝且不留半迁移对象。另一项测试证明 004 后旧代码不能写出无 allocation 活跃订单，005 删除 `stock_count` 后该不变量仍保留。全新临时数据库也实测 `--to 004` 不会越过目标，随后完整命令只应用 005；数据库删除后残留为 0。

## 已知验证边界

浏览器自动化桥接仍无法向原生 `input[type=date]` 注入值。日期输入、金额预览和表单提交由组件测试覆盖；真实订单创建由同一临时 customer 通过本地 HTTP API 完成，后续 customer/admin 路径均走真实浏览器 UI。

当前浏览器环境只暴露深色系统偏好，本轮没有完成浅色模式人工视觉复核。项目所有者恢复开发时，仍建议用原生日期选择器和浅色模式做一次五分钟人工冒烟。

收尾时保留的用户进程分别监听 `127.0.0.1:5173` 和 `100.107.181.55:3001`。2026-08-12 实测 3001 对 `http://127.0.0.1:5173` 的预检已返回 allow-origin 与 private-network；旧的“仍需项目所有者重启后生效”结论已经失效。后端进程是用户持有的 `tsx watch`，本轮在同一 checkout 写入源码时 watcher 自动重载了子进程，但 Agent 没有停止父进程或占用 3001。

开发角色入口不依赖历史密码哈希，但要求 `neo`/`ydp` 种子账号已经存在且角色分别为 customer/admin；缺失或角色漂移会返回 `DEV_ACCOUNT_UNAVAILABLE`，应运行 `pnpm db:seed` 修复种子元数据。生产用户名/密码登录仍受“seed 不覆盖既有密码哈希”限制，需要时应显式重置开发账号，不要把凭证失败误判为 session 回归。

## 明确未完成

- 在线支付、退款和押金结算；
- 承运商、运单号和实时物流轨迹；
- 单件库存的 admin 新增、补录序列号和状态操作，以及成色、维护工单和库位；
- customer 主动取消、改期和续租；
- 通知、邮件和短信；
- 媒体上传后台、对象存储和自动多尺寸处理；
- 生产部署、限流、CSRF 专项评估和完整审计日志；
- CI 与线上可观测性。

## 推荐下一步

下一条最小主线建议是只增加“新增实际单件”：先定义输入、大小写唯一冲突、目录派生库存、失败回滚和同事务审计，再决定是否需要新 migration。完成后再分别评估补录厂家序列号和受约束的状态转换；仍不要扩张到支付、真实物流、维修工单、库位或复杂仓储。

## Git 与恢复

前后端分别位于独立 Git 仓库，里程碑结束时都只保留本地 `main`，没有远端分支或额外 worktree，也没有配置 Git remote。前端未跟踪的 `.agents/`、`.superpowers/`、`.vscode/` 属于本地工具配置，不要删除或提交。

唯一续作入口是根目录 [HANDOFF](../HANDOFF.md)；已完成阶段的设计、计划和历史 handoff 通过 Git 历史追溯。
