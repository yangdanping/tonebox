export type AsciiImageEffect = "diamond"
export type AsciiImageColorMode = "source" | "monochrome"
export type AsciiImageFit = "cover" | "contain"

export interface AsciiImageOptionsInput {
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
}

export interface AsciiImageOptions {
  effect: AsciiImageEffect
  cellSize: number
  contrast: number
  brightness: number
  colorMode: AsciiImageColorMode
  foreground: string
  background: string
  backdropOpacity: number
  fit: AsciiImageFit
  focalPoint: { x: number; y: number }
  maxDevicePixelRatio: number
}

export interface ImagePlacement {
  sourceX: number
  sourceY: number
  sourceWidth: number
  sourceHeight: number
  destinationX: number
  destinationY: number
  destinationWidth: number
  destinationHeight: number
}

const DEFAULT_OPTIONS: AsciiImageOptions = {
  effect: "diamond",
  cellSize: 10,
  contrast: 1.18,
  brightness: 0,
  colorMode: "source",
  foreground: "#f5f5f5",
  background: "#080808",
  backdropOpacity: 0.24,
  fit: "cover",
  focalPoint: { x: 0.5, y: 0.5 },
  maxDevicePixelRatio: 2,
}

function clamp(value: number, minimum: number, maximum: number) {
  if (!Number.isFinite(value)) {
    return minimum
  }

  return Math.min(Math.max(value, minimum), maximum)
}

function withDefault(
  value: number | undefined,
  fallback: number,
  minimum: number,
  maximum: number
) {
  return value === undefined
    ? fallback
    : clamp(value, minimum, maximum)
}

export function resolveAsciiImageOptions(
  input: AsciiImageOptionsInput = {}
): AsciiImageOptions {
  return {
    effect: input.effect ?? DEFAULT_OPTIONS.effect,
    cellSize: withDefault(input.cellSize, DEFAULT_OPTIONS.cellSize, 4, 40),
    contrast: withDefault(input.contrast, DEFAULT_OPTIONS.contrast, 0.5, 2),
    brightness: withDefault(input.brightness, DEFAULT_OPTIONS.brightness, -1, 1),
    colorMode: input.colorMode ?? DEFAULT_OPTIONS.colorMode,
    foreground: input.foreground ?? DEFAULT_OPTIONS.foreground,
    background: input.background ?? DEFAULT_OPTIONS.background,
    backdropOpacity: withDefault(
      input.backdropOpacity,
      DEFAULT_OPTIONS.backdropOpacity,
      0,
      1
    ),
    fit: input.fit ?? DEFAULT_OPTIONS.fit,
    focalPoint: {
      x: withDefault(input.focalPoint?.x, DEFAULT_OPTIONS.focalPoint.x, 0, 1),
      y: withDefault(input.focalPoint?.y, DEFAULT_OPTIONS.focalPoint.y, 0, 1),
    },
    maxDevicePixelRatio: withDefault(
      input.maxDevicePixelRatio,
      DEFAULT_OPTIONS.maxDevicePixelRatio,
      1,
      3
    ),
  }
}

export function getImagePlacement({
  sourceWidth,
  sourceHeight,
  targetWidth,
  targetHeight,
  fit,
  focalPoint,
}: {
  sourceWidth: number
  sourceHeight: number
  targetWidth: number
  targetHeight: number
  fit: AsciiImageFit
  focalPoint: { x: number; y: number }
}): ImagePlacement {
  if (
    sourceWidth <= 0 ||
    sourceHeight <= 0 ||
    targetWidth <= 0 ||
    targetHeight <= 0
  ) {
    throw new Error("ASCII image dimensions must be greater than zero")
  }

  if (fit === "contain") {
    const scale = Math.min(
      targetWidth / sourceWidth,
      targetHeight / sourceHeight
    )
    const destinationWidth = sourceWidth * scale
    const destinationHeight = sourceHeight * scale

    return {
      sourceX: 0,
      sourceY: 0,
      sourceWidth,
      sourceHeight,
      destinationX: (targetWidth - destinationWidth) * focalPoint.x,
      destinationY: (targetHeight - destinationHeight) * focalPoint.y,
      destinationWidth,
      destinationHeight,
    }
  }

  const sourceAspect = sourceWidth / sourceHeight
  const targetAspect = targetWidth / targetHeight
  let croppedWidth = sourceWidth
  let croppedHeight = sourceHeight

  if (sourceAspect > targetAspect) {
    croppedWidth = sourceHeight * targetAspect
  } else {
    croppedHeight = sourceWidth / targetAspect
  }

  return {
    sourceX: (sourceWidth - croppedWidth) * focalPoint.x,
    sourceY: (sourceHeight - croppedHeight) * focalPoint.y,
    sourceWidth: croppedWidth,
    sourceHeight: croppedHeight,
    destinationX: 0,
    destinationY: 0,
    destinationWidth: targetWidth,
    destinationHeight: targetHeight,
  }
}

function adjustChannel(value: number, contrast: number, brightness: number) {
  const normalized = value / 255
  const adjusted = (normalized - 0.5) * contrast + 0.5 + brightness

  return Math.round(clamp(adjusted, 0, 1) * 255)
}

export function getDiamondSample({
  red,
  green,
  blue,
  alpha,
  cellSize,
  contrast,
  brightness,
}: {
  red: number
  green: number
  blue: number
  alpha: number
  cellSize: number
  contrast: number
  brightness: number
}) {
  const adjustedRed = adjustChannel(red, contrast, brightness)
  const adjustedGreen = adjustChannel(green, contrast, brightness)
  const adjustedBlue = adjustChannel(blue, contrast, brightness)
  const adjustedAlpha = clamp(alpha / 255, 0, 1)
  const luminance =
    (0.2126 * adjustedRed +
      0.7152 * adjustedGreen +
      0.0722 * adjustedBlue) /
    255

  return {
    color: `rgb(${adjustedRed} ${adjustedGreen} ${adjustedBlue} / ${adjustedAlpha})`,
    luminance,
    radius: cellSize * (0.08 + luminance * 0.6),
  }
}

export function drawAsciiImage({
  canvas,
  image,
  width,
  height,
  devicePixelRatio,
  options,
  createSamplingCanvas = () => document.createElement("canvas"),
}: {
  canvas: HTMLCanvasElement
  image: HTMLImageElement
  width: number
  height: number
  devicePixelRatio: number
  options: AsciiImageOptions
  createSamplingCanvas?: () => HTMLCanvasElement
}) {
  if (width <= 0 || height <= 0) {
    return
  }

  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Canvas 2D is unavailable")
  }

  const ratio = Math.min(
    Math.max(devicePixelRatio || 1, 1),
    options.maxDevicePixelRatio
  )
  const logicalWidth = Math.max(1, Math.round(width))
  const logicalHeight = Math.max(1, Math.round(height))
  canvas.width = Math.round(logicalWidth * ratio)
  canvas.height = Math.round(logicalHeight * ratio)

  const samplingCanvas = createSamplingCanvas()
  samplingCanvas.width = logicalWidth
  samplingCanvas.height = logicalHeight
  const samplingContext = samplingCanvas.getContext("2d", {
    willReadFrequently: true,
  })
  if (!samplingContext) {
    throw new Error("Sampling Canvas 2D is unavailable")
  }

  const placement = getImagePlacement({
    sourceWidth: image.naturalWidth,
    sourceHeight: image.naturalHeight,
    targetWidth: logicalWidth,
    targetHeight: logicalHeight,
    fit: options.fit,
    focalPoint: options.focalPoint,
  })

  samplingContext.clearRect(0, 0, logicalWidth, logicalHeight)
  samplingContext.fillStyle = options.background
  samplingContext.fillRect(0, 0, logicalWidth, logicalHeight)
  samplingContext.imageSmoothingEnabled = true
  samplingContext.imageSmoothingQuality = "high"
  samplingContext.drawImage(
    image,
    placement.sourceX,
    placement.sourceY,
    placement.sourceWidth,
    placement.sourceHeight,
    placement.destinationX,
    placement.destinationY,
    placement.destinationWidth,
    placement.destinationHeight
  )

  const imageData = samplingContext.getImageData(
    0,
    0,
    logicalWidth,
    logicalHeight
  )

  context.setTransform(1, 0, 0, 1, 0, 0)
  context.clearRect(0, 0, canvas.width, canvas.height)
  context.scale(ratio, ratio)
  context.fillStyle = options.background
  context.fillRect(0, 0, logicalWidth, logicalHeight)

  if (options.backdropOpacity > 0) {
    context.save()
    context.globalAlpha = options.backdropOpacity
    context.drawImage(samplingCanvas, 0, 0, logicalWidth, logicalHeight)
    context.restore()
  }

  const { cellSize } = options

  for (let y = cellSize / 2; y < logicalHeight; y += cellSize) {
    for (let x = cellSize / 2; x < logicalWidth; x += cellSize) {
      const sampleX = Math.min(Math.floor(x), logicalWidth - 1)
      const sampleY = Math.min(Math.floor(y), logicalHeight - 1)
      const offset = (sampleY * logicalWidth + sampleX) * 4
      const sample = getDiamondSample({
        red: imageData.data[offset],
        green: imageData.data[offset + 1],
        blue: imageData.data[offset + 2],
        alpha: imageData.data[offset + 3],
        cellSize,
        contrast: options.contrast,
        brightness: options.brightness,
      })

      context.fillStyle =
        options.colorMode === "monochrome" ? options.foreground : sample.color
      context.beginPath()
      context.moveTo(x, y - sample.radius)
      context.lineTo(x + sample.radius, y)
      context.lineTo(x, y + sample.radius)
      context.lineTo(x - sample.radius, y)
      context.closePath()
      context.fill()
    }
  }
}
