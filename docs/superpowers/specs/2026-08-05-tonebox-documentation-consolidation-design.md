# ToneBox 文档强收敛设计

## 目标

把前后端仓库中分散的 review、handoff、学习笔记、已完成设计和实施计划收敛为少量当前权威文档，让项目恢复、面试复盘和后续开发都能从明确入口开始。

Git 历史承担历史归档职责。工作树不再保存已经完成、被替代或描述旧 Git 状态的整篇文档。

## 最终信息架构

前端主仓库保留：

- `README.md`：项目价值、快速启动、仓库关系和文档入口；
- `docs/project-status.md`：当前能力、验证边界、未完成内容和下一步；
- `docs/architecture.md`：前端、Hono、PostgreSQL、认证、订单和库存数据流；
- `docs/decisions.md`：仍然有效的产品与技术取舍，以及明确废弃的方向；
- `docs/case-studies/dual-role-rental-agent-workflow.md`：双角色租赁阶段的 Agent 协作案例；
- `docs/agent-collaboration-methodology.md`：跨项目可复用的个人方法论；
- `docs/product-media-attribution.md`：媒体授权、来源和维护规则。

后端仓库保留一份自包含的 `README.md`，用于独立启动、迁移、Seed、API、测试和安全边界。跨前后端的产品状态、架构和案例统一由前端主仓库维护。

## 内容边界

### README

只负责快速理解和五分钟内启动，不复制完整架构、阶段复盘或历史提交列表。

### Project status

只回答“现在能做什么、证据到哪里、还没做什么、接下来做什么”。测试数字标注检查日期，不把它冒充永久事实。

### Architecture

记录相对稳定的模块边界、请求路径、API、session、订单事务和库存语义。原有 React Query、Hono 和 Koa 对照学习文档中仍准确的部分在这里提炼，不保留逐文件教程。

### Decisions

记录为什么采用真实媒体、为什么移除 Tone Lab 和生成蓝图、为什么 pending 不预占库存、为什么保持轻量 route/repository 边界。旧设计的实现步骤不进入本文。

### Case study

保留一次完整 Agent 协作的事实链：恢复上下文、选方向、设计、计划、测试驱动、小提交、数据库并发、浏览器验收、工具限制和清理。它服务于复盘与面试，不充当当前项目状态。

### Methodology and attribution

方法论保留跨项目经验，但修复对将被删除文件的引用；授权清单保持具体来源和许可证信息，不与产品决策混写。

## 删除范围

前端删除：

- `docs/review/` 下全部阶段快照和教程；
- `docs/superpowers/specs/` 下全部完成型设计，包括本设计在实施提交中的工作树副本；
- `docs/superpowers/plans/` 下全部完成型实施计划；
- 被 `.gitignore` 忽略的 `handoff-tonebox-pedal-visual-assets.md`。

后端删除：

- `handoff-tonebox-catalog-db-api.md`；
- `docs/hono-demo-to-tonebox.md`；
- `docs/superpowers/plans/2026-07-11-tonebox-quality-hardening.md`。

被 Git 跟踪的删除均可从历史恢复。未跟踪的前端 handoff 在删除前把仍有效的“拒绝虚构蓝图、优先真实媒体”结论写入 `docs/decisions.md`；其全文删除后不提供工作树恢复副本。

## 验证

- 前端 README 能链接到每一份保留文档；
- 后端 README 在单独打开仓库时也能完成启动和测试；
- `rg` 不再找到对删除路径的引用；
- Markdown 通过 Prettier；
- 启动、测试、迁移与审计命令和当前 `package.json` 一致；
- 媒体授权条目和关键业务决策无丢失；
- `.agents/`、`.superpowers/`、`.vscode/` 不被添加或删除；
- 两个仓库分别提交，后端源码不因文档收敛发生变化。
