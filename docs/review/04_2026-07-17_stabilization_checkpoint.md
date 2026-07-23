# 04 2026-07-17 稳定化检查点

> 历史检查点：产品媒体现状与“下一里程碑”已由 `05_2026-07-23_authentic_product_media_checkpoint.md` 取代。

## 结论

项目已经从“功能能跑但前后端长期未提交”的状态，整理成可验证、可审查、可安全暂停的本地 Git 检查点。

当前可用链路是：

```txt
目录加载 -> 搜索/类型/音色筛选 -> 只看可租库存 -> 查看效果器详情
```

模拟试听 Tone Lab 已完整移除。现有生成蓝图只保留为缺图时的临时回退，不再视为已验收的产品视觉方向。

## 本轮完成

### 前端

- PostgreSQL `bigint` ID 从 URL、领域类型、TanStack Query key 到 API 请求全程使用字符串。
- 新增大 ID 回归测试，证明 `9223372036854775807` 不再被改写为 `9223372036854776000`。
- 删除 Tone Lab 组件、Web Audio 振荡器、音色参数映射、专属测试和翻译。
- 卡片入口从“查看与试听”改为“查看详情”，耳机图标改为普通方向箭头。
- 保留 `audioPreset` 为未使用的 API 数据字段，本阶段不提前决定未来真实音频方案。
- 历史 review/spec/plan 已标注时效，避免把旧 Tone Lab 和蓝图结论误当成当前决策。

### 后端

- `CORS_ORIGIN` 支持逗号分隔的精确 allowlist，可同时配置 Vite 的 5173 和 5174。
- 未配置来源不会得到 `Access-Control-Allow-Origin`，没有把修复扩大成任意来源通配。
- catalog query/path 使用 Zod 校验，数据库 BIGINT ID 以字符串通过 API/repository 边界。
- 统一业务响应 envelope 和全局错误 JSON，同时保留显式 HTTP status。
- seed 改为仅 development 可运行、从本地环境读取密码且不会覆盖已有密码哈希。
- migration 002 删除无效 catalog 搜索索引，并增加真实 PostgreSQL repository 集成测试。

## 运行与验证证据

| 范围 | 结果 |
| --- | --- |
| 前端测试 | 9 个测试文件、46 条测试通过 |
| 前端 lint | 通过 |
| 前端类型检查 | `tsc --noEmit` 通过 |
| 前端生产构建 | Vite 8.1.5 构建通过 |
| 后端快速测试 | 6 个测试文件通过、1 个集成文件按设计跳过；34 passed / 4 skipped |
| 后端数据库集成测试 | 4 条全部通过 |
| 后端类型检查 | `tsc --noEmit` 通过 |
| 真实浏览器 | `http://localhost:5174` 加载 7 个效果器，RV-6 详情可进入且无试听入口 |
| 运行态 CORS | 5173、5174 精确放行；未配置来源不放行 |
| 数据库只读核对 | users=2、pedal types=5、tone tags=8、pedals=7、migrations=2 |
| 索引核对 | migration 002 已应用；无效 `pedals_catalog_search_idx` 已不存在 |

## shadcn 状态

- 当前依赖是 `shadcn ^4.13.0`、`@base-ui/react ^1.6.0`。
- `components.json` 使用 `base-nova`，现有 Button 已直接导入 Base UI primitive。
- 项目已经处于新版 Base UI 路径，没有发现需要执行的 Radix-to-Base-UI 迁移。
- 本轮没有为了“追更新”重生成已有组件，避免覆盖项目样式和用户改动。

## Git 检查点

前端仓库：

- 分支：`codex/rentable-catalog-availability`
- 本检查点文档提交完成后，相对 `main` 领先 8 个本地提交。
- 本轮主体提交：
  - `357829c docs: define stabilization milestone`
  - `b7bb394 feat(catalog): stabilize rentable pedal browsing`
- 剩余未跟踪：`.superpowers/` 临时设计预览、`.vscode/` 本机编辑器配置；二者有意不提交。

后端仓库：

- 分支：`codex/tonebox-quality-hardening`
- 相对 `main` 领先 1 个本地提交。
- 本轮提交：`9dff4b6 feat(api): harden catalog contracts and CORS`
- 工作区无剩余改动。

两个仓库都没有配置 remote，所以这些是本地安全检查点，尚未 push 或创建 PR。

本机 `handoff-tonebox-pedal-visual-assets.md` 已改写为最新方向，但该文件匹配 `handoff*.md` 忽略规则，不进入前端 Git 提交。

## 视觉现状与下一里程碑

真实 API 当前返回 7 个效果器，其中有真实 `imageUrl` 的数量是 0，`assetSource` 全部是 `generated`。因此用户现在看到的全部是生成蓝图回退；它们无法可信表达 BOSS、MXR、Strymon、Big Muff 等不同硬件的真实机身。

下一里程碑第一优先级应是“产品媒体系统破坏性重构”，推荐顺序：

1. 明确图片素材来源、授权、署名和存储策略；
2. 设计主图/备选图/alt/来源/授权信息的数据模型与录入流程；
3. 用一个代表型号完成真实图片的卡片和详情纵向切片；
4. 确认视觉方向后，删除或大幅简化旧蓝图几何、模板和交互脚手架；
5. 没有可信图片时使用明确的中性占位，不冒充真实商品照片。

在这之前，不继续微调旧蓝图，不恢复 Tone Lab，也不扩展 callout 轮播。

## 仍未完成

- 真实或已授权的商品图片资产；
- 产品媒体后台录入和版权元数据；
- 登录、session、购物车、下单、订单事务、库存锁和 admin 写操作；
- 真实音频素材与可信试听产品方案；
- remote、push 和 PR。
