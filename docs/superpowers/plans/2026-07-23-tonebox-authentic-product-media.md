# ToneBox 真实产品媒体重构实施计划

> **执行方式：** 用户已授权在当前会话内自主连续执行，达到安全暂停里程碑后再集中验收。

**目标：** 用三张许可可核验的真实型号参考图建立端到端产品媒体链路，并破坏性移除失真的蓝图回退。

**架构：** PostgreSQL 负责媒体类型和授权完整性；Hono API 原样暴露媒体元数据；React 根据 `pending | reference_photo | inventory_photo` 渲染不同状态。图片文件随前端静态资源发布，后续可只替换 URL 迁移到对象存储。

**技术栈：** PostgreSQL 18、Hono、React 19、TanStack Query、Tailwind CSS 4、shadcn/base-nova、Vitest、Testing Library、pnpm

---

### 任务 1：用后端测试定义媒体契约

**文件：**

- 修改：`../tonebox_server/src/features/pedals/pedals.types.ts`
- 修改：`../tonebox_server/src/features/pedals/pedals.repo.ts`
- 修改：`../tonebox_server/src/features/pedals/pedals.repo.integration.test.ts`
- 新增：`../tonebox_server/src/db/migrations/003_authentic_product_media.sql`
- 修改：`../tonebox_server/src/db/seed.ts`

- [x] 先增加仓库映射测试，要求返回媒体类型与四个授权字段。
- [x] 增加集成测试，要求迁移约束拒绝缺少授权信息的参考图。
- [x] 运行聚焦测试，确认旧实现失败。
- [x] 实现迁移、类型、查询映射和幂等种子数据。
- [x] 运行迁移和种子，确认实际 `tonebox` 数据库得到三张参考图。
- [x] 运行聚焦测试，确认通过。

### 任务 2：用前端测试定义诚实媒体状态

**文件：**

- 修改：`src/features/pedals/pedals.types.ts`
- 修改：`src/features/pedals/components.test.tsx`
- 修改：`src/features/pedals/api.test.ts`
- 修改：相关测试 fixture

- [x] 测试参考图显示“型号参考图”和真实 `<img>`。
- [x] 测试详情页显示作者、许可证和来源链接。
- [x] 测试待补图与加载失败都不渲染旧蓝图。
- [x] 测试实物图显示“实物图”且不要求外部授权。
- [x] 运行聚焦测试，确认旧实现失败。

### 任务 3：提交真实素材与授权清单

**文件：**

- 新增：`public/images/pedals/boss-bd-2-blues-driver.jpg`
- 新增：`public/images/pedals/electro-harmonix-big-muff-pi.jpg`
- 新增：`public/images/pedals/walrus-audio-julia.jpg`
- 新增：`docs/product-media-attribution.md`

- [x] 下载 Wikimedia Commons 提供的 1920 像素版本，不做生成式修改。
- [x] 核对文件可解码、尺寸和大小。
- [x] 为每张图记录文件页、作者、许可证和许可证链接。
- [x] 明确图片是型号参考，不代表实际出租单元成色。

### 任务 4：破坏性替换媒体组件

**文件：**

- 修改：`src/features/pedals/PedalMedia.tsx`
- 新增：`src/features/pedals/PedalMediaPlaceholder.tsx`
- 删除：`src/features/pedals/PedalBlueprint.tsx`
- 删除：`src/features/pedals/PedalVisual.tsx`
- 删除：`src/features/pedals/pedal-blueprint-geometry.ts`
- 删除：`src/features/pedals/pedal-blueprint-templates.ts`
- 删除：`src/features/pedals/pedal-blueprint.test.ts`
- 删除：`src/features/pedals/pedal-visual-config.ts`

- [x] 实现参考图、实物图、待补和加载失败四种可区分状态。
- [x] 从受控 `visualConfig` 读取 `cover | contain`，非法值安全回退。
- [x] 删除蓝图组件、模板推断、几何和旧测试。
- [x] 搜索确认产品代码不再引用 `Blueprint` 或 `blueprintTemplate`。
- [x] 运行聚焦测试，确认通过。

### 任务 5：重做目录卡片与详情媒体体验

**文件：**

- 修改：`src/features/pedals/PedalCard.tsx`
- 修改：`src/features/pedals/PedalDetailPage.tsx`
- 修改：`src/features/pedals/CatalogPage.tsx`
- 修改：`src/i18n/translation.ts`
- 修改：`src/index.css`

- [x] 把页面颜色收敛为中性底色与清晰结构线。
- [x] 移除卡片宽模糊阴影和悬浮位移。
- [x] 在卡片和详情媒体上显示可信的媒体类型标签。
- [x] 在详情页显示作者、许可证、来源和参考图说明。
- [x] 把详情加载反馈改为与最终布局一致的骨架。
- [x] 保持键盘焦点、链接语义、移动布局和减弱动效支持。

### 任务 6：浏览器视觉迭代

**页面：**

- 中文目录，桌面与移动宽度
- English catalog
- BD-2 或 Julia 真实参考图详情
- RV-6 待补图详情
- 人为无效图片 URL 的失败回退（组件测试为主）

- [x] 核对图片裁切、比例、清晰度和文本层级。
- [x] 核对 320px 附近无横向溢出。
- [x] 核对键盘焦点、图片替代文本、对比度和减弱动效。
- [x] 只修复本阶段可见的媒体与目录问题，不扩张新功能。

### 任务 7：完整验证与双仓库提交

- [x] 前端运行 `pnpm test`、`pnpm lint`、`pnpm typecheck`、`pnpm build`。
- [x] 后端运行 `pnpm test`、`pnpm test:integration`、`pnpm build`。
- [x] 检查 `git diff --check`、敏感文件、素材大小和两个工作区状态。
- [x] 分别提交后端媒体契约和前端媒体体验。
- [x] 记录数据库迁移结果、验证证据、剩余无图型号与下一阶段建议。
