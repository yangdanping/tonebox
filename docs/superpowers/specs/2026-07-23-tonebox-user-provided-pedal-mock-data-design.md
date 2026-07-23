# ToneBox 用户提供效果器 Mock 数据设计

日期：2026-07-23

## 目标

将用户已下载并明确提供给项目的两张效果器 PNG 作为本地 mock 素材接入 ToneBox：

- Walrus Audio Voyager
- BOSS TU-3 Chromatic Tuner

两者作为新的目录条目加入现有 PostgreSQL 种子数据，不覆盖现有产品。前端继续通过现有 Hono API 和 TanStack Query 数据链路读取目录，不新增前端硬编码 mock 分支。

## 素材落盘

原始文件从用户的 `Downloads` 目录移动到前端静态资源目录，并使用稳定、可读的文件名：

- `public/images/pedals/walrus-audio-voyager.png`
- `public/images/pedals/boss-tu-3-chromatic-tuner.png`

保留 PNG 原始尺寸、透明通道与文件内容，不进行裁切、重编码或生成式修改。移动后校验文件可解码、尺寸、透明通道和 SHA-256。

## 目录数据

Walrus Audio Voyager 归入现有 `drive` 分类。它是前级/过载效果器，使用适合 drive 的音色标签和展示色。

BOSS TU-3 是调音器，不属于 drive、delay、reverb、modulation 或 fuzz。后端新增 `tuner` 类型，并为 TU-3 使用该类型，避免为了复用旧分类而产生错误语义。

两个条目均包含：

- 唯一 slug、品牌和型号；
- 简短英文描述；
- mock 日租金、押金和库存；
- 具体图片替代文本；
- 本地图片 URL；
- 音色/功能标签；
- `contain` 媒体适配，保证透明产品图完整显示。

## 媒体声明与来源

两张图由用户提供，下载来源可由 macOS 文件元数据中的 FavPNG 下载 ID 确认：

- Voyager：`xC50Q9d1`
- TU-3：`fdkdNU3y`

数据仍使用现有 `reference_photo` 媒体类型。`imageCredit` 记录为 `FAVPNG contributor`，`imageLicense` 记录为 `Editorial Use — mock only`，许可证链接指向 FavPNG 条款，来源链接指向各自详情页。产品媒体授权清单同步记录文件名、来源、尺寸、SHA-256、用户提供状态以及“仅用于本地 mock，不代表可用于生产或商业发布”的限制。

本次接入不声称 ToneBox、Walrus Audio、BOSS 或 FAVPNG 之间存在合作或背书关系。若项目进入公开部署或商业使用，必须先替换为权利链明确且允许相应用途的素材。

## 数据流与代码边界

本次不修改 API 响应结构或前端媒体组件：

1. 后端种子脚本写入新的 `tuner` 类型和两个 pedal 条目；
2. PostgreSQL 继续执行现有媒体完整性约束；
3. Hono repository 和 routes 按现有契约返回数据；
4. 前端从 `/pedals` 与 `/pedal-types` 获取新条目和分类；
5. `PedalMedia` 使用本地静态 URL 展示透明 PNG。

前端只新增图片文件并扩充媒体归因文档；后端只扩充种子数据与相应集成测试。

## 测试与错误处理

- 后端集成测试先断言种子目录包含 Voyager 和 TU-3，并验证它们的分类、媒体类型、图片 URL 与来源元数据；
- 运行种子后确认目录总数从 7 增至 9，重复运行仍保持 9，验证幂等性；
- 前端现有媒体组件测试应继续通过，不为已经覆盖的通用渲染行为重复造测试；
- 运行前后端测试、类型检查、lint 和构建；
- 在浏览器中检查目录筛选器出现 Tuner，两个产品卡片图片完整显示，详情页来源信息可读；
- 若图片移动失败或任一文件不可解码，停止数据改动，不留下引用不存在文件的种子条目。

## 不在本次范围

- 不继续自动抓取或批量下载 FavPNG；
- 不修改两张图片的视觉内容；
- 不添加上传后台、CDN、购物流程或真实租赁能力；
- 不把 Editorial Use 素材描述为可生产或商业使用；
- 不调整其他七个现有目录条目。
