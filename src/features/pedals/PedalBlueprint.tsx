import * as React from "react"

import {
  footprintOutline,
  lowerHullSkirt,
  projectBlueprintPoint,
  rampSlope,
  surfaceBasis,
  topHeightAt,
  type BlueprintPoint2D,
} from "./pedal-blueprint-geometry"
import type { BlueprintTemplate } from "./pedal-blueprint-templates"
import { getPedalTypeDisplayColor } from "./pedal-type-colors"
import type { Pedal } from "./pedals.types"

type Variant = "thumbnail" | "detail"

type BlueprintStyle = React.CSSProperties & {
  "--pedal-type-color": string
}

/** Scale projected model units into the SVG drawing space. */
const SCALE = 1.7

function pointsAttr(points: BlueprintPoint2D[]) {
  return points
    .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    .join(" ")
}

interface IoRow {
  x: number
  y: number
  text: string
  direction: -1 | 1
}

const ioRows: IoRow[] = [
  { x: -19, y: -13, text: "OUTPUT B", direction: -1 },
  { x: -19, y: -8, text: "OUTPUT A", direction: -1 },
  { x: 19, y: -13, text: "INPUT B", direction: 1 },
  { x: 19, y: -8, text: "INPUT A", direction: 1 },
  { x: 22, y: -3, text: "EXP", direction: 1 },
]

export function PedalBlueprint({
  pedal,
  template,
  variant,
}: {
  pedal: Pedal
  template: BlueprintTemplate
  variant: Variant
}) {
  const isDetail = variant === "detail"
  const body = template.body

  const project = React.useCallback(
    (x: number, y: number, z = 0): BlueprintPoint2D => {
      const projected = projectBlueprintPoint({ x, y, z }, 0)
      return { x: projected.x * SCALE, y: projected.y * SCALE }
    },
    []
  )
  const onTop = React.useCallback(
    (x: number, y: number, lift = 0) =>
      project(x, y, topHeightAt(y, body) + lift),
    [body, project]
  )

  const geometry = React.useMemo(() => {
    const footprint = footprintOutline(
      body.halfWidth,
      body.halfLength,
      body.corner
    )
    const top = footprint.map((point) => onTop(point.x, point.y))
    const bottom = footprint.map((point) => project(point.x, point.y, 0))
    const skirt = lowerHullSkirt(top, bottom)

    const junctionLeft = onTop(-body.halfWidth + 3, body.junctionY)
    const junctionRight = onTop(body.halfWidth - 3, body.junctionY)

    const panelPlan = [
      { x: -body.halfWidth + 6, y: body.panelBackY },
      { x: body.halfWidth - 6, y: body.panelBackY },
      { x: body.halfWidth - 6, y: body.panelFrontY },
      { x: -body.halfWidth + 6, y: body.panelFrontY },
    ]
    const panelTop = panelPlan.map((point) =>
      onTop(point.x, point.y, body.panelRaise)
    )
    const panelBottom = panelPlan.map((point) => onTop(point.x, point.y))
    const panelWalls = [
      [2, 3],
      [3, 0],
      [1, 2],
    ].map(([a, b]) => [
      panelTop[a],
      panelTop[b],
      panelBottom[b],
      panelBottom[a],
    ])

    const knobCount = template.controls.length
    const knobSpan = 23
    const knobY = (body.panelBackY + body.panelFrontY) / 2 + 1
    const knobXs = template.controls.map((_, index) =>
      knobCount <= 1 ? 0 : -knobSpan + (2 * knobSpan * index) / (knobCount - 1)
    )
    const knobs = knobXs.map((x) => onTop(x, knobY, body.panelRaise))
    const led = onTop(-26, body.panelBackY + 3, body.panelRaise)

    const padCenterY = (body.padBackY + body.padFrontY) / 2
    const padHalfLength = (body.padFrontY - body.padBackY) / 2
    const padFootprint = footprintOutline(
      body.halfWidth - 7,
      padHalfLength,
      9,
      3,
      padCenterY
    )
    const padTop = padFootprint.map((point) =>
      onTop(point.x, point.y, body.padRaise)
    )
    const padBottom = padFootprint.map((point) => onTop(point.x, point.y))
    const padSkirt = lowerHullSkirt(padTop, padBottom)
    const padInner = footprintOutline(
      body.halfWidth - 11,
      padHalfLength - 4,
      7,
      3,
      padCenterY
    ).map((point) => onTop(point.x, point.y, body.padRaise))

    // Only the right side wall faces the viewer in this 3/4 view, so the jacks
    // on the far (left) wall are intentionally omitted instead of showing
    // through the body as floating holes.
    const jacks = [
      project(body.halfWidth, -4, body.backHeight * 0.52),
      project(body.halfWidth, 7, topHeightAt(7, body) * 0.52),
    ]
    const screw = project(0, body.halfLength + 2, body.toeHeight * 0.18)

    const bounds = [...top, ...bottom, ...padTop, screw]
    const xs = bounds.map((point) => point.x)
    const ys = bounds.map((point) => point.y)
    const pad = 12
    const minX = Math.min(...xs) - pad
    const minY = Math.min(...ys) - pad
    const viewBox = `${minX.toFixed(1)} ${minY.toFixed(1)} ${(
      Math.max(...xs) -
      minX +
      pad
    ).toFixed(1)} ${(Math.max(...ys) - minY + pad).toFixed(1)}`

    return {
      top,
      skirt,
      junctionLeft,
      junctionRight,
      panelTop,
      panelWalls,
      knobs,
      knobXs,
      knobY,
      led,
      padTop,
      padSkirt,
      padInner,
      padCenterY,
      jacks,
      screw,
      viewBox,
    }
  }, [body, onTop, project, template.controls])

  const stroke = isDetail ? 1.5 : 1.4
  const knobRadius = isDetail ? 8 : 7.4

  const yaw = 24
  const effectName = template.effectName || pedal.type.name
  const modelName = template.modelName || pedal.model

  // Matrices that lay text flat on a surface so wordmarks share the projected
  // slope of the pedal faces instead of floating as a rotated overlay.
  const planeMatrix = React.useCallback(
    (slope: number, x: number, y: number, lift = 0) => {
      const basis = surfaceBasis(slope)
      const anchor = onTop(x, y, lift)
      return [
        `matrix(${(basis.ex.x * SCALE).toFixed(4)}`,
        `${(basis.ex.y * SCALE).toFixed(4)}`,
        `${(basis.ey.x * SCALE).toFixed(4)}`,
        `${(basis.ey.y * SCALE).toFixed(4)}`,
        `${anchor.x.toFixed(2)}`,
        `${anchor.y.toFixed(2)})`,
      ].join(" ")
    },
    [onTop]
  )
  const ramp = rampSlope(body)
  // Font sizes are authored in screen units then divided by SCALE because the
  // plane matrix scales local coordinates back up.
  const fs = (size: number) => size / SCALE

  const rootClassName = [
    "relative flex items-center justify-center overflow-hidden border border-cyan-950/10 text-[#0b3038] shadow-[inset_0_1px_0_rgb(255_255_255_/_0.72)] transition-[border-color,background-color] duration-200 group-hover/link:border-cyan-950/25 dark:border-cyan-200/15 dark:text-cyan-100 motion-reduce:transition-none",
    isDetail
      ? "h-[270px] w-full p-3 sm:h-[360px] sm:p-4"
      : "aspect-[4/3] min-h-36 p-4",
  ].join(" ")
  const pedalTypeColor = getPedalTypeDisplayColor(pedal.type.slug)
  const rootStyle: BlueprintStyle = {
    "--pedal-type-color": pedalTypeColor,
    backgroundColor: `color-mix(in srgb, ${pedalTypeColor} ${
      isDetail ? 15 : 20
    }%, var(--background))`,
  }

  return (
    <div
      aria-label={`${pedal.brand} ${pedal.model} blueprint`}
      className={rootClassName}
      data-pedal-type={pedal.type.slug}
      role="group"
      style={rootStyle}
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-20 h-1 bg-[var(--pedal-type-color)] opacity-90"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-80"
        style={{
          backgroundImage:
            "linear-gradient(color-mix(in srgb, var(--pedal-type-color) 30%, rgb(43 95 113 / 0.12)) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--pedal-type-color) 30%, rgb(43 95 113 / 0.12)) 1px, transparent 1px)",
          backgroundSize: isDetail ? "20px 20px" : "18px 18px",
        }}
      />
      <svg
        aria-hidden="true"
        className="relative z-10 h-full w-full drop-shadow-[0_16px_22px_rgb(21_59_69/0.14)]"
        viewBox={geometry.viewBox}
      >
        <g data-blueprint-layer="pedal-shell">
          <polygon
            fill="currentColor"
            fillOpacity={0.1}
            points={pointsAttr(geometry.skirt)}
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth={stroke}
          />
          <polygon
            className="fill-[#eef6f3] dark:fill-[#13302a]"
            points={pointsAttr(geometry.top)}
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth={stroke}
          />
          <line
            stroke="currentColor"
            strokeOpacity={0.55}
            strokeWidth={stroke * 0.8}
            x1={geometry.junctionLeft.x}
            x2={geometry.junctionRight.x}
            y1={geometry.junctionLeft.y}
            y2={geometry.junctionRight.y}
          />
        </g>

        <g data-blueprint-layer="control-panel">
          {geometry.panelWalls.map((wall, index) => (
            <polygon
              fill="currentColor"
              fillOpacity={0.13}
              key={`panel-wall-${index}`}
              points={pointsAttr(wall)}
              stroke="currentColor"
              strokeLinejoin="round"
              strokeWidth={stroke * 0.7}
            />
          ))}
          <polygon
            className="fill-[#f6fbf9] dark:fill-[#1b332e]"
            points={pointsAttr(geometry.panelTop)}
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth={stroke * 0.85}
          />
          <circle
            cx={geometry.led.x}
            cy={geometry.led.y}
            fill="currentColor"
            fillOpacity={0.6}
            r={1.7}
          />
          {geometry.knobs.map((knob, index) => (
            <g
              data-control={template.controls[index].id}
              key={template.controls[index].id}
            >
              <ellipse
                cx={knob.x + 1.6}
                cy={knob.y + 3}
                fill="rgb(0 0 0 / 0.14)"
                rx={knobRadius}
                ry={knobRadius * 0.45}
              />
              <circle
                className="fill-[#f4faf7] dark:fill-[#16332d]"
                cx={knob.x}
                cy={knob.y}
                r={knobRadius}
                stroke="currentColor"
                strokeWidth={stroke}
              />
              <line
                stroke="currentColor"
                strokeWidth={1.1}
                x1={knob.x}
                x2={knob.x}
                y1={knob.y}
                y2={knob.y - knobRadius + 1}
              />
              {isDetail ? (
                <text
                  fill="currentColor"
                  fillOpacity={0.75}
                  fontSize={fs(4)}
                  fontWeight={700}
                  textAnchor="middle"
                  transform={planeMatrix(
                    0,
                    geometry.knobXs[index],
                    geometry.knobY - 7.5,
                    body.panelRaise
                  )}
                  x={0}
                  y={0}
                >
                  {template.controls[index].label}
                </text>
              ) : null}
            </g>
          ))}
        </g>

        <g data-blueprint-layer="footswitch">
          <polygon
            fill="currentColor"
            fillOpacity={0.1}
            points={pointsAttr(geometry.padSkirt)}
            stroke="none"
          />
          <polygon
            className="fill-[#f1f8f4] dark:fill-[#16302a]"
            points={pointsAttr(geometry.padTop)}
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth={stroke * 0.9}
          />
          <polygon
            fill="none"
            points={pointsAttr(geometry.padInner)}
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeWidth={1}
          />
        </g>

        <g data-blueprint-layer="hardware">
          {geometry.jacks.map((jack, index) => (
            <ellipse
              cx={jack.x}
              cy={jack.y}
              fill="currentColor"
              fillOpacity={0.18}
              key={`jack-${index}`}
              rx={2.2}
              ry={3.4}
              stroke="currentColor"
              strokeWidth={1}
              transform={`rotate(${yaw} ${jack.x.toFixed(2)} ${jack.y.toFixed(2)})`}
            />
          ))}
          <circle
            className="fill-[#f6fbf9] dark:fill-[#1b332e]"
            cx={geometry.screw.x}
            cy={geometry.screw.y}
            r={2.6}
            stroke="currentColor"
            strokeWidth={1.1}
          />
        </g>

        {isDetail && template.showIoLabels ? (
          <g data-blueprint-layer="detail-engineering" fill="currentColor">
            {ioRows.map((row) => {
              const label =
                row.direction < 0 ? `\u2190 ${row.text}` : `${row.text} \u2192`
              return (
                <text
                  fillOpacity={0.72}
                  fontSize={fs(3.6)}
                  fontWeight={700}
                  key={row.text}
                  textAnchor={row.direction < 0 ? "start" : "end"}
                  transform={planeMatrix(ramp, row.x, row.y)}
                  x={0}
                  y={0}
                >
                  {label}
                </text>
              )
            })}
            <text
              fillOpacity={0.6}
              fontSize={fs(7)}
              fontWeight={800}
              letterSpacing={fs(1.5)}
              textAnchor="middle"
              transform={planeMatrix(
                ramp,
                0,
                geometry.padCenterY,
                body.padRaise
              )}
              x={0}
              y={0}
            >
              {pedal.brand.toUpperCase()}
            </text>
          </g>
        ) : null}

        <g data-blueprint-layer="branding" fill="currentColor">
          <text
            data-blueprint-effect-label="true"
            fillOpacity={0.88}
            fontSize={fs(14.5)}
            fontStyle="italic"
            fontWeight={800}
            textAnchor="middle"
            transform={planeMatrix(ramp, -4, 4)}
            x={0}
            y={0}
          >
            {effectName}
          </text>
          <text
            data-blueprint-model-label="true"
            fillOpacity={0.72}
            fontSize={fs(6)}
            fontWeight={700}
            textAnchor="middle"
            transform={planeMatrix(ramp, 20, 9)}
            x={0}
            y={0}
          >
            {modelName}
          </text>
        </g>
      </svg>
    </div>
  )
}
