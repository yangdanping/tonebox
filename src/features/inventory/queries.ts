import { queryOptions } from "@tanstack/react-query"

import { listPedalUnits } from "./api"

export const inventoryKeys = {
  list() {
    return ["admin-inventory", "list"] as const
  },
}

export function adminInventoryQueryOptions() {
  return queryOptions({
    queryKey: inventoryKeys.list(),
    queryFn: ({ signal }) => listPedalUnits({ signal }),
    staleTime: 10_000,
  })
}
