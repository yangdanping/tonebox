import type { CSSProperties } from "react"

export const PEDAL_TYPE_COLORS = {
  delay: "#c4bbad",
  reverb: "#948d86",
  fuzz: "#9ba6af",
  overdrive: "#f6cf5f",
  chorus: "#9fc8e2",
} as const

export const PEDAL_TYPE_DISPLAY_COLORS = {
  ...PEDAL_TYPE_COLORS,
  delay: "#d8c7ad",
  reverb: "#766d7d",
} as const

const PEDAL_TYPE_COLOR_ALIASES = {
  drive: "overdrive",
  modulation: "chorus",
} as const

const DEFAULT_PEDAL_TYPE_COLOR = "#a1a1aa"

type PedalTypeColorName = keyof typeof PEDAL_TYPE_COLORS

export type PedalTypeColorStyle = CSSProperties & {
  "--pedal-type-color": string
}

export type PedalTypeThemeStyle = PedalTypeColorStyle & {
  borderColor: string
}

function colorName(slug: string) {
  const key = slug.trim().toLowerCase()
  const name = Object.hasOwn(PEDAL_TYPE_COLOR_ALIASES, key)
    ? PEDAL_TYPE_COLOR_ALIASES[key as keyof typeof PEDAL_TYPE_COLOR_ALIASES]
    : key
  return Object.hasOwn(PEDAL_TYPE_COLORS, name)
    ? (name as PedalTypeColorName)
    : null
}

export function getPedalTypeColor(slug: string) {
  const key = colorName(slug)
  return key ? PEDAL_TYPE_COLORS[key] : DEFAULT_PEDAL_TYPE_COLOR
}

export function getPedalTypeDisplayColor(slug: string) {
  const key = colorName(slug)
  return key ? PEDAL_TYPE_DISPLAY_COLORS[key] : DEFAULT_PEDAL_TYPE_COLOR
}

export function getPedalTypeColorStyle(
  slug: string,
  active = false
): PedalTypeColorStyle {
  const color = getPedalTypeDisplayColor(slug)
  const isReverb = slug.trim().toLowerCase() === "reverb"

  return {
    "--pedal-type-color": color,
    backgroundColor: active
      ? color
      : `color-mix(in srgb, ${color} 12%, transparent)`,
    borderColor: active
      ? color
      : `color-mix(in srgb, ${color} 52%, transparent)`,
    color: active ? (isReverb ? "#f8fafc" : "#171717") : "var(--foreground)",
  }
}

export function getPedalTypeThemeStyle(slug: string): PedalTypeThemeStyle {
  const color = getPedalTypeDisplayColor(slug)

  return {
    "--pedal-type-color": color,
    borderColor: `color-mix(in srgb, ${color} 32%, var(--border))`,
  }
}
