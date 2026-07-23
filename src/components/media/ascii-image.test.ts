import { describe, expect, it, vi } from "vitest"

import {
  drawAsciiImage,
  getDiamondSample,
  getImagePlacement,
  resolveAsciiImageOptions,
} from "./ascii-image"

describe("ASCII image rendering primitives", () => {
  it("uses Diamond defaults and clamps unsafe authored values", () => {
    expect(resolveAsciiImageOptions()).toEqual({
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
    })

    expect(
      resolveAsciiImageOptions({
        cellSize: 0,
        contrast: 99,
        brightness: -99,
        backdropOpacity: 9,
        focalPoint: { x: -1, y: 8 },
        maxDevicePixelRatio: 12,
      })
    ).toMatchObject({
      cellSize: 4,
      contrast: 2,
      brightness: -1,
      backdropOpacity: 1,
      focalPoint: { x: 0, y: 1 },
      maxDevicePixelRatio: 3,
    })
  })

  it("calculates cover and contain placement without stretching the source", () => {
    expect(
      getImagePlacement({
        sourceWidth: 378,
        sourceHeight: 240,
        targetWidth: 320,
        targetHeight: 100,
        fit: "cover",
        focalPoint: { x: 0.5, y: 0.58 },
      })
    ).toEqual({
      sourceX: 0,
      sourceY: 70.6875,
      sourceWidth: 378,
      sourceHeight: 118.125,
      destinationX: 0,
      destinationY: 0,
      destinationWidth: 320,
      destinationHeight: 100,
    })

    expect(
      getImagePlacement({
        sourceWidth: 378,
        sourceHeight: 240,
        targetWidth: 320,
        targetHeight: 100,
        fit: "contain",
        focalPoint: { x: 0.5, y: 0.5 },
      })
    ).toEqual({
      sourceX: 0,
      sourceY: 0,
      sourceWidth: 378,
      sourceHeight: 240,
      destinationX: 81.25,
      destinationY: 0,
      destinationWidth: 157.5,
      destinationHeight: 100,
    })
  })

  it("maps brighter samples to larger diamonds", () => {
    const dark = getDiamondSample({
      red: 0,
      green: 0,
      blue: 0,
      alpha: 255,
      cellSize: 10,
      contrast: 1,
      brightness: 0,
    })
    const light = getDiamondSample({
      red: 255,
      green: 255,
      blue: 255,
      alpha: 255,
      cellSize: 10,
      contrast: 1,
      brightness: 0,
    })

    expect(dark.radius).toBeCloseTo(0.8)
    expect(light.radius).toBeCloseTo(6.8)
    expect(light.radius).toBeGreaterThan(dark.radius)
    expect(light.color).toBe("rgb(255 255 255 / 1)")
  })

  it("reads one image buffer and draws one path per visible grid cell", () => {
    const visibleContext = {
      beginPath: vi.fn(),
      clearRect: vi.fn(),
      closePath: vi.fn(),
      drawImage: vi.fn(),
      fill: vi.fn(),
      fillRect: vi.fn(),
      lineTo: vi.fn(),
      moveTo: vi.fn(),
      restore: vi.fn(),
      save: vi.fn(),
      scale: vi.fn(),
      setTransform: vi.fn(),
      fillStyle: "",
      globalAlpha: 1,
      imageSmoothingEnabled: true,
    }
    const sampleContext = {
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      fillRect: vi.fn(),
      getImageData: vi.fn(() => ({
        data: new Uint8ClampedArray(20 * 10 * 4).fill(255),
      })),
      fillStyle: "",
      imageSmoothingEnabled: true,
      imageSmoothingQuality: "low",
    }
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => visibleContext),
    } as unknown as HTMLCanvasElement
    const samplingCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => sampleContext),
    } as unknown as HTMLCanvasElement
    const image = {
      naturalHeight: 10,
      naturalWidth: 20,
    } as HTMLImageElement

    drawAsciiImage({
      canvas,
      image,
      width: 20,
      height: 10,
      devicePixelRatio: 1,
      options: resolveAsciiImageOptions({
        backdropOpacity: 0,
        cellSize: 10,
        contrast: 1,
      }),
      createSamplingCanvas: () => samplingCanvas,
    })

    expect(sampleContext.getImageData).toHaveBeenCalledTimes(1)
    expect(visibleContext.beginPath).toHaveBeenCalledTimes(2)
    expect(visibleContext.fill).toHaveBeenCalledTimes(2)
    expect(canvas.width).toBe(20)
    expect(canvas.height).toBe(10)
  })
})
