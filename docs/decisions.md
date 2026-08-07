# ToneBox 关键决策

> 最近更新：2026-08-07
> 本文只保留仍会影响后续开发的决策。实现过程和已完成任务由 Git 历史保存。

## 1. 交易可信度优先于视觉复杂度

**背景：** 项目曾为缺图商品生成 SVG 效果器蓝图，但它无法准确表达不同型号的外壳、比例、旋钮、接口和印刷。

**决定：** 媒体只使用三种明确语义：实际出租单元 `inventory_photo`、同型号 `reference_photo`、可信图片缺失时的 `pending`。

**后果：** 参考图必须有作者、许可证和来源；待补状态不能冒充商品图。旧蓝图几何、模板和交互已删除，不再恢复或继续微调。

## 2. 不提供无法兑现的 Tone Lab 模拟试听

**背景：** 振荡器和参数映射生成的短音频不能代表真实硬件、琴、音箱和演奏环境，容易制造错误产品承诺。

**决定：** 删除 Tone Lab、Web Audio 模拟和相关文案。`audioPreset` 暂时保留为未使用数据，不代表已有试听能力。

**后果：** 只有获得可信、授权清晰且能说明录制条件的真实素材后，才重新设计试听；沉没成本不是保留功能的理由。

## 3. Catalog 使用 TanStack Query 管理服务端状态

**背景：** 目录、筛选、详情、认证和订单都具有缓存、取消、加载与失败状态。

**决定：** 页面通过领域 query options 消费数据，query key 包含实际变量，AbortSignal 传递到共享 HTTP client。客户端路由保持轻量，不引入完整路由框架。

**后果：** server state 不回到手写 `useEffect + loading + error`；如果未来出现 loader、表单 action 或复杂嵌套路由，再重新评估路由框架。

## 4. Hono 保持 feature route 与 repository 边界

**背景：** catalog 是简单只读查询；为了模仿大型项目增加空 controller/service 只会增加认知负担。

**决定：** catalog 使用 `route -> repository`。订单把可测试的日期/金额规则拆成纯函数，把原子写入和锁保留在 PostgreSQL repository 事务中。

**后果：** repository 通过工厂参数注入，route 可以用 mock 测试。只有出现跨多个 repository、外部服务或复杂编排时才增加 service。

## 5. 数据库 BIGINT ID 始终跨边界使用字符串

**背景：** PostgreSQL `bigint` 可超过 JavaScript `Number.MAX_SAFE_INTEGER`。

**决定：** URL、API JSON、领域类型、repository 参数和 TanStack Query key 都使用十进制字符串，并按 PostgreSQL 正 bigint 上限校验。

**后果：** 禁止 `Number(id)`；金额可以格式化为数字，但身份标识不得进行浮点转换。

## 6. 使用数据库 session，而不是前端模拟角色

**背景：** 双角色租赁需要由服务端证明当前用户和权限，不能依赖前端按钮或 localStorage 角色。

**决定：** 登录验证 bcrypt 密码，随机 token 通过 HttpOnly cookie 发送，数据库只保存 SHA-256 hash。CORS 使用精确 origin、credentials 和明确 methods。

**后果：** customer/admin 角色由 middleware 强制执行；前端守卫只改善体验，不承担安全边界。

## 7. Pending 订单不预占库存

**背景：** 当前是单人运营原型，没有自动支付和即时成交。提交时直接占库存会让未处理申请长期锁住商品。

**决定：** customer 提交只创建 `pending` 意向；admin 确认时才锁定 pedal、统计日期重叠并决定是否接受。

**后果：** 两个客户都可能成功提交，但库存不足的后确认订单返回稳定冲突并保持 `pending`。界面必须明确“等待确认期间不占库存”。

## 8. 金额与租期由服务端最终裁定

**背景：** 前端预览可能过期或被篡改。

**决定：** 起止日都计费；前端只做相同规则的即时预览。服务端从数据库读取日租和押金、使用整数分计算，并在订单项中保存价格快照。

**后果：** 所有展示以服务端返回值覆盖预览；未来调价不修改历史订单金额。

## 9. 内部履约状态不等于外部物流能力

**背景：** 一人开发时同时建设资金、承运商、通知和单件库存会放大维护面。订单需要可见的运营进度，但这不要求立即集成外部系统。

**决定：** admin 可以人工推进 `packing`、`shipped`、`delivered`、`returned`，但本阶段不实现支付、退款、运单、实时物流或序列号库存。

**后果：** 这些状态只表示 ToneBox 内部确认的事实，不承诺承运商同步或资金结算。生产开放前仍需重新评估支付安全、CSRF、审计、真实器材分配和隐私。

## 10. Git 历史承担完成型文档归档

**背景：** 多轮 review、handoff、spec 和 plan 超过实际当前文档，旧 Git 状态和废弃方向会误导新 Agent。

**决定：** 工作树保留 README、当前状态、架构、决策、案例、方法论、授权清单，以及至多一份仍有效的根级 `HANDOFF.md`。完成型原文从工作树删除，通过 Git 历史检索。

**后果：** 新阶段结束时原位更新唯一 handoff 和现有权威文档，不再默认新增永久 checkpoint；只有仍影响未来的“为什么”进入本文。

## 11. 履约状态由服务端单向状态机裁定

**背景：** 数据库早已包含多个履约状态，但只放宽请求 enum 会允许跨级、重复或从终态继续转换，前端隐藏按钮也不能构成安全边界。

**决定：** 服务端只接受主链 `pending -> confirmed -> packing -> shipped -> delivered -> returned`，以及分支 `pending -> cancelled`；`returned` 和 `cancelled` 为终态。每次成功转换在同一 PostgreSQL 事务中更新状态、写入事件并记录操作 admin。

**后果：** 不支持的目标值返回 400，合法目标但不适用于当前状态返回 409，错误 code 统一为 `INVALID_ORDER_TRANSITION`。只有确认步骤重新检查库存；前端维护相同转换表仅用于展示合法操作，不能覆盖服务端判断。
