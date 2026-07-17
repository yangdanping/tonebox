# ToneBox 稳定化里程碑实施计划

> **执行方式：** 用户已确认按建议顺序连续执行；本计划在当前会话内按测试驱动逐项完成。

**目标：** 修复字符串 ID 契约，移除模拟试听，校正文档，并把前后端长期未提交成果整理为经过完整验证的安全检查点。

**架构边界：** 前端继续使用轻量 URL 路由、TanStack Query 和现有 Hono API。只修复契约与删减粗糙功能，不在本阶段重写产品媒体、引入音频服务或扩大租赁业务范围。

**技术栈：** React 19、TypeScript、TanStack Query、Vitest、Testing Library、Hono、PostgreSQL、pnpm

---

### 任务 1：用测试锁定 64 位 ID

**文件：**

- 修改：`src/App.test.tsx`
- 修改：`src/App.tsx`
- 修改：`src/features/pedals/pedals.types.ts`
- 修改：`src/features/pedals/api.ts`
- 修改：`src/features/pedals/queries.ts`
- 修改：`src/features/pedals/PedalDetailPage.tsx`
- 修改：相关前端测试 fixture

- [ ] 增加 `/pedals/9223372036854775807` 的路由测试，并断言 API 收到完全相同的字符串。
- [ ] 运行聚焦测试，确认旧实现因 `Number(...)` 精度丢失而失败。
- [ ] 把领域 ID、路由 ID、query key 和 API 参数统一为 `string`。
- [ ] 运行聚焦测试，确认测试通过。

### 任务 2：用测试驱动移除模拟试听

**文件：**

- 修改：`src/features/pedals/components.test.tsx`
- 修改：`src/App.test.tsx`
- 修改：`src/features/pedals/PedalDetailPage.tsx`
- 修改：`src/features/pedals/PedalCard.tsx`
- 修改：`src/i18n/translation.ts`
- 删除：`src/features/pedals/ToneLabPreview.tsx`
- 删除：`src/features/pedals/tone-lab.ts`
- 删除：`src/features/pedals/tone-lab.test.ts`

- [ ] 把测试改为要求详情页不存在 Tone Lab 控件，卡片入口显示“查看详情”。
- [ ] 运行聚焦测试，确认旧实现失败。
- [ ] 删除界面、音频模拟逻辑、相关翻译和死代码。
- [ ] 运行聚焦测试，确认测试通过。
- [ ] 搜索 `ToneLab`、`Tone Lab`、`试听`、`View & listen`，确认产品代码没有残留承诺。

### 任务 3：校正项目状态文档

**文件：**

- 修改：`docs/review/01_safe_checkpoint_and_review_map.md`
- 修改：其他仍把试听或旧蓝图写成当前方向的 review 文档
- 新增：本阶段设计与实施计划

- [ ] 更新用户链路、验证数据和 Git 状态描述。
- [ ] 明确当前蓝图只是临时占位，下一阶段允许破坏性视觉重构。
- [ ] 保留历史计划的可追溯性，不把过去完成记录伪装成当前产品决策。

### 任务 4：验证并提交前端检查点

**文件：** 所有本阶段和此前已核查的前端产品文件

- [ ] 运行 `pnpm test -- --run`。
- [ ] 运行 `pnpm lint`。
- [ ] 运行 `pnpm typecheck`。
- [ ] 运行 `pnpm build`。
- [ ] 检查 `git diff --check`、暂存区内容和敏感文件。
- [ ] 排除 `.superpowers/`、编辑器设置和环境变量，形成边界清楚的前端提交。

### 任务 5：验证并提交后端检查点

**目录：** `/Users/yangdanping/Desktop/personal_project/tonebox_server`

- [ ] 确认 CORS 配置支持逗号分隔的多个本地 origin。
- [ ] 运行后端单元测试、集成测试、类型检查和构建。
- [ ] 检查 `git diff --check`、暂存区内容和敏感文件。
- [ ] 把已核查的 API/数据库质量加固与 CORS 修复整理成可审查提交。

### 任务 6：安全暂停复核

- [ ] 检查两个仓库的分支、HEAD、工作区剩余文件和提交记录。
- [ ] 汇总完成内容、验证证据、仍未完成事项和下一阶段推荐入口。
- [ ] 把“真实产品媒体/可授权素材与视觉系统重构”列为下一里程碑第一优先级。
