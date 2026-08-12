import { useMutation, useQueryClient } from "@tanstack/react-query"

import { buttonVariants, Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"
import { shouldHandleClientNavigation } from "@/lib/navigation"
import { cn } from "@/lib/utils"

import { logout } from "./api"
import { authKeys } from "./queries"
import type { AuthUser } from "./auth.types"

export function AuthNavigation({
  appearance = "default",
  isLoading = false,
  onNavigate,
  user,
}: {
  appearance?: "default" | "overlay"
  isLoading?: boolean
  onNavigate: (path: string) => void
  user: AuthUser | null
}) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const overlay = appearance === "overlay"
  const logoutMutation = useMutation({
    mutationFn: () => logout(),
    onSuccess: () => {
      queryClient.setQueryData(authKeys.me(), null)
      queryClient.removeQueries({
        predicate: (query) =>
          query.queryKey[0] === "orders" ||
          query.queryKey[0] === "admin-orders" ||
          query.queryKey[0] === "admin-inventory",
      })
      onNavigate("/")
    },
  })

  if (isLoading) {
    return (
      <span
        aria-label={t("auth.loading")}
        className={cn(
          "h-8 w-24 animate-pulse bg-muted motion-reduce:animate-none",
          overlay && "bg-white/20"
        )}
        role="status"
      />
    )
  }

  const destinations =
    user?.role === "admin"
      ? [
          { path: "/admin/orders", label: t("auth.adminOrders") },
          { path: "/admin/inventory", label: t("auth.adminInventory") },
        ]
      : [{ path: "/orders", label: t("auth.myOrders") }]
  const loginReturnTo = `${window.location.pathname}${window.location.search}`
  const loginPath =
    loginReturnTo === "/"
      ? "/login"
      : `/login?${new URLSearchParams({ returnTo: loginReturnTo })}`
  const linkClassName = cn(
    buttonVariants({ variant: "ghost", size: "sm" }),
    overlay &&
      "text-white hover:bg-white/15 hover:text-white focus-visible:border-white/70 focus-visible:ring-white/30"
  )

  const handleLink = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: string
  ) => {
    if (!shouldHandleClientNavigation(event)) {
      return
    }

    event.preventDefault()
    onNavigate(path)
  }

  if (!user) {
    return (
      <nav aria-label={t("auth.accountNavigation")}>
        <a
          className={linkClassName}
          href={loginPath}
          onClick={(event) => handleLink(event, loginPath)}
        >
          {t("auth.login")}
        </a>
      </nav>
    )
  }

  return (
    <nav
      aria-label={t("auth.accountNavigation")}
      className="flex flex-wrap items-center justify-end gap-1"
    >
      <span
        className={cn(
          "px-2 text-sm font-medium text-muted-foreground",
          overlay && "text-white/80"
        )}
      >
        {user.displayName}
      </span>
      {destinations.map(({ label, path }) => (
        <a
          aria-current={window.location.pathname === path ? "page" : undefined}
          className={linkClassName}
          href={path}
          key={path}
          onClick={(event) => handleLink(event, path)}
        >
          {label}
        </a>
      ))}
      <Button
        className={cn(
          overlay &&
            "text-white hover:bg-white/15 hover:text-white focus-visible:border-white/70 focus-visible:ring-white/30"
        )}
        disabled={logoutMutation.isPending}
        onClick={() => logoutMutation.mutate()}
        size="sm"
        type="button"
        variant="ghost"
      >
        {logoutMutation.isPending ? t("auth.loggingOut") : t("auth.logout")}
      </Button>
      {logoutMutation.isError ? (
        <span className="text-sm text-destructive" role="alert">
          {t("auth.logoutFailed")}
        </span>
      ) : null}
    </nav>
  )
}
