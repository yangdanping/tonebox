# ToneBox 踏板蓝图媒体实现计划

> 历史实施记录：2026-07-17 起，生成蓝图只作为临时回退，不再是已接受的产品媒体方向；旧交互 callout 计划不再是待办。当前决策见 `../specs/2026-07-17-tonebox-stabilization-milestone-design.md`。

> **面向 Agent 执行者：** 必须使用的子技能：superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans，按任务逐步实施本计划。步骤使用复选框（`- [ ]`）语法以便跟踪进度。

**目标：** 用「真实图片优先」的媒体层，以及受 Boss RV-6 启发的工业风蓝图回退方案，替换临时踏板占位图，用于目录卡片与详情页。

**架构：** 在 `src/features/pedals` 下新增小型数据驱动的 SVG 蓝图系统，保持现有目录 API 与 React Query 流程不变。用纯 TypeScript 辅助函数处理模板选择与投影数学，再用 React 组件分层实现：图片回退、静态缩略图、详情标注，以及受限的水平拖拽偏航。分两个里程碑交付：先让静态媒体替换安全且可评审，再添加详情页交互。

**技术栈：** React 19、TypeScript、Vite 8、Tailwind CSS 4 工具类、Vitest、Testing Library、jsdom、pnpm。

---

## 文件结构

- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint-templates.ts`
  - 创建模板类型、`boss-rv-6` 模板，以及通用紧凑回退模板。
  - 存储控件、结构标注、机身比例、标签文案与默认标注顺序。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint-geometry.ts`
  - 创建用于 45 度蓝图点位与有界偏航变化的确定性投影辅助函数。
  - 将数学逻辑与 React 分离，便于单独测试。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-visual-config.ts`
  - 基于 `Pedal` 数据与 `visualConfig` 创建安全的模板解析逻辑。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint.test.ts`
  - 为模板解析、无效配置处理与投影行为编写单元测试。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
  - 创建适用于 `thumbnail` 与 `detail` 两种变体的 SVG 蓝图渲染器。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprintCallouts.tsx`
  - 创建仅用于详情页的标注渲染与交互状态。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalMedia.tsx`
  - 创建媒体入口组件，在真实图片与蓝图回退之间做选择。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalVisual.tsx`
  - 替换或精简为围绕 `PedalMedia` 的兼容包装层，并移除旧的占位逻辑。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalCard.tsx`
  - 使用 `PedalMedia`，`variant="thumbnail"`。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalDetailPage.tsx`
  - 使用 `PedalMedia`，`variant="detail"`。
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`
  - 在现有目录/详情测试附近补充媒体与蓝图组件测试。

## 里程碑策略

每个行为变更应使用 `@test-driven-development`；SVG/媒体 UI 工作使用 `@frontend-design`；里程碑视觉检查使用 `@browser:browser`；在宣称任何里程碑或最终完成前使用 `@verification-before-completion`。

在任务 2 完成后，于第一个安全暂停点停下。

此时应满足：

- 模板解析已有测试覆盖；
- 目录卡片在无图片时不再使用廉价占位图；
- 真实图片优先与图片错误回退已有测试；
- 详情页仍可在未引入新交互层的情况下正常渲染；
- 尚未引入定时器或拖拽行为。

在继续后续任务前，运行所列检查、在浏览器中打开应用，并请用户评审截图或实机页面。

在任务 4 完成后再次停下，进行第二次里程碑检查，再进行最终打磨。

## 任务 1：添加蓝图模板与安全解析器

**涉及文件：**
- 新建：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint-templates.ts`
- 新建：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint-geometry.ts`
- 新建：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-visual-config.ts`
- 新建：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint.test.ts`

- [ ] **步骤 1：编写会失败的解析器与几何测试**

创建 `pedal-blueprint.test.ts`，包含以下聚焦测试：

```ts
import { describe, expect, it } from "vitest"

import { projectBlueprintPoint, resolveYaw } from "./pedal-blueprint-geometry"
import { getBlueprintTemplate } from "./pedal-visual-config"
import type { Pedal } from "./pedals.types"

const rv6: Pedal = {
  id: 6,
  slug: "boss-rv-6",
  brand: "Boss",
  model: "RV-6",
  description: "Compact reverb pedal.",
  dailyRate: "45.00",
  depositAmount: "600.00",
  stockCount: 1,
  imageUrl: null,
  imageAlt: "Boss RV-6 pedal",
  assetSource: "generated",
  audioPreset: {},
  visualConfig: {},
  isActive: true,
  type: { id: 1, slug: "reverb", name: "Reverb" },
  toneTags: [],
}

describe("pedal blueprint data", () => {
  it("selects the Boss RV-6 template from brand and model", () => {
    expect(getBlueprintTemplate(rv6).id).toBe("boss-rv-6")
  })

  it("uses the generic compact template for unknown pedals", () => {
    expect(
      getBlueprintTemplate({
        ...rv6,
        brand: "Unknown",
        model: "Mystery Box",
      }).id
    ).toBe("generic-compact")
  })

  it("ignores invalid visualConfig template values", () => {
    expect(
      getBlueprintTemplate({
        ...rv6,
        visualConfig: { blueprintTemplate: "../bad-template" },
      }).id
    ).toBe("boss-rv-6")
  })

  it("allows a known visualConfig template override", () => {
    expect(
      getBlueprintTemplate({
        ...rv6,
        visualConfig: { blueprintTemplate: "generic-compact" },
      }).id
    ).toBe("generic-compact")
  })

  it("projects anchors differently as yaw changes", () => {
    const defaultPoint = projectBlueprintPoint({ x: 40, y: 20, z: 8 }, 0)
    const turnedPoint = projectBlueprintPoint({ x: 40, y: 20, z: 8 }, 18)

    expect(turnedPoint.x).not.toBe(defaultPoint.x)
    expect(turnedPoint.y).not.toBe(defaultPoint.y)
  })

  it("bounds yaw to the readable drag range", () => {
    expect(resolveYaw(100)).toBe(24)
    expect(resolveYaw(-100)).toBe(-24)
  })
})
```

- [ ] **步骤 2：运行聚焦测试并确认失败**

运行：

```bash
pnpm test src/features/pedals/pedal-blueprint.test.ts
```

预期：失败，因为新模块尚不存在。

- [ ] **步骤 3：实现模板数据**

创建 `pedal-blueprint-templates.ts`，导出以下类型与数据。数值保持归一化，以便后续 SVG 渲染可缩放：

```ts
export type BlueprintCalloutKind = "knob" | "structure"

export interface BlueprintPoint3D {
  x: number
  y: number
  z: number
}

export interface BlueprintControl {
  id: string
  label: string
  description: string
  kind: BlueprintCalloutKind
  anchor: BlueprintPoint3D
  radius?: number
}

export interface BlueprintTemplate {
  id: "boss-rv-6" | "generic-compact"
  name: string
  body: {
    width: number
    height: number
    depth: number
    cornerRadius: number
  }
  controls: BlueprintControl[]
  stableCallouts: BlueprintControl[]
  rotationOrder: string[]
}

export const bossRv6Template: BlueprintTemplate = {
  id: "boss-rv-6",
  name: "Boss RV-6 compact reverb",
  body: { width: 73, height: 129, depth: 59, cornerRadius: 6 },
  controls: [
    {
      id: "e-level",
      label: "E.LEVEL",
      description: "Balances the reverb effect level against the dry signal.",
      kind: "knob",
      anchor: { x: -27, y: -38, z: 33 },
      radius: 8,
    },
    {
      id: "tone",
      label: "TONE",
      description: "Shapes how bright or dark the reverb tail feels.",
      kind: "knob",
      anchor: { x: -9, y: -38, z: 33 },
      radius: 8,
    },
    {
      id: "time",
      label: "TIME",
      description: "Controls the length of the reverb decay.",
      kind: "knob",
      anchor: { x: 9, y: -38, z: 33 },
      radius: 8,
    },
    {
      id: "mode",
      label: "MODE",
      description: "Selects the RV-6 reverb algorithm.",
      kind: "knob",
      anchor: { x: 27, y: -38, z: 33 },
      radius: 8,
    },
  ],
  stableCallouts: [
    {
      id: "io-jacks",
      label: "Stereo I/O",
      description: "Dual input and output jacks support mono or stereo routing.",
      kind: "structure",
      anchor: { x: 38, y: -8, z: 18 },
    },
    {
      id: "pedal-switch",
      label: "Pedal switch",
      description: "Large lower switch area for stage-friendly bypass control.",
      kind: "structure",
      anchor: { x: 0, y: 34, z: 16 },
    },
    {
      id: "exp-dc",
      label: "EXP / DC",
      description: "External control and 9V power live along the body edges.",
      kind: "structure",
      anchor: { x: 36, y: -48, z: 24 },
    },
  ],
  rotationOrder: ["e-level", "tone", "time", "mode"],
}

export const genericCompactTemplate: BlueprintTemplate = {
  ...bossRv6Template,
  id: "generic-compact",
  name: "Generic compact pedal",
  controls: bossRv6Template.controls.slice(0, 3).map((control, index) => ({
    ...control,
    id: ["knob-a", "knob-b", "knob-c"][index],
    label: ["LEVEL", "TONE", "TIME"][index],
  })),
  stableCallouts: bossRv6Template.stableCallouts.slice(0, 2),
  rotationOrder: ["knob-a", "knob-b", "knob-c"],
}

export const blueprintTemplates = {
  "boss-rv-6": bossRv6Template,
  "generic-compact": genericCompactTemplate,
} satisfies Record<BlueprintTemplate["id"], BlueprintTemplate>
```

- [ ] **步骤 4：实现投影辅助函数**

创建 `pedal-blueprint-geometry.ts`：

```ts
import type { BlueprintPoint3D } from "./pedal-blueprint-templates"

export interface BlueprintPoint2D {
  x: number
  y: number
}

const MAX_YAW = 24
const DEFAULT_YAW_DEGREES = 45
const DEPTH_LIFT = 0.62

function degreesToRadians(degrees: number) {
  return (degrees * Math.PI) / 180
}

export function resolveYaw(yaw: number) {
  return Math.max(-MAX_YAW, Math.min(MAX_YAW, yaw))
}

export function projectBlueprintPoint(point: BlueprintPoint3D, yaw: number): BlueprintPoint2D {
  const angle = degreesToRadians(DEFAULT_YAW_DEGREES + resolveYaw(yaw))
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  return {
    x: point.x * cos - point.y * sin,
    y: point.x * sin * 0.42 + point.y * cos * 0.42 - point.z * DEPTH_LIFT,
  }
}
```

- [ ] **步骤 5：实现安全的 visualConfig 解析**

创建 `pedal-visual-config.ts`：

```ts
import type { Pedal } from "./pedals.types"
import {
  blueprintTemplates,
  genericCompactTemplate,
  type BlueprintTemplate,
} from "./pedal-blueprint-templates"

function isKnownTemplate(value: unknown): value is BlueprintTemplate["id"] {
  return typeof value === "string" && value in blueprintTemplates
}

function normalizeToken(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, "-")
}

export function getBlueprintTemplate(pedal: Pedal): BlueprintTemplate {
  const override = pedal.visualConfig.blueprintTemplate

  if (isKnownTemplate(override)) {
    return blueprintTemplates[override]
  }

  const brand = normalizeToken(pedal.brand)
  const model = normalizeToken(pedal.model)

  if (brand === "boss" && model === "rv-6") {
    return blueprintTemplates["boss-rv-6"]
  }

  return genericCompactTemplate
}
```

- [ ] **步骤 6：运行聚焦测试并提交**

运行：

```bash
pnpm test src/features/pedals/pedal-blueprint.test.ts
```

预期：通过。

提交：

```bash
git add src/features/pedals/pedal-blueprint-templates.ts src/features/pedals/pedal-blueprint-geometry.ts src/features/pedals/pedal-visual-config.ts src/features/pedals/pedal-blueprint.test.ts
git commit -m "feat: add pedal blueprint template data"
```

## 任务 2：用静态蓝图媒体替换占位图

**涉及文件：**
- 新建：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
- 新建：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalMedia.tsx`
- 修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalVisual.tsx`
- 修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalCard.tsx`
- 修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalDetailPage.tsx`
- 修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`

- [ ] **步骤 1：编写会失败的媒体测试**

在 `components.test.tsx` 中添加 Boss RV-6 测试夹具：

```tsx
const bossRv6: Pedal = {
  ...dispatchMaster,
  id: 6,
  slug: "boss-rv-6",
  brand: "Boss",
  model: "RV-6",
  description: "Compact reverb pedal.",
  imageUrl: null,
  imageAlt: "Boss RV-6 pedal",
  visualConfig: {},
  type: { id: 3, slug: "reverb", name: "Reverb" },
  toneTags: [{ id: 8, slug: "ambient", name: "Ambient", color: "#0f766e" }],
}
```

添加测试：

```tsx
it("renders a Boss RV-6 blueprint thumbnail when no image exists", async () => {
  vi.mocked(listPedals).mockResolvedValue([bossRv6])

  renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

  expect(await screen.findByRole("group", { name: "Boss RV-6 blueprint" })).toBeInTheDocument()
  expect(screen.queryByText("E.LEVEL")).not.toBeInTheDocument()
})

it("renders a real image before blueprint fallback", async () => {
  vi.mocked(listPedals).mockResolvedValue([
    {
      ...bossRv6,
      imageUrl: "https://assets.example/rv-6.jpg",
      imageAlt: "Actual Boss RV-6 rental unit",
    },
  ])

  renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

  const image = await screen.findByRole("img", { name: "Actual Boss RV-6 rental unit" })
  expect(image).toHaveAttribute("src", "https://assets.example/rv-6.jpg")
  expect(screen.queryByRole("group", { name: "Boss RV-6 blueprint" })).not.toBeInTheDocument()
})

it("falls back to the blueprint when the real image fails", async () => {
  vi.mocked(listPedals).mockResolvedValue([
    {
      ...bossRv6,
      imageUrl: "https://assets.example/missing.jpg",
      imageAlt: "Broken Boss RV-6 rental unit",
    },
  ])

  renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

  fireEvent.error(await screen.findByRole("img", { name: "Broken Boss RV-6 rental unit" }))

  expect(screen.getByRole("group", { name: "Boss RV-6 blueprint" })).toBeInTheDocument()
})
```

- [ ] **步骤 2：运行聚焦测试并确认失败**

运行：

```bash
pnpm test src/features/pedals/components.test.tsx
```

预期：失败，因为 `PedalMedia` 与蓝图渲染器尚不存在。

- [ ] **步骤 3：实现静态 `PedalBlueprint`**

创建 `PedalBlueprint.tsx`。首版只需静态渲染，但可预先接受后续会用到的 props：

```tsx
import * as React from "react"

import { projectBlueprintPoint } from "./pedal-blueprint-geometry"
import type { BlueprintTemplate } from "./pedal-blueprint-templates"
import type { Pedal } from "./pedals.types"

export function PedalBlueprint({
  pedal,
  template,
  variant,
  yaw = 0,
}: {
  pedal: Pedal
  template: BlueprintTemplate
  variant: "thumbnail" | "detail"
  yaw?: number
}) {
  const controls = template.controls
  const showLabels = variant === "detail"

  return (
    <div
      aria-label={`${pedal.brand} ${pedal.model} blueprint`}
      className="relative flex aspect-[4/3] min-h-36 items-center justify-center overflow-hidden rounded-md border border-cyan-950/10 bg-[#eef6f3] p-4 text-cyan-950 dark:border-cyan-200/15 dark:bg-[#132622] dark:text-cyan-100"
      role="group"
    >
      <div className="absolute inset-0 bg-[linear-gradient(rgb(43_95_113_/_0.11)_1px,transparent_1px),linear-gradient(90deg,rgb(43_95_113_/_0.11)_1px,transparent_1px)] bg-[size:18px_18px]" />
      <svg
        aria-hidden="true"
        className="relative z-10 h-full w-full"
        viewBox="-90 -82 180 150"
      >
        <path d="M -48 -44 L 24 -62 L 64 -36 L -8 -18 Z" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M -48 -44 L -48 42 L -8 68 L -8 -18" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M -8 68 L 64 44 L 64 -36" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M -56 -56 H -20 M 54 -52 H 78 M -66 34 H -46" stroke="currentColor" strokeDasharray="6 6" strokeOpacity="0.62" strokeWidth="1.5" />
        {controls.map((control) => {
          const point = projectBlueprintPoint(control.anchor, yaw)
          return (
            <g key={control.id}>
              <circle
                cx={point.x}
                cy={point.y}
                fill="none"
                r={control.radius ?? 7}
                stroke="currentColor"
                strokeWidth="2"
              />
              {showLabels ? (
                <text
                  fill="currentColor"
                  fontSize="6"
                  fontWeight="700"
                  textAnchor="middle"
                  x={point.x}
                  y={point.y - 13}
                >
                  {control.label}
                </text>
              ) : null}
            </g>
          )
        })}
        <path d="M -28 30 C -18 18 18 18 28 31 C 36 43 22 57 0 58 C -22 57 -36 43 -28 30 Z" fill="none" stroke="currentColor" strokeWidth="2.2" />
      </svg>
    </div>
  )
}
```

本组件中不要保留旧占位图。首版渲染器视觉上可以较简单；精修留到后续任务。

- [ ] **步骤 4：实现带图片回退的 `PedalMedia`**

创建 `PedalMedia.tsx`：

```tsx
import * as React from "react"

import { getBlueprintTemplate } from "./pedal-visual-config"
import type { Pedal } from "./pedals.types"
import { PedalBlueprint } from "./PedalBlueprint"

export function PedalMedia({
  pedal,
  variant,
}: {
  pedal: Pedal
  variant: "thumbnail" | "detail"
}) {
  const [imageFailed, setImageFailed] = React.useState(false)
  const template = getBlueprintTemplate(pedal)

  React.useEffect(() => {
    setImageFailed(false)
  }, [pedal.imageUrl])

  if (pedal.imageUrl && !imageFailed) {
    return (
      <div className="relative aspect-[4/3] min-h-36 overflow-hidden rounded-md border border-foreground/10 bg-muted">
        <img
          alt={pedal.imageAlt}
          className="h-full w-full object-cover"
          onError={() => setImageFailed(true)}
          src={pedal.imageUrl}
        />
      </div>
    )
  }

  return <PedalBlueprint pedal={pedal} template={template} variant={variant} />
}
```

- [ ] **步骤 5：接入媒体入口**

替换旧占位图用法：

```tsx
// PedalCard.tsx
import { PedalMedia } from "./PedalMedia"

<PedalMedia pedal={pedal} variant="thumbnail" />
```

```tsx
// PedalDetailPage.tsx
import { PedalMedia } from "./PedalMedia"

<PedalMedia pedal={pedalQuery.data} variant="detail" />
```

若补丁期间仍有旧 import，可将 `PedalVisual.tsx` 仅保留为包装层：

```tsx
import type { Pedal } from "./pedals.types"
import { PedalMedia } from "./PedalMedia"

export function PedalVisual({ pedal }: { pedal: Pedal }) {
  return <PedalMedia pedal={pedal} variant="thumbnail" />
}
```

- [ ] **步骤 6：运行聚焦测试并提交**

运行：

```bash
pnpm test src/features/pedals/components.test.tsx src/features/pedals/pedal-blueprint.test.ts
```

预期：通过。

提交：

```bash
git add src/features/pedals/PedalBlueprint.tsx src/features/pedals/PedalMedia.tsx src/features/pedals/PedalVisual.tsx src/features/pedals/PedalCard.tsx src/features/pedals/PedalDetailPage.tsx src/features/pedals/components.test.tsx
git commit -m "feat: add pedal blueprint media fallback"
```

## 里程碑 1：静态媒体完成后的安全暂停检查

**涉及文件：**
- 预期无需改代码。

- [ ] **步骤 1：运行聚焦检查**

运行：

```bash
pnpm test src/features/pedals/pedal-blueprint.test.ts src/features/pedals/components.test.tsx src/App.test.tsx
pnpm build
```

预期：全部通过。

- [ ] **步骤 2：启动或复用本地开发服务器**

运行：

```bash
pnpm dev -- --host 127.0.0.1
```

预期：Vite 启动应用，通常在 `http://127.0.0.1:5173/`。

- [ ] **步骤 3：浏览器里程碑评审**

在应用内浏览器中打开并检查：

- 无图片踏板的目录卡片显示蓝图，而非旧占位图；
- 有 `imageUrl` 的踏板仍显示真实图片；
- 可在测试中手动模拟图片错误回退；
- 卡片缩略图无文字重叠；
- 详情页仍可加载，并显示静态详情蓝图（无交互）。

- [ ] **步骤 4：暂停等待用户评审**

停止编码并汇报：

- 迄今变更的文件与提交；
- 测试/构建输出；
- 浏览器 URL；
- 截图观察结论；
- 剩余任务。

在用户确认静态媒体里程碑前，不要继续任务 3。

## 任务 3：添加详情标注轮播与悬停目标

**涉及文件：**
- 新建：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprintCallouts.tsx`
- 修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
- 修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`

- [ ] **步骤 1：编写会失败的标注交互测试**

在 `components.test.tsx` 中添加测试：

```tsx
it("renders detail blueprint callouts with hoverable anchor circles", async () => {
  vi.mocked(getPedal).mockResolvedValue(bossRv6)

  renderWithQueryClient(<PedalDetailPage id={6} onNavigate={vi.fn()} />)

  expect(await screen.findByRole("button", { name: /E.LEVEL/ })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: /TONE/ })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: /Stereo I\/O/ })).toBeInTheDocument()
  expect(screen.getByLabelText("E.LEVEL anchor")).toBeInTheDocument()
})

it("rotates knob callouts every 3 seconds", async () => {
  vi.useFakeTimers()
  vi.mocked(getPedal).mockResolvedValue(bossRv6)

  renderWithQueryClient(<PedalDetailPage id={6} onNavigate={vi.fn()} />)

  expect(await screen.findByRole("button", { name: /E.LEVEL/ })).toHaveAttribute("aria-pressed", "true")

  vi.advanceTimersByTime(3000)

  await waitFor(() => {
    expect(screen.getByRole("button", { name: /TONE/ })).toHaveAttribute("aria-pressed", "true")
  })

  vi.useRealTimers()
})

it("pauses rotation and switches callouts on hover", async () => {
  vi.useFakeTimers()
  vi.mocked(getPedal).mockResolvedValue(bossRv6)

  renderWithQueryClient(<PedalDetailPage id={6} onNavigate={vi.fn()} />)

  fireEvent.mouseEnter(await screen.findByLabelText("TIME anchor"))

  expect(screen.getByRole("button", { name: /TIME/ })).toHaveAttribute("aria-pressed", "true")

  vi.advanceTimersByTime(6000)

  expect(screen.getByRole("button", { name: /TIME/ })).toHaveAttribute("aria-pressed", "true")
  vi.useRealTimers()
})
```

如有需要，在 `afterEach` 中确保恢复真实定时器：

```tsx
vi.useRealTimers()
```

- [ ] **步骤 2：运行聚焦测试并确认失败**

运行：

```bash
pnpm test src/features/pedals/components.test.tsx
```

预期：失败，因为尚未渲染标注按钮与锚点圆。

- [ ] **步骤 3：在标注组件内实现 reduced-motion 辅助 hook**

在 `PedalBlueprintCallouts.tsx` 中创建小型 hook：

```tsx
function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false)

  React.useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)")

    if (!media) {
      return
    }

    setPrefersReducedMotion(media.matches)
    const handleChange = () => setPrefersReducedMotion(media.matches)
    media.addEventListener("change", handleChange)

    return () => media.removeEventListener("change", handleChange)
  }, [])

  return prefersReducedMotion
}
```

- [ ] **步骤 4：实现标注状态与事件行为**

创建 `PedalBlueprintCallouts.tsx`，包含以下 props：

```tsx
import * as React from "react"

import type { BlueprintPoint2D } from "./pedal-blueprint-geometry"
import type { BlueprintControl } from "./pedal-blueprint-templates"

interface ProjectedCallout extends BlueprintControl {
  point: BlueprintPoint2D
}

export function PedalBlueprintCallouts({
  controls,
  stableCallouts,
  rotationOrder,
}: {
  controls: ProjectedCallout[]
  stableCallouts: ProjectedCallout[]
  rotationOrder: string[]
}) {
  const prefersReducedMotion = usePrefersReducedMotion()
  const [activeId, setActiveId] = React.useState(rotationOrder[0])
  const [paused, setPaused] = React.useState(false)

  React.useEffect(() => {
    if (paused || prefersReducedMotion || rotationOrder.length === 0) {
      return
    }

    const timer = window.setInterval(() => {
      setActiveId((current) => {
        const currentIndex = rotationOrder.indexOf(current)
        const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % rotationOrder.length
        return rotationOrder[nextIndex]
      })
    }, 3000)

    return () => window.clearInterval(timer)
  }, [paused, prefersReducedMotion, rotationOrder])

  const allCallouts = [...controls, ...stableCallouts]

  return (
    <g>
      {allCallouts.map((callout, index) => {
        const isActive = activeId === callout.id
        const targetX = callout.kind === "structure" ? 66 : 58
        const targetY = -44 + index * 18

        return (
          <g key={callout.id}>
            <line
              stroke="currentColor"
              strokeDasharray={callout.kind === "structure" ? "4 5" : undefined}
              strokeOpacity={isActive ? 1 : 0.44}
              strokeWidth={isActive ? 2 : 1.3}
              x1={callout.point.x}
              x2={targetX}
              y1={callout.point.y}
              y2={targetY}
            />
            <foreignObject height="28" width="92" x={targetX - 4} y={targetY - 14}>
              <button
                aria-pressed={isActive}
                className="h-7 rounded-full border border-current bg-background/90 px-2 text-[10px] font-semibold text-current shadow-sm"
                onBlur={() => setPaused(false)}
                onClick={() => {
                  setActiveId(callout.id)
                  setPaused(true)
                }}
                onFocus={() => {
                  setActiveId(callout.id)
                  setPaused(true)
                }}
                onMouseEnter={() => {
                  setActiveId(callout.id)
                  setPaused(true)
                }}
                onMouseLeave={() => setPaused(false)}
                type="button"
              >
                {callout.label}
              </button>
            </foreignObject>
            <circle
              aria-label={`${callout.label} anchor`}
              fill={isActive ? "currentColor" : "var(--background)"}
              onClick={() => {
                setActiveId(callout.id)
                setPaused(true)
              }}
              onMouseEnter={() => {
                setActiveId(callout.id)
                setPaused(true)
              }}
              onMouseLeave={() => setPaused(false)}
              r={5.5}
              role="button"
              stroke="currentColor"
              strokeWidth="2"
              tabIndex={0}
              cx={callout.point.x}
              cy={callout.point.y}
            />
          </g>
        )
      })}
    </g>
  )
}
```

若 jsdom 难以查询 SVG 的 `circle role="button"`，保留 `aria-label`，并在测试中使用 `getByLabelText`。

- [ ] **步骤 5：在 `PedalBlueprint` 中渲染投影后的详情标注**

在 `PedalBlueprint.tsx` 中推导投影控件：

```tsx
const projectedControls = template.controls.map((control) => ({
  ...control,
  point: projectBlueprintPoint(control.anchor, yaw),
}))
const projectedStableCallouts = template.stableCallouts.map((callout) => ({
  ...callout,
  point: projectBlueprintPoint(callout.anchor, yaw),
}))
```

仅在 detail 变体中渲染标注：

```tsx
{variant === "detail" ? (
  <PedalBlueprintCallouts
    controls={projectedControls}
    rotationOrder={template.rotationOrder}
    stableCallouts={projectedStableCallouts}
  />
) : null}
```

- [ ] **步骤 6：运行聚焦测试并提交**

运行：

```bash
pnpm test src/features/pedals/components.test.tsx
```

预期：通过。

提交：

```bash
git add src/features/pedals/PedalBlueprintCallouts.tsx src/features/pedals/PedalBlueprint.tsx src/features/pedals/components.test.tsx
git commit -m "feat: add pedal blueprint callouts"
```

## 任务 4：添加详情偏航拖拽与跟随投影的标注

**涉及文件：**
- 修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
- 修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalMedia.tsx`
- 修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`

- [ ] **步骤 1：编写会失败的拖拽测试**

添加测试：

```tsx
it("updates the detail blueprint yaw with bounded horizontal drag", async () => {
  vi.mocked(getPedal).mockResolvedValue(bossRv6)

  renderWithQueryClient(<PedalDetailPage id={6} onNavigate={vi.fn()} />)

  const blueprint = await screen.findByRole("group", { name: "Boss RV-6 blueprint" })
  const before = screen.getByLabelText("E.LEVEL anchor").getAttribute("cx")

  fireEvent.pointerDown(blueprint, { clientX: 100, pointerId: 1 })
  fireEvent.pointerMove(blueprint, { clientX: 180, pointerId: 1 })
  fireEvent.pointerUp(blueprint, { pointerId: 1 })

  expect(screen.getByLabelText("E.LEVEL anchor").getAttribute("cx")).not.toBe(before)
})
```

- [ ] **步骤 2：运行聚焦测试并确认失败**

运行：

```bash
pnpm test src/features/pedals/components.test.tsx
```

预期：失败，因为详情蓝图尚未处理指针拖拽。

- [ ] **步骤 3：仅为 detail 变体添加偏航状态**

在 `PedalBlueprint.tsx` 中添加本地指针状态：

```tsx
const [yawValue, setYawValue] = React.useState(yaw)
const dragStart = React.useRef<{ x: number; yaw: number } | null>(null)
const currentYaw = variant === "detail" ? yawValue : yaw
```

所有投影点位均使用 `currentYaw`。

- [ ] **步骤 4：在外层蓝图区域添加有界的指针处理器**

仅在 detail 模式下，将处理器挂到根 `div`：

```tsx
onPointerDown={(event) => {
  if (variant !== "detail") return
  dragStart.current = { x: event.clientX, yaw: currentYaw }
  event.currentTarget.setPointerCapture(event.pointerId)
}}
onPointerMove={(event) => {
  if (variant !== "detail" || !dragStart.current) return
  const delta = (event.clientX - dragStart.current.x) / 4
  setYawValue(resolveYaw(dragStart.current.yaw + delta))
}}
onPointerUp={() => {
  dragStart.current = null
}}
```

为 detail 模式添加光标类，例如 `cursor-grab active:cursor-grabbing`。

- [ ] **步骤 5：运行测试并提交**

运行：

```bash
pnpm test src/features/pedals/components.test.tsx src/features/pedals/pedal-blueprint.test.ts
```

预期：通过。

提交：

```bash
git add src/features/pedals/PedalBlueprint.tsx src/features/pedals/PedalMedia.tsx src/features/pedals/components.test.tsx
git commit -m "feat: add draggable pedal blueprint detail"
```

## 里程碑 2：交互式详情检查

**涉及文件：**
- 预期无需改代码。

- [ ] **步骤 1：运行聚焦验证**

运行：

```bash
pnpm test src/features/pedals/pedal-blueprint.test.ts src/features/pedals/components.test.tsx src/App.test.tsx
pnpm build
```

预期：全部通过。

- [ ] **步骤 2：浏览器里程碑评审**

在应用内浏览器中验证：

- 详情页默认视角在 45 度俯视角度下可读；
- 旋钮标注的激活状态每 3 秒轮播一次；
- 悬停高亮锚点圆会切换说明并暂停轮播；
- 稳定的结构标注始终可见，但不参与旋钮轮播；
- 左右拖拽会改变踏板投影，标注跟随锚点移动；
- 移动端宽度下标签不与踏板机身重叠。

- [ ] **步骤 3：暂停等待用户评审**

停止编码，汇报测试/构建输出、交互观察结论，以及最终打磨前需接受的视觉折中。

## 任务 5：最终打磨、无障碍与完整验证

**涉及文件：**
- 按需修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
- 按需修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprintCallouts.tsx`
- 按需修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalMedia.tsx`
- 按需修改：`/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`

- [ ] **步骤 1：若尚未覆盖，添加 reduced-motion 测试**

若任务 3 未添加，则编写测试：stub `window.matchMedia` 返回 `matches: true`，推进假定时器，并验证激活旋钮不会轮播。

- [ ] **步骤 2：收紧无障碍与响应式样式**

检查：

- 生成的蓝图有清晰的无障碍标签；
- 标注按钮有可见的焦点状态；
- 锚点圆有足够的点击/触摸区域；
- 说明按钮带有 `aria-pressed`；
- 卡片缩略图与详情标注无文字溢出；
- 深色模式下颜色仍清晰可读，且不会变成过于霓虹的配色。

- [ ] **步骤 3：运行完整前端验证**

运行：

```bash
pnpm test
pnpm lint
pnpm build
```

预期：全部通过。

- [ ] **步骤 4：浏览器验证**

使用应用内浏览器验证：

- 桌面端目录页 `http://127.0.0.1:5173/`；
- 桌面端 RV-6 踏板详情路由；
- 约 390 px 宽的移动视口；
- 无空白 SVG、损坏图片、文字重叠或标注位置失控；
- 刷新后偏航拖拽与悬停/点击交互仍正常。

- [ ] **步骤 5：提交最终打磨**

仅提交本任务中变更的文件：

```bash
git add src/features/pedals/PedalBlueprint.tsx src/features/pedals/PedalBlueprintCallouts.tsx src/features/pedals/PedalMedia.tsx src/features/pedals/components.test.tsx
git commit -m "chore: polish pedal blueprint media"
```

若任务 5 仅运行验证且未改文件，可跳过此提交。

## 最终完成标准

- `pnpm test` 中所有测试通过。
- `pnpm lint` 通过。
- `pnpm build` 通过。
- 目录卡片优先使用真实图片，其次为蓝图回退。
- 图片加载错误时 visibly 切换为蓝图。
- Boss RV-6 映射到 RV-6 模板。
- 未知踏板映射到 generic compact 模板。
- 详情页显示轮播的旋钮标注与稳定的结构标注。
- 锚点圆可见且易于悬停/点击。
- 拖拽改变偏航时，标注跟随投影锚点移动。
- 启用 reduced-motion 的用户不会获得自动标注轮播。
- 桌面与移动端的浏览器检查均通过。
