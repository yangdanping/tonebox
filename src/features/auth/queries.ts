import { queryOptions } from "@tanstack/react-query"

import { getCurrentUser } from "./api"

const AUTH_STALE_TIME_MS = 30_000

export const authKeys = {
  me() {
    return ["auth", "me"] as const
  },
}

export function currentUserQueryOptions() {
  return queryOptions({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => getCurrentUser({ signal }),
    retry: false,
    staleTime: AUTH_STALE_TIME_MS,
  })
}
