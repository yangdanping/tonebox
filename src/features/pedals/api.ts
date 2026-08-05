import type { Pedal, PedalFilters, PedalType, ToneTag } from "./pedals.types"

import { requestData, type ApiOptions } from "@/api/http"

function toPedalsQuery(filters: PedalFilters) {
  const params = new URLSearchParams()

  if (filters.type) {
    params.set("type", filters.type)
  }

  if (filters.toneTag) {
    params.set("toneTag", filters.toneTag)
  }

  if (filters.q) {
    params.set("q", filters.q)
  }

  if (filters.availableOnly !== undefined) {
    params.set("availableOnly", String(filters.availableOnly))
  }

  const query = params.toString()

  return query ? `?${query}` : ""
}

export function listPedals(
  filters: PedalFilters = {},
  options: ApiOptions = {}
) {
  return requestData<Pedal[]>(`/pedals${toPedalsQuery(filters)}`, options)
}

export function getPedal(id: string, options: ApiOptions = {}) {
  return requestData<Pedal>(`/pedals/${id}`, options)
}

export async function getCatalogFilters(options: ApiOptions = {}) {
  const [toneTags, pedalTypes] = await Promise.all([
    requestData<ToneTag[]>("/tone-tags", options),
    requestData<PedalType[]>("/pedal-types", options),
  ])

  return { toneTags, pedalTypes }
}
