export interface BlueprintPoint2D {
  x: number
  y: number
}

export interface BlueprintPoint3D {
  x: number
  y: number
  z: number
}

/**
 * Wedge body for a Boss-style compact pedal: a box whose top surface is flat
 * across the raised control panel at the back and then slopes down toward the
 * front footswitch toe. All units are abstract "model" millimetres centred on
 * the body; the SVG viewBox is derived from the projected bounds.
 */
export interface WedgeBody {
  halfWidth: number
  halfLength: number
  corner: number
  /** top-surface height at the back edge (tallest point) */
  backHeight: number
  /** top-surface height at the front toe (lowest point) */
  toeHeight: number
  /** plan-y where the flat panel meets the sloped ramp */
  junctionY: number
}

const MAX_YAW = 24
const DEFAULT_YAW_DEGREES = 24
const DEPTH_TILT = 0.66
const HEIGHT_SCALE = 0.92

function degreesToRadians(degrees: number) {
  return (degrees * Math.PI) / 180
}

export function resolveYaw(yaw: number) {
  return Math.max(-MAX_YAW, Math.min(MAX_YAW, yaw))
}

/**
 * Project a 3D model point onto the 2D blueprint plane using a fixed top-down
 * 3/4 oblique view. Yaw rotates the body around its vertical axis within a
 * bounded range so the view stays readable.
 */
export function projectBlueprintPoint(
  point: BlueprintPoint3D,
  yaw = 0
): BlueprintPoint2D {
  const angle = degreesToRadians(DEFAULT_YAW_DEGREES + resolveYaw(yaw))
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const rotatedX = point.x * cos - point.y * sin
  const rotatedY = point.x * sin + point.y * cos

  return {
    x: rotatedX,
    y: rotatedY * DEPTH_TILT - point.z * HEIGHT_SCALE,
  }
}

/** Slope (dz/dy) of the wedge ramp surface; flat panel has slope 0. */
export function rampSlope(body: WedgeBody) {
  const span = body.halfLength - body.junctionY
  return span === 0 ? 0 : -(body.backHeight - body.toeHeight) / span
}

/**
 * Screen-space basis vectors for text/graphics that should lie flat on a
 * surface with a given dz/dy slope. Multiply by the drawing scale to build an
 * SVG `matrix(...)` transform so wordmarks follow the projected surface instead
 * of floating as a flat overlay.
 */
export function surfaceBasis(slope = 0, yaw = 0) {
  const angle = degreesToRadians(DEFAULT_YAW_DEGREES + resolveYaw(yaw))
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  return {
    ex: { x: cos, y: sin * DEPTH_TILT },
    ey: { x: -sin, y: cos * DEPTH_TILT - HEIGHT_SCALE * slope },
  }
}

/** Height of the wedge top surface at a given plan-y. */
export function topHeightAt(y: number, body: WedgeBody) {
  if (y <= body.junctionY) {
    return body.backHeight
  }

  const span = body.halfLength - body.junctionY
  const t = span === 0 ? 0 : (y - body.junctionY) / span

  return body.backHeight - (body.backHeight - body.toeHeight) * t
}

/** Sampled rounded-rectangle outline in plan coordinates. */
export function footprintOutline(
  halfWidth: number,
  halfLength: number,
  corner: number,
  segmentsPerCorner = 3,
  centerY = 0
): BlueprintPoint2D[] {
  const points: BlueprintPoint2D[] = []
  const corners = [
    { cx: halfWidth - corner, cy: halfLength - corner, start: 0 },
    { cx: -halfWidth + corner, cy: halfLength - corner, start: 90 },
    { cx: -halfWidth + corner, cy: -halfLength + corner, start: 180 },
    { cx: halfWidth - corner, cy: -halfLength + corner, start: 270 },
  ]

  for (const cornerSpec of corners) {
    for (let step = 0; step <= segmentsPerCorner; step++) {
      const angle = degreesToRadians(cornerSpec.start + (90 * step) / segmentsPerCorner)
      points.push({
        x: cornerSpec.cx + corner * Math.cos(angle),
        y: centerY + cornerSpec.cy + corner * Math.sin(angle),
      })
    }
  }

  return points
}

/**
 * Build the visible side-wall band of an extruded shape by walking the lower
 * (front-facing) hull of the projected top outline down to its base outline.
 * This keeps the silhouette clean with only two visible vertical edges instead
 * of one faceted quad per sampled segment.
 */
export function lowerHullSkirt(
  top: BlueprintPoint2D[],
  bottom: BlueprintPoint2D[]
): BlueprintPoint2D[] {
  if (top.length === 0) {
    return []
  }

  let leftIndex = 0
  let rightIndex = 0
  top.forEach((point, index) => {
    if (point.x < top[leftIndex].x) {
      leftIndex = index
    }
    if (point.x > top[rightIndex].x) {
      rightIndex = index
    }
  })

  const arcBetween = (from: number, to: number) => {
    const indices: number[] = []
    let index = from
    for (;;) {
      indices.push(index)
      if (index === to) {
        break
      }
      index = (index + 1) % top.length
    }
    return indices
  }

  const first = arcBetween(leftIndex, rightIndex)
  const second = arcBetween(rightIndex, leftIndex)
  const averageY = (indices: number[]) =>
    indices.reduce((sum, index) => sum + top[index].y, 0) / indices.length
  const frontArc = averageY(first) > averageY(second) ? first : second

  return [
    ...frontArc.map((index) => top[index]),
    ...frontArc
      .slice()
      .reverse()
      .map((index) => bottom[index]),
  ]
}
