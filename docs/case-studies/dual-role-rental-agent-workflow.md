# 双角色租赁闭环：一次 Agent 协作案例

> 项目：ToneBox
> 阶段日期：2026-08-05
> 角色：一名项目所有者 + Codex Agent

## 案例摘要

项目在完成目录、媒体和视觉迭代后暂停了数日。恢复时，真正的产品断点不是继续美化卡片，而是用户仍无法申请租赁。本阶段把模糊的“继续做项目”收敛为一个可验证目标：customer 提交申请，admin 确认或取消，customer 看到状态变化。

最终交付覆盖真实数据库 session、订单价格快照、角色路由、customer 页面、admin 队列以及重叠日期的并发库存保护。

## 约束

- 开发者只有一人，需要用两个角色模拟业务；
- 前端和后端是两个独立 Git 仓库；
- 已有依赖升级和本机未跟踪目录不能被覆盖；
- 不扩张到支付、物流轨迹、通知或序列号库存；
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

## 关键提交

### Frontend

- `3de43e6 fix(catalog): stabilize upgraded interface`
- `1963c06 refactor(app): establish HTTP and route contracts`
- `9d518cd feat(auth): add role-aware account flow`
- `29a310b feat(orders): add customer rental workflow`
- `4ef36c5 feat(orders): add admin decision queue`
- `2a50e0e docs: record dual-role rental checkpoint`

### Backend

- `536cfe1 chore: update package manager pin`
- `7437765 feat(auth): add database session login`
- `4487f4d feat(orders): define rental calculation rules`
- `0401372 feat(orders): add customer rental requests`
- `1c3b01b feat(orders): add admin availability decisions`

这些提交保留了设计、实现和验证的先后关系。工作树中的详细阶段文档后来被收敛，原文仍可通过这些提交附近的 Git 历史恢复。

## 验收证据

阶段结束时：

- 前端 20 个测试文件、106 项测试通过；
- 后端 93 项快速测试通过；
- 2 个 PostgreSQL 集成文件、10 项数据库测试通过；
- 两端类型检查、前端 lint、生产构建与生产依赖审计通过；
- 真实订单显示 3 天、租金 ¥135、押金 ¥600、合计 ¥735；
- admin 确认后 customer 时间线包含两条正确事件；
- 临时数据清理完成。

测试数字是 2026-08-05 的阶段证据，不应替代后续重新运行。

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
