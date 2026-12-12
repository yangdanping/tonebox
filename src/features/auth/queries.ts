import { queryOptions, type QueryClient } from "@tanstack/react-query"

import { getCurrentUser } from "./api"
import type { AuthUser } from "./auth.types"

const sessionChanges =
  typeof window !== "undefined" && window.BroadcastChannel
    ? new window.BroadcastChannel("tonebox-session")
    : null

export const authKeys = {
  me() {
    return ["auth", "me"] as const
  },
}

function clearPrivateData(client: QueryClient) {
  for (const key of ["orders", "admin-orders", "admin-inventory"]) {
    client.removeQueries({ queryKey: [key] })
  }
}

export function setSession(client: QueryClient, user: AuthUser | null) {
  void client.cancelQueries({ queryKey: authKeys.me() })
  clearPrivateData(client)
  client.setQueryData(authKeys.me(), user)
  sessionChanges?.postMessage("changed")
}

export function watchSession(client: QueryClient) {
  function refresh() {
    // Cookies are shared across tabs. Read the identity from the API.
    clearPrivateData(client)
    void client.resetQueries({ queryKey: authKeys.me() })
  }
  sessionChanges?.addEventListener("message", refresh)
  return () => sessionChanges?.removeEventListener("message", refresh)
}

export function currentUserQueryOptions() {
  return queryOptions({
    queryKey: authKeys.me(),
    queryFn: async ({ client, signal }) => {
      const user = await getCurrentUser({ signal })
      const previous = client.getQueryData<AuthUser | null>(authKeys.me())
      if (
        previous &&
        (previous.id !== user?.id || previous.role !== user.role)
      ) {
        clearPrivateData(client)
      }
      return user
    },
    retry: false,
    refetchOnWindowFocus: "always",
    staleTime: 30_000,
  })
}
