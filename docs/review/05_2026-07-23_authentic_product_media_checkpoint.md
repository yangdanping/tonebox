# 05 2026-07-23 真实产品媒体检查点

## 结论

ToneBox 已从“7 个商品全部显示生成蓝图”进入可信的真实产品媒体阶段。当前数据库、API、目录和详情页能区分三种语义：

```txt
inventory_photo 实物图
reference_photo 型号参考图
pending         照片待补
```

本轮没有把型号参考图冒充实际出租单元。参考图带作者、许可证和来源；没有合格图片的商品显示明确待补状态，不再绘制虚构旋钮、外壳或接口。

## 本轮完成

### 数据库与 API

- 新增 migration 003，把旧 `generated | photo | illustration` 收敛为 `pending | reference_photo | inventory_photo`。
- 新增 `image_credit`、`image_license`、`image_license_url`、`image_source_url`。
- `pedals_media_integrity_check` 强制参考图具备图片、替代文本和完整授权元数据；待补状态不能残留图片 URL。
- Hono repository 与 API 返回新增媒体字段。
- 幂等 seed 把 BD-2、Big Muff Pi、Julia 设为 `reference_photo`，另外 4 个型号设为 `pending`。
- migration 003 和 seed 已实际运行在本机 `tonebox` 数据库。

### 真实素材与授权

- 新增 Boss BD-2 Blues Driver、Electro-Harmonix Big Muff Pi、Walrus Audio Julia 三张 1920 像素参考图。
- 素材来自 Wikimedia Commons，作者与许可证分别为：
  - El Grafo，CC BY-SA 4.0；
  - Skimel，CC BY-SA 4.0；
  - Guitar Chalk，CC BY 2.0。
- `docs/product-media-attribution.md` 记录文件页、许可证链接、本地路径与 SHA-256。
- BOSS 官网图片没有进入仓库，因为可下载的媒体包不等于适用于租赁产品的明确转载许可。

### 前端媒体与界面

- 新媒体组件显示参考图、实物图、待补图和加载失败四种状态。
- `visualConfig` 只接受受控的 `accentColor`、`mediaFit` 和 `mediaPosition`，非法输入安全回退。
- 白底 BD-2 使用 `contain`；Julia 与 Big Muff 环境图使用 `cover`。
- 详情页显示作者、许可证、来源链接和“型号参考图不代表实际成色”说明。
- 卡片移除宽扩散阴影和悬浮位移；页面底色由米色收敛为中性灰白。
- 加载反馈从旋转图标改成与最终布局一致的骨架。
- 非选中类型标签统一使用前景色，避免浅色主题低对比度。

### 破坏性删除

以下旧路径已删除：

- `PedalBlueprint.tsx`
- `PedalVisual.tsx`
- `pedal-blueprint-geometry.ts`
- `pedal-blueprint-templates.ts`
- `pedal-blueprint.test.ts`
- `pedal-visual-config.ts`

产品代码不再包含 `PedalBlueprint`、`blueprintTemplate` 或旧 `generated` 媒体值。

## 浏览器验收

在真实本地 API 与 PostgreSQL 数据上检查：

- 中文桌面目录：7 个商品、3 张参考图、4 个待补图正常；
- 390×844 移动目录：无横向溢出，筛选与卡片保持完整；
- BD-2 桌面与移动详情：`contain` 清晰，归因与租赁说明可见；
- RV-6 待补详情：没有蓝图或虚构硬件结构；
- English catalog：媒体状态、筛选、库存和详情链接均正确本地化；
- 浏览器控制台：无 error 或 warning。

## shadcn 核查

- 当前项目是 `shadcn 4.13.0`、`@base-ui/react 1.6.0`、`base-nova`、Tailwind CSS 4。
- 2026 年 7 月的主要公告是 Base UI 成为新项目默认底层，同时新增 React Aria 作为可选底层；官方明确表示现有项目不需要迁移。
- ToneBox 已经使用 Base UI，`shadcn info` 能正确识别 Vite、base-nova 和现有 Button。
- 对最新版 Button 运行 dry-run diff 后，没有覆盖本地组件：上游会重新加入圆角和 `transition-all`，与 ToneBox 的方正目录方向及当前界面规范冲突；保留本地定制是有意决定。
- React Aria、typeset 和聊天组件与本项目当前目录链路无关，本阶段不引入。

## 数据库状态

```txt
migrations         3
pedals             7
reference_photo    3
pending            4
inventory_photo    0
```

## Git 检查点

前端：

- 分支：`codex/rentable-catalog-availability`
- 设计提交：`41cc002 docs: define authentic product media milestone`
- 媒体体验提交：`feat(catalog): replace blueprints with authentic media`
- `.superpowers/` 和 `.vscode/` 仍为本机未跟踪目录，不进入提交。

后端：

- 分支：`codex/tonebox-quality-hardening`
- 媒体契约提交：`3879f41 feat(catalog): add licensed product media contract`
- 工作区无剩余改动。

两个仓库仍未配置 remote，因此检查点只存在于本机，没有 push 或 PR。

## 尚未完成

- 4 个待补型号：Dispatch Master、Carbon Copy、RV-6、blueSky；
- 实际出租单元的拍摄规范、入库流程和 `inventory_photo` 数据；
- 媒体上传后台、对象存储/CDN 和自动生成多尺寸版本；
- 登录、下单、库存锁、支付与物流；
- 真实音频素材与可信试听方案（继续保持移除状态）。

## 推荐下一步

下一阶段继续优先解决“样子”：

1. 为 RV-6 制定并执行实物拍摄或明确授权获取方案；
2. 用相同规范补齐另外 3 个待补型号；
3. 建立一套实际出租单元拍摄清单：正面、45°、接口、磨损、序列号遮挡；
4. 至少有一个 `inventory_photo` 后，再设计目录中“实物成色”与“同型号参考图”的组合展示。

在以上素材质量过关前，不恢复模拟试听，也不把精力扩张到下单流程。
