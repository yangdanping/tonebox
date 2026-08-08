# ToneBox 单件库存与订单分配设计

> 日期：2026-08-08
> 状态：已完成现状审计；按用户“无需询问常规实现细节、持续推进”的授权进入实施

## 1. 背景与实证

当前系统只在 `pedals.stock_count` 保存型号总量。订单在 `pending -> confirmed` 时依次锁订单和型号，再按进行中订单的重叠数量判断容量；它能防止总量超卖，但不能说明实际出租的是哪一件器材。

2026-08-08 的只读审计确认：

- 前后端分别位于独立 Git 仓库，均只有本地 `main`，没有 remote；
- 开发数据库已应用 `001_initial.sql` 至 `003_authentic_product_media.sql`；
- 数据库有 9 个型号、`stock_count` 合计 21、0 个订单、0 个 session；
- 前端基线为 21 个测试文件、123 个测试；后端为 108 个快速测试和 12 个真实 PostgreSQL 测试，全部通过；
- 用户已有 `5173` 前端和绑定 `100.107.181.55:3001` 的后端进程，现有前端因此无法访问假定的 `127.0.0.1:3001`；实施和验收必须使用隔离 worktree、端口与数据库；
- 浏览器能覆盖真实登录、订单详情、完整 admin 履约、最终六事件时间线和 390px 视口，但自动化桥接不能驱动原生日期弹层，也不能切换系统浅色偏好。

## 2. 目标与非目标

本阶段交付：

- 每个型号可保存多个有唯一内部标识的真实单件；
- 目录库存只从单件状态派生，不存在长期双权威；
- admin 确认订单时在现有事务中原子分配一件租期无冲突的单件；
- 重叠订单不能使用同一单件，非重叠订单可以复用；
- admin 可见内部资产标签和可选厂家序列号，customer API 不返回这些字段；
- 真实 PostgreSQL 测试覆盖并发选择、回滚、复用、状态不可用和隐私边界；
- 迁移对现有运行进程有明确、可验证的兼容切换顺序。

本阶段不实现支付、承运商、维修工单、多仓/库位、数量大于 1 的订单、改期、确认后取消、单件照片上传或视觉重构。

## 3. 方案比较

### 方案 A：单件表为权威，独立分配表（采用）

`pedal_units` 保存单件身份与可租状态；`order_item_allocations` 保存订单项到单件的事实。`Pedal.stockCount` 继续作为 API 字段，但由 `available` 单件数量实时派生。分配有独立 actor 和时间，归还后仍能保留历史。

代价是需要两个新表、事务查询和迁移切换，但它把库存身份、订单事实和隐私边界分开，最符合当前阶段。

### 方案 B：保留 `stock_count` 并与单件长期双写（不采用）

即使用触发器同步，两个可写表示仍会让维护脚本、恢复和未来功能难以判断哪个是真相。触发器只允许作为运行进程切换期间的短暂兼容层，最终必须删除 `stock_count`。

### 方案 C：直接在 `order_items` 增加 `pedal_unit_id`（不采用）

对当前数量 1 最短，但无法独立记录分配人和分配时间，也把商品/价格快照与后续运营事实混在一起。独立分配表更清晰，且允许同一单件被多个非重叠历史订单复用。

## 4. 库存权威与单件模型

新增 `pedal_units`：

| 字段                                  | 语义                                     |
| ------------------------------------- | ---------------------------------------- |
| `id bigint identity primary key`      | 数据库身份                               |
| `pedal_id bigint not null`            | 所属型号，外键到 `pedals`                |
| `asset_tag text not null`             | ToneBox 内部资产标签，大小写不敏感唯一   |
| `serial_number text null`             | 厂家序列号，非空时大小写不敏感唯一       |
| `status text not null`                | 仅 `available`、`maintenance`、`retired` |
| `created_at / updated_at timestamptz` | 审计时间                                 |

`asset_tag` 是本阶段唯一必填实物标识。`serial_number` 同时建模但允许为空，因为历史库存可能尚未完成厂家序列号盘点。迁移生成 `TB-P000001-U001` 一类可识别的内部标签；它们是需要后续实物核对的内部标签，不向 customer 暴露。

库存定义只有一处：

- 目录 `stockCount` = 对应型号中 `status = 'available'` 的单件数量；
- `availableOnly` = 至少存在一件 `available` 单件；
- 该数量表示物理可租池，不是某个未给定日期的即时余量；具体租期仍在确认事务中判断；
- `maintenance` 与 `retired` 都不能成为新分配候选；本阶段不提供修改这些状态的管理 UI。

现有型号级 `image_url / asset_source = inventory_photo` 仍表示目录型号媒体。单件照片归属和后台上传延后，避免把库存身份扩张成媒体管理项目。

## 5. 分配记录

新增 `order_item_allocations`：

| 字段                                   | 语义                            |
| -------------------------------------- | ------------------------------- |
| `id bigint identity primary key`       | 分配记录身份                    |
| `order_item_id bigint not null unique` | 当前数量 1 订单项只能有一条分配 |
| `pedal_unit_id bigint not null`        | 实际单件，删除受限              |
| `allocated_by_user_id bigint not null` | 执行确认的 admin                |
| `allocated_at timestamptz not null`    | 分配发生时间                    |

同一 `pedal_unit_id` 可以出现在多个历史分配中。租期和生命周期继续由关联的 `orders` 保存，避免在分配表复制日期或状态。

- `pending` 不分配；取消只允许发生在 `pending`，所以当前取消路径没有释放动作；
- `returned` 保留分配记录，但不再参与冲突判断，因此单件可以服务后续非重叠订单；
- 当前状态集合中 `confirmed / packing / shipped / delivered` 占用租期；
- 若未来增加确认后取消或改期，必须在同一锁序下保留原分配历史并重新验证日期；本阶段不提前加入 `released_at` 或改期状态。

## 6. 确认事务与锁顺序

所有涉及订单分配的事务遵循固定顺序：

1. `orders`：`FOR UPDATE` 锁目标订单，读取唯一 `order_items`；
2. `pedals`：`FOR UPDATE` 锁所属型号，串行化同型号的确认和未来单件变更；
3. `pedal_units`：按 `id` 升序选择并 `FOR UPDATE` 锁一件候选；
4. 插入 `order_item_allocations`；
5. 更新订单状态并写 admin actor 事件；
6. 在提交前重新读取 admin 订单详情。

候选必须同时满足：

- 型号 active；
- 单件 `status = 'available'`；
- 不存在同一单件的分配，其订单状态属于占用集合，且闭区间 `daterange(..., '[]')` 与目标租期重叠。

同型号确认被型号行锁串行化，所以第二个并发事务会在第一个提交后重新执行候选查询。按单件 ID 排序让选择可预测；单件行锁为未来库存修改保留一致锁序。任何候选不足、唯一约束、状态机或事件写入失败都会回滚分配、状态和事件。

型号锁不是库存权威，只是并发互斥点；真实候选与目录数量都来自 `pedal_units`。

## 7. API 与隐私边界

后端仓储使用显式访问范围：

- customer 列表和详情查询不连接/选择资产标签或序列号，返回对象也不包含 `allocatedUnit`；
- admin 队列、admin 详情和转换响应包含 `allocatedUnit: { assetTag, serialNumber } | null`；
- `null` 表示 pending、cancelled，或迁移前没有真实单件记录的历史订单。

customer 继续看到型号快照、金额、租期、物流信息和状态时间线，不看到 `asset_tag`、`serial_number` 或内部单件 ID。前端共享类型把 `allocatedUnit` 设为可选，仅在后端确实返回时渲染；admin 队列和订单详情显示资产标签，序列号存在时再显示。

## 8. 迁移与运行切换

不修改已应用 migration。新增两个前向 migration：

1. `004_unit_inventory_and_allocations.sql`
   - 建表、约束、索引和 `pedal_units` 更新时间触发器；
   - 按每个型号当前 `stock_count` 生成单件；
   - 若存在 `confirmed / packing / shipped / delivered` 订单则主动失败，避免给未知实物臆造分配；当前数据库审计值为 0；
   - 安装仅用于切换窗口的触发器，使单件增删/状态变化同步旧 `pedals.stock_count`，旧用户进程仍可读。
2. `005_remove_legacy_stock_count.sql`
   - 新代码切换并通过健康检查后，删除兼容触发器/函数和 `pedals.stock_count`；
   - 最终 schema 只以 `pedal_units` 为库存权威。

新环境正常运行 `pnpm db:migrate` 会在一个文件一个事务的边界顺序应用两步，最终直接得到单权威 schema。当前有用户后端 watcher 的开发环境在里程碑收口时先单独应用 004，再 fast-forward 后端并确认新代码健康，最后由迁移器应用 005，避免关闭或覆盖用户进程。

Seed 把每个开发型号的配置数量改为 `unitCount`，只幂等创建确定性的开发单件，不删除操作人员额外录入的单件。集成测试使用精确前缀创建和删除测试型号、单件、订单和分配。

## 9. 测试与验收

TDD 顺序：

1. 先让 PostgreSQL 集成测试因 `pedal_units`/`order_item_allocations` 不存在而失败；
2. 新增 migration 并在精确命名的隔离数据库执行；
3. 先写仓储失败测试，再实现目录派生库存、创建订单可用性和确认分配；
4. 真实 PostgreSQL 证明：重叠并发不会分到同一件、非重叠可复用、maintenance/retired 不被选择、失败事务不留下分配或事件；
5. 路由测试证明 customer 响应没有任何单件字段，admin 响应有资产标签和可选序列号；
6. 前端组件测试先失败，再实现 admin 显示和 customer 不显示；
7. 用隔离端口和真实浏览器跑客户/admin 核心路径，390px 检查无横向溢出；原生日期弹层和系统浅色偏好保留为明确工具证据边界；
8. 清理并查询确认所有 `CODEX_UNIT_*_20260808` 数据为 0。

完成前运行两端全部测试、lint、类型检查、构建、真实数据库集成、生产依赖审计和 `git diff --check`，再做独立只读代码审查并修复 Critical/Important 问题。

## 10. 失败语义和范围控制

- 没有候选单件继续返回现有 `409 INSUFFICIENT_AVAILABILITY`；
- 非法生命周期继续返回 `400/409 INVALID_ORDER_TRANSITION`；
- 唯一约束或未知数据库错误进入全局 `500`，且事务回滚；
- migration guard 失败时停止部署并要求先人工登记进行中订单的实际单件，不自动猜测；
- 本设计不改变 `pending` 不预占库存、不新增支付/物流/维修/仓库能力，也不重构现有视觉系统。
