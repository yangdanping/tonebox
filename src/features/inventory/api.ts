import { requestData, type ApiOptions } from "@/api/http"

import type { PedalInventoryGroup } from "./inventory.types"

export function listPedalUnits(options: ApiOptions = {}) {
  return requestData<PedalInventoryGroup[]>("/admin/pedal-units", options)
}
