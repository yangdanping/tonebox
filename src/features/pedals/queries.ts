import { queryOptions } from "@tanstack/react-query"

import { getCatalogFilters, getPedal, listPedals } from "./api"
import type { PedalFilters } from "./pedals.types"

const PEDALS_STALE_TIME_MS = 30_000
const CATALOG_FILTERS_STALE_TIME_MS = 300_000

function normalizeListFilters(filters: PedalFilters = {}): PedalFilters {
  return {
    type: filters.type,
    toneTag: filters.toneTag,
    q: filters.q?.trim() ?? "",
    availableOnly: true,
  }
}

export const pedalKeys = {
  list(filters: PedalFilters = {}) {
    const normalized = normalizeListFilters(filters)

    return [
      "pedals",
      "list",
      {
        type: normalized.type ?? null,
        toneTag: normalized.toneTag ?? null,
        q: normalized.q ?? "",
        availableOnly: normalized.availableOnly ?? true,
      },
    ] as const
  },
  detail(id: string) {
    return ["pedals", "detail", id] as const
  },
  filters() {
    return ["pedals", "filters"] as const
  },
}

export function pedalsListQueryOptions(filters: PedalFilters = {}) {
  const normalized = normalizeListFilters(filters)

  return queryOptions({
    queryKey: pedalKeys.list(normalized),
    queryFn: ({ signal }) => listPedals(normalized, { signal }),
    staleTime: PEDALS_STALE_TIME_MS,
  })
}

export function pedalDetailQueryOptions(id: string) {
  return queryOptions({
    queryKey: pedalKeys.detail(id),
    queryFn: ({ signal }) => getPedal(id, { signal }),
    staleTime: PEDALS_STALE_TIME_MS,
  })
}

export function catalogFiltersQueryOptions() {
  return queryOptions({
    queryKey: pedalKeys.filters(),
    queryFn: ({ signal }) => getCatalogFilters({ signal }),
    staleTime: CATALOG_FILTERS_STALE_TIME_MS,
  })
}
