# 双角色租赁闭环：一次 Agent 协作案例

> 项目：ToneBox
> 阶段日期：2026-08-05 至 2026-08-12
> 角色：一名项目所有者 + Codex Agent

## 案例摘要

项目在完成目录、媒体和视觉迭代后暂停了数日。恢复时，真正的产品断点不是继续美化卡片，而是用户仍无法申请租赁。本阶段把模糊的“继续做项目”收敛为一个可验证目标：customer 提交申请，admin 确认或取消，customer 看到状态变化。

最终交付覆盖真实数据库 session、订单价格快照、角色路由、customer 页面、admin 履约队列、完整单向状态机，以及可追踪单件的并发分配与客户隐私边界。

## 约束

- 开发者只有一人，需要用两个角色模拟业务；
- 前端和后端是两个独立 Git 仓库；
- 已有依赖升级和本机未跟踪目录不能被覆盖；
- 不扩张到支付、物流轨迹、通知或库存运营写入；
- 关键路径必须有真实 PostgreSQL 和浏览器证据，不能只依赖 mock；
- 完成一个可验收阶段后安全暂停并留痕。

## 协作过程

### 1. 恢复事实

Agent 先读取 Git 状态、最近提交、现有设计、依赖、测试和运行页面，识别出：目录完成度已经较高，但详情后没有业务动作；数据库已有 admin/customer 种子用户和订单表结构。

### 2. 选择主线

比较继续视觉优化、做完整交易系统和做最小双角色闭环后，选择第三种。关键范围被固定为：真实 session、单型号订单、inclusive dates、admin 确认/取消、确认时库存检查。

### 3. 先设计与计划

设计先决定行为和非目标，计划再按共享 HTTP、认证、订单规则、customer API/UI、admin API/UI、真实验收拆分。前后端保持独立提交，使任何阶段都能回滚。

### 4. 以失败测试约束实现

每个边界先出现可解释的红灯：缺少路由、缺少 schema、错误角色、非法日期、无库存、API contract 不匹配。实现只修复当前红灯，再运行聚焦测试和完整回归。

### 5. 把并发交给数据库证明

Agent 创建一个测试 pedal，库存为 1，并生成两笔日期重叠的 `pending` 订单。两个独立事务同时确认，最终严格一笔成功、一笔 `INSUFFICIENT_AVAILABILITY`，且只产生一条确认事件。这比组件 fixture 更能说明库存策略成立。

### 6. 用浏览器走角色切换

临时 customer 创建订单后，浏览器查看 pending 列表；退出并登录临时 admin，确认队列中的申请；再切回 customer，验证 confirmed 状态和“申请已提交 / 申请已确认”时间线。

浏览器桥接无法向原生日期输入注入值。Agent 没有把它包装成完整 UI 下单成功，而是拆分证据：组件测试覆盖日期表单，真实 HTTP 请求覆盖订单写入，浏览器覆盖双方列表、决策和时间线，并把人工日期选择器冒烟列为残留验证。

### 7. 清理临时状态

验收账号、session 和订单只服务于本轮测试。结束后删除临时数据，并通过查询确认临时用户数量为 0；已有 `neo/ydp` 未修改，Agent 启动的服务也被关闭。

### 8. 在下一轮扩展同一条主线

数日后恢复项目时，没有重开视觉或支付方向，而是沿用 handoff 中已经排好优先级的“订单履约生命周期”。Agent 先把七种状态、合法边、400/409 错误语义、事件 actor 和库存检查边界写成临时设计与计划，再从后端纯状态机和 PostgreSQL 集成测试开始实现。

前端随后增加七种状态队列和只显示合法下一步的操作表，customer 时间线补齐中英文事件。真实浏览器最终走通 `pending -> confirmed -> packing -> shipped -> delivered -> returned`，数据库证明五条履约事件都由 admin 创建，390px 页面没有横向溢出。

阶段结束时，设计和计划的稳定结论被合并进架构、决策、状态和唯一 handoff，完成型原文从工作树删除。这验证了“临时执行材料进入 Git 历史、当前事实只保留一个权威来源”的文档预算方法。

### 9. 从型号数量升级为实际单件分配

下一阶段先审计 `stock_count`、订单表、运行进程和真实数据库，没有直接创建 migration。设计把 `pedal_units` 定为唯一库存权威，把内部 asset tag、可选 serial number、最小状态集合、独立 allocation、客户不可见字段和固定锁顺序一次写清。

实现仍从失败测试开始。PostgreSQL 集成测试证明：重叠并发确认只成功一笔、非重叠订单能复用同一单件、维护中单件不参与选择、失败事务不留下分配。独立审查发现迁移 guard 与旧 watcher 之间仍有竞态，随后用失败的真实 PostgreSQL 测试复现，再通过表锁、活跃订单 allocation 不变量和可指定目标的 runner 修复。

真实浏览器随后显示由两个 `available` 单件派生出的“2 件可租”。admin 确认后在队列和详情看到具体 asset tag 与厂家序列号，并继续走完整履约链；customer 在确认前后和归还后都看不到内部单件信息。数据库同时证明分配 actor、六条事件和未误占的第二台单件。临时订单、事件、分配、session、账号、型号和单件最终逐表清零。

### 10. 先建立只读运营边界

进入“单件库存运营入口”时，Agent 没有直接创建写 API 或 migration，而是先重新核对 Git、004/005、真实 PostgreSQL、21 台现有单件和用户进程。审计还纠正了旧 handoff：保留的 3001 watcher 已经加载新 CORS 配置，不再需要项目所有者为此专门重启。

本阶段只增加独立 admin-only 查询与 `/admin/inventory`。它包含 inactive 型号和全部单件状态，但从不 join 用户、订单、shipping 或 allocation；customer catalog/orders 的类型和查询完全不变。由于没有 schema 变化，没有创建 006，也没有提前创建审计空表、分页、筛选或通用库存 service。

测试从 404/501/未实现 repository 的红灯开始。真实 PostgreSQL fixture 证明分组、排序、三种状态、空/非空序列号、字符串 bigint 和 ISO 时间；浏览器证明 admin 能看到 9 个型号与 21 台单件、customer 无权访问、390px 无横向溢出且控制台干净。Agent 使用隔离端口，只关闭自己启动的服务；精确临时数据复查为 0，原有 session 未误删。

## 关键提交

### Frontend

- `3de43e6 fix(catalog): stabilize upgraded interface`
- `1963c06 refactor(app): establish HTTP and route contracts`
- `9d518cd feat(auth): add role-aware account flow`
- `29a310b feat(orders): add customer rental workflow`
- `4ef36c5 feat(orders): add admin decision queue`
- `2a50e0e docs: record dual-role rental checkpoint`
- `6df9b0e feat(orders): define admin fulfillment actions`
- `d853264 feat(orders): manage fulfillment queues`
- `e8465ef feat(orders): localize fulfillment timeline`
- `c57bf43 feat(orders): display allocated units to admins`
- `6f72062 feat(inventory): add admin unit catalog`

### Backend

- `536cfe1 chore: update package manager pin`
- `7437765 feat(auth): add database session login`
- `4487f4d feat(orders): define rental calculation rules`
- `0401372 feat(orders): add customer rental requests`
- `1c3b01b feat(orders): add admin availability decisions`
- `22faee8 feat(orders): define fulfillment state machine`
- `49f99e4 feat(orders): persist fulfillment transitions`
- `e1c5fdf feat(inventory): model physical pedal units`
- `50aab4d feat(orders): allocate physical units`
- `ad9a458 feat(inventory): expose admin unit list`

这些提交保留了设计、实现和验证的先后关系。工作树中的详细阶段文档后来被收敛，原文仍可通过这些提交附近的 Git 历史恢复。

## 验收证据

初始闭环在 2026-08-05 结束时：

- 前端 20 个测试文件、106 项测试通过；
- 后端 93 项快速测试通过；
- 2 个 PostgreSQL 集成文件、10 项数据库测试通过；
- 两端类型检查、前端 lint、生产构建与生产依赖审计通过；
- 真实订单显示 3 天、租金 ¥135、押金 ¥600、合计 ¥735；
- admin 确认后 customer 时间线包含两条正确事件；
- 临时数据清理完成。

测试数字是 2026-08-05 的阶段证据，不应替代后续重新运行。

履约生命周期在 2026-08-07 结束时：

- 前端 21 个测试文件、123 项测试通过；
- 后端 108 项快速测试和 12 项真实 PostgreSQL 集成测试通过；
- 两端类型检查、前端 lint、生产构建与生产依赖审计通过；
- 浏览器与数据库共同证明六状态主链、事件 actor、客户时间线和 390px 响应式布局；
- 一次性订单和账号清理后残留为 0。

单件库存与分配在 2026-08-08 结束时：

- 前端 21 个测试文件、125 项测试通过；
- 后端 113 项快速测试和 20 项真实 PostgreSQL 集成测试通过；
- 真实数据库覆盖单件派生库存、并发分配、非重叠复用、维护状态和回滚；
- 浏览器与数据库共同证明 admin 单件可见、customer 单件不可见、完整履约链和 390px 无溢出；
- 迁移 guard 无半迁移残留，所有一次性验收数据逐表查询为 0。

单件库存只读运营入口在 2026-08-12 结束时：

- 前端 25 个测试文件、154 项测试通过；后端 124 项快速测试和 22 项真实 PostgreSQL 集成测试通过；
- 两端生产构建、前端 lint/typecheck 和生产依赖审计通过；
- admin 浏览器看到 9 个型号、21 台单件，customer 权限拒绝成立，390px 无横向溢出，控制台无 warning/error；
- 没有新增 migration，临时型号、单件和订单残留均为 0，原有 2 条 session 保留。

## 有效做法

- 先恢复事实，再选择方向；
- 产品目标、非目标和停止条件先于代码；
- contract、组件、route、数据库、浏览器分层取证；
- mock 保护接口，真实数据库保护事务语义；
- 前后端小提交，避免两个仓库相互污染；
- 工具受限时缩小结论，而不是伪造完成；
- 临时数据有创建、使用、清理和清理后查询。

## 可以改进

- 浏览器验收前先探测原生控件的自动化能力；
- 把核心业务验收和浅色/移动端视觉矩阵拆成两个检查表；
- 让文档有明确预算：设计和计划用于执行，完成后将稳定结论提炼到权威文档，原文交给 Git；
- 后端仍缺少统一 formatter/lint 脚本，后续应单独评估，而不是混进业务功能。

## 面试表达

### 30 秒版本

> 我没有把 Agent 当成一次性代码生成器，而是先让它恢复项目事实，再和我一起收敛目标、写设计和计划。实现时用测试约束每个边界，最后同时检查组件、API、真实 PostgreSQL 并发和浏览器角色流程。遇到日期控件无法自动化时，我明确拆分证据，没有把替代验证冒充完整 UI 验收。前后端用小提交留痕，阶段完成后再把文档收敛成当前状态、架构、决策和案例。

### 深挖问题

如果被问“Agent 具体解决了什么”，可以展开：

1. 从长期暂停和依赖升级后的仓库恢复事实；
2. 发现视觉完善但业务链路中断的产品问题；
3. 把角色、订单、金额、库存和错误语义写成可执行 contract；
4. 用 PostgreSQL 行锁和并发集成测试证明不会超租；
5. 在工具限制下诚实界定证据，并清理临时测试数据。

当前项目事实见[项目状态](../project-status.md)，稳定技术边界见[系统架构](../architecture.md)，通用流程见[个人 Agent 协作方法论](../agent-collaboration-methodology.md)。
