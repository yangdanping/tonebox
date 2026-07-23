# ToneBox Diamond 首页横幅设计

## 目标

把用户提供的低分辨率踏板现场照片作为 ToneBox 首页的识别性视觉，铺满页面顶部并承载透明叠加的品牌栏，搜索与筛选从横幅之后开始。照片通过可复用的 Canvas 组件转成 Diamond 图形效果；默认设置开箱即用，同时允许开发者通过 props 调整。

## 已核查的外部行为

ASCII Magic 是浏览器编辑器，不是可安装到 React 项目的公开 SDK。其公开文档将 Diamond 描述为：

- 把画面划分为网格；
- 每格绘制旋转 45° 的方形；
- 根据取样亮度调整菱形大小；
- 可调整大小、对比度与颜色；
- 运算在浏览器本地完成。

ToneBox 只依据这些公开的视觉原理独立实现组件，不复制或嵌入 ASCII Magic 的站点代码。

## 方案选择

### 采用：项目内 Canvas 渲染

运行时加载传入图片，按容器尺寸裁切和取样，再绘制 Diamond 网格。该方案能满足图片路径复用、参数调整、响应式渲染和未来扩展其他效果的要求。

### 不采用：预先导出静态效果图

静态图最接近编辑器导出，但每次换图或调参数都必须重新导出，不符合通用组件目标。

### 不采用：iframe 嵌入编辑器

iframe 会带入第三方界面、网络依赖和不可控交互，不适合首页品牌横幅。

## 组件边界

新增 `AsciiImage`，组件只负责：

1. 加载一张图片；
2. 根据容器尺寸重绘；
3. 应用指定的图形效果；
4. 提供可访问名称；
5. Canvas 不可用、图片加载失败或跨域取样失败时回退为原图。

首页只负责传入资源路径、替代文本和 ToneBox 的默认视觉参数。

```tsx
<AsciiImage
  alt="舞台上的吉他效果器踏板板"
  background="#080808"
  backdropOpacity={0.24}
  cellSize={10}
  className="..."
  contrast={1.18}
  effect="diamond"
  focalPoint={{ x: 0.5, y: 0.58 }}
  fetchPriority="high"
  loading="eager"
  src="/images/home/tonebox-pedalboard.jpg"
/>
```

## 公共 Props

```ts
type AsciiImageEffect = "diamond"
type AsciiImageColorMode = "source" | "monochrome"
type AsciiImageFit = "cover" | "contain"

interface AsciiImageProps {
  src: string
  alt: string
  effect?: AsciiImageEffect
  cellSize?: number
  contrast?: number
  brightness?: number
  colorMode?: AsciiImageColorMode
  foreground?: string
  background?: string
  backdropOpacity?: number
  fit?: AsciiImageFit
  focalPoint?: { x: number; y: number }
  maxDevicePixelRatio?: number
  loading?: "eager" | "lazy"
  fetchPriority?: "high" | "low" | "auto"
  className?: string
}
```

默认值：

- `effect = "diamond"`
- `cellSize = 10`
- `contrast = 1.18`
- `brightness = 0`
- `colorMode = "source"`
- `foreground = "#f5f5f5"`
- `background = "#080808"`
- `backdropOpacity = 0.24`
- `fit = "cover"`
- `focalPoint = { x: 0.5, y: 0.5 }`
- `maxDevicePixelRatio = 2`
- `loading = "lazy"`
- `fetchPriority = "auto"`

数值 props 必须收敛到安全范围，避免极端值造成空白、超大绘制循环或内存浪费。
组件默认提供 16:9 比例；调用方可以用 `className` 覆盖。首页横幅是首屏内容，因此显式使用 `loading="eager"` 和 `fetchPriority="high"`。

## 渲染流程

1. `<img>` 负责浏览器图片加载，默认在 Canvas 后作为无障碍隐藏的原图层。
2. `ResizeObserver` 监听容器尺寸；重绘通过 `requestAnimationFrame` 合并。
3. Canvas 逻辑尺寸来自容器，物理尺寸乘以 `min(devicePixelRatio, maxDevicePixelRatio)`。
4. 离屏 Canvas 按 `cover | contain` 和焦点位置绘制源图。
5. 可选的低透明度原图作为背景，保持低分辨率素材的整体构图。
6. 每个网格中心读取颜色和亮度；亮度决定菱形尺寸，颜色来自源图或 `foreground`。
7. 任一步骤失败时，Canvas 隐藏并显示带真实 `alt` 的原图。

## 首页布局

- Hero 是 `main` 的第一个全宽区域，贴住浏览器顶部和左右边缘，不进入 `max-w-7xl` 内容容器。
- 品牌栏绝对定位在 Hero 内，背景保持透明；品牌和已加载数量使用带轻微投影的白色前景，品牌图标中央面使用半透明黑色填充。
- 搜索、筛选和商品网格从 Hero 之后进入独立的 `max-w-7xl` 居中内容容器。
- 桌面高度约 400px；移动端保持约 4:3，避免重要主体被裁到只剩局部。
- 使用深色背景承载彩色 Diamond，形成区别于下方中性商品目录的单一高识别区域。
- 不添加营销文案、按钮或动画，避免横幅抢走“选择效果器”的主任务。

## 性能与无障碍

- 不引入第三方渲染依赖。
- 仅在图片加载、容器尺寸或效果 props 改变时绘制。
- DPR 默认最多 2；`cellSize` 设最小值，限制绘制单元数量。
- Canvas 具有 `role="img"` 和 `aria-label={alt}`。
- 回退原图不会产生重复的屏幕阅读器描述。
- 无持续动画，因此不增加 `prefers-reduced-motion` 分支。

## 测试与验收

- 纯函数测试默认值、数值收敛、焦点和 Diamond 几何。
- 组件测试默认 `diamond`、语义名称和失败回退。
- 页面测试确保 Hero 全宽、透明 Header 位于 Hero 内、搜索控件位于独立内容容器。
- 浏览器检查中文桌面、390px 移动端、浅色/深色主题、无横向溢出与控制台错误。
- 完整运行 `pnpm test`、`pnpm lint`、`pnpm typecheck`、`pnpm build`。
