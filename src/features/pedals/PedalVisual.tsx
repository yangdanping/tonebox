import { PedalMedia } from "./PedalMedia"
import type { Pedal } from "./pedals.types"

export function PedalVisual({ pedal }: { pedal: Pedal }) {
  return <PedalMedia pedal={pedal} variant="thumbnail" />
}
