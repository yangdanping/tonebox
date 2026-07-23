import * as React from "react"

import { cn } from "@/lib/utils"

import {
  drawAsciiImage,
  resolveAsciiImageOptions,
  type AsciiImageOptionsInput,
} from "./ascii-image"

export interface AsciiImageProps
  extends Omit<React.ComponentProps<"figure">, "children">,
    AsciiImageOptionsInput {
  src: string
  alt: string
  crossOrigin?: "anonymous" | "use-credentials"
  loading?: "eager" | "lazy"
  fetchPriority?: "high" | "low" | "auto"
}

type RenderState = "loading" | "ready" | "fallback"

export function AsciiImage({
  src,
  alt,
  crossOrigin,
  loading = "lazy",
  fetchPriority = "auto",
  effect = "diamond",
  cellSize,
  contrast,
  brightness,
  colorMode,
  foreground,
  background,
  backdropOpacity,
  fit,
  focalPoint,
  maxDevicePixelRatio,
  className,
  style,
  ...figureProps
}: AsciiImageProps) {
  const wrapperRef = React.useRef<HTMLElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const imageRef = React.useRef<HTMLImageElement>(null)
  const frameRef = React.useRef<number | null>(null)
  const sizeRef = React.useRef({ width: 0, height: 0 })
  const [renderState, setRenderState] =
    React.useState<RenderState>("loading")
  const focalPointX = focalPoint?.x
  const focalPointY = focalPoint?.y
  const resolvedOptions = React.useMemo(
    () =>
      resolveAsciiImageOptions({
        effect,
        cellSize,
        contrast,
        brightness,
        colorMode,
        foreground,
        background,
        backdropOpacity,
        fit,
        focalPoint:
          focalPointX === undefined && focalPointY === undefined
            ? undefined
            : {
                x: focalPointX ?? 0.5,
                y: focalPointY ?? 0.5,
              },
        maxDevicePixelRatio,
      }),
    [
      effect,
      cellSize,
      contrast,
      brightness,
      colorMode,
      foreground,
      background,
      backdropOpacity,
      fit,
      focalPointX,
      focalPointY,
      maxDevicePixelRatio,
    ]
  )

  const draw = React.useCallback(() => {
    const canvas = canvasRef.current
    const image = imageRef.current
    const { width, height } = sizeRef.current

    if (
      !canvas ||
      !image ||
      !image.complete ||
      image.naturalWidth === 0 ||
      width === 0 ||
      height === 0
    ) {
      return
    }

    try {
      drawAsciiImage({
        canvas,
        image,
        width,
        height,
        devicePixelRatio: window.devicePixelRatio,
        options: resolvedOptions,
      })
      setRenderState((current) =>
        current === "ready" ? current : "ready"
      )
    } catch {
      setRenderState("fallback")
    }
  }, [resolvedOptions])

  const scheduleDraw = React.useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current)
    }

    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null
      draw()
    })
  }, [draw])

  React.useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) {
      return
    }

    const measure = (width: number, height: number) => {
      const nextWidth = Math.round(width)
      const nextHeight = Math.round(height)

      if (
        nextWidth === sizeRef.current.width &&
        nextHeight === sizeRef.current.height
      ) {
        return
      }

      sizeRef.current = { width: nextWidth, height: nextHeight }
      scheduleDraw()
    }

    const rect = wrapper.getBoundingClientRect()
    measure(rect.width, rect.height)

    if (typeof ResizeObserver === "undefined") {
      const handleWindowResize = () => {
        const nextRect = wrapper.getBoundingClientRect()
        measure(nextRect.width, nextRect.height)
      }

      window.addEventListener("resize", handleWindowResize)

      return () => {
        window.removeEventListener("resize", handleWindowResize)
        if (frameRef.current !== null) {
          cancelAnimationFrame(frameRef.current)
        }
      }
    }

    const resizeObserver = new ResizeObserver(([entry]) => {
      measure(entry.contentRect.width, entry.contentRect.height)
    })
    resizeObserver.observe(wrapper)

    return () => {
      resizeObserver.disconnect()
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current)
      }
    }
  }, [scheduleDraw])

  const handleImageLoad = React.useCallback(() => {
    setRenderState("loading")
    scheduleDraw()
  }, [scheduleDraw])

  const handleImageError = React.useCallback(() => {
    setRenderState("fallback")
  }, [])

  const isFallback = renderState === "fallback"
  const objectPosition = `${resolvedOptions.focalPoint.x * 100}% ${
    resolvedOptions.focalPoint.y * 100
  }%`

  return (
    <figure
      {...figureProps}
      className={cn(
        "relative isolate aspect-video w-full overflow-hidden",
        className
      )}
      data-render-state={renderState}
      ref={wrapperRef}
      style={{ backgroundColor: resolvedOptions.background, ...style }}
    >
      <img
        alt={isFallback ? alt : ""}
        aria-hidden={isFallback ? undefined : "true"}
        className={cn(
          "absolute inset-0 size-full",
          resolvedOptions.fit === "contain"
            ? "object-contain"
            : "object-cover",
          isFallback ? "opacity-100" : "opacity-0"
        )}
        crossOrigin={crossOrigin}
        data-render-state={renderState}
        data-testid="ascii-image-source"
        decoding="async"
        fetchPriority={fetchPriority}
        loading={loading}
        onError={handleImageError}
        onLoad={handleImageLoad}
        ref={imageRef}
        src={src}
        style={{ objectPosition }}
      />
      <canvas
        aria-hidden={isFallback ? "true" : undefined}
        aria-label={isFallback ? undefined : alt}
        className={cn("absolute inset-0 size-full", isFallback && "hidden")}
        data-effect={resolvedOptions.effect}
        ref={canvasRef}
        role={isFallback ? undefined : "img"}
      />
    </figure>
  )
}
