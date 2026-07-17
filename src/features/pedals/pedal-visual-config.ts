import {
  blueprintTemplates,
  genericCompactTemplate,
  type BlueprintTemplate,
} from "./pedal-blueprint-templates"
import type { Pedal } from "./pedals.types"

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
