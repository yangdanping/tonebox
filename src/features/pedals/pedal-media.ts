import { getPedalTypeDisplayColor } from "./pedal-type-colors"

const MEDIA_FITS = new Set(["contain", "cover"])
const MEDIA_POSITIONS = new Set(["center", "top", "right", "bottom", "left"])
const HEX_COLOR = /^#[0-9a-f]{6}$/i

export type PedalMediaPresentation = {
  accentColor: string
  fit: "contain" | "cover"
  position: "center" | "top" | "right" | "bottom" | "left"
}

export function getPedalMediaPresentation({
  typeSlug,
  visualConfig,
}: {
  typeSlug: string
  visualConfig: Record<string, unknown>
}): PedalMediaPresentation {
  const authoredAccent = visualConfig.accentColor
  const authoredFit = visualConfig.mediaFit
  const authoredPosition = visualConfig.mediaPosition

  return {
    accentColor:
      typeof authoredAccent === "string" && HEX_COLOR.test(authoredAccent)
        ? authoredAccent
        : getPedalTypeDisplayColor(typeSlug),
    fit:
      typeof authoredFit === "string" && MEDIA_FITS.has(authoredFit)
        ? (authoredFit as PedalMediaPresentation["fit"])
        : "cover",
    position:
      typeof authoredPosition === "string" &&
      MEDIA_POSITIONS.has(authoredPosition)
        ? (authoredPosition as PedalMediaPresentation["position"])
        : "center",
  }
}
