import { useMutation, useQueryClient } from "@tanstack/react-query"

import { AppLink } from "@/components/AppLink"
import { buttonVariants, Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"
import { loginPath, preserveLocale } from "@/lib/navigation"
import { cn } from "@/lib/utils"

import { logout } from "./api"
import type { AuthUser } from "./auth.types"
import { setSession } from "./queries"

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
      setSession(queryClient, null)
      onNavigate(preserveLocale("/"))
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
  const linkClassName = cn(
    buttonVariants({ variant: "ghost", size: "sm" }),
    "px-2 underline-offset-4 aria-[current=page]:underline",
    overlay &&
      "text-white hover:bg-white/15 hover:text-white focus-visible:border-white/70 focus-visible:ring-white/30"
  )

  if (!user) {
    return (
      <nav aria-label={t("auth.accountNavigation")}>
        <AppLink
          className={linkClassName}
          href={loginPath()}
          onNavigate={onNavigate}
        >
          {t("auth.login")}
        </AppLink>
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
          "min-w-0 px-1 text-sm font-medium wrap-anywhere text-muted-foreground",
          overlay && "text-white/80"
        )}
      >
        {user.displayName}
      </span>
      {destinations.map(({ label, path }) => (
        <AppLink
          aria-current={window.location.pathname === path ? "page" : undefined}
          className={linkClassName}
          href={
            window.location.pathname === path
              ? path + window.location.search
              : path
          }
          key={path}
          onNavigate={onNavigate}
        >
          {label}
        </AppLink>
      ))}
      <Button
        className={cn(
          "px-2",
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
