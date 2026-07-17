import type { Translate } from "@/i18n/translation"

import type { Pedal, PedalType, ToneTag } from "./pedals.types"

export function getPedalTypeLabel(type: PedalType, t: Translate) {
  return t(`pedalTypes.${type.slug}`, undefined, type.name)
}

export function getToneTagLabel(tag: ToneTag, t: Translate) {
  return t(`toneTags.${tag.slug}`, undefined, tag.name)
}

export function getPedalDescription(pedal: Pedal, t: Translate) {
  return t(`pedals.${pedal.slug}.description`, undefined, pedal.description)
}
