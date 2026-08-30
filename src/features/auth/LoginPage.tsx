import * as React from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ClipboardCheck, UserRound } from "lucide-react"

import { ApiError } from "@/api/http"
import { Button } from "@/components/ui/button"
import { ToneBoxBrand } from "@/features/pedals/ToneBoxBrand"
import { useI18n } from "@/i18n/useI18n"
import { shouldHandleClientNavigation } from "@/lib/navigation"

import { devLogin, login } from "./api"
import { LoginBanner } from "./LoginBanner"
import { resolvePostLoginDestination } from "./post-login-navigation"
import { authKeys } from "./queries"
import type { AuthRole } from "./auth.types"

function getPostLoginDestination(role: AuthRole) {
  const returnTo = new URLSearchParams(window.location.search).get("returnTo")

  return resolvePostLoginDestination(returnTo, role, window.location.origin)
}

export function LoginPage({
  isDevelopment = import.meta.env.DEV,
  onNavigate,
}: {
  isDevelopment?: boolean
  onNavigate: (path: string) => void
}) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [username, setUsername] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [selectedRole, setSelectedRole] = React.useState<AuthRole | null>(null)
  const loginMutation = useMutation({
    mutationFn: (input: { username: string; password: string }) => login(input),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me(), user)
      onNavigate(getPostLoginDestination(user.role))
    },
  })
  const devLoginMutation = useMutation({
    mutationFn: (role: AuthRole) => devLogin({ role }),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me(), user)
      onNavigate(getPostLoginDestination(user.role))
    },
  })
  const loginErrorMessage =
    loginMutation.error instanceof ApiError &&
    loginMutation.error.code === "INVALID_CREDENTIALS"
      ? t("auth.invalidCredentials")
      : loginMutation.error instanceof Error
        ? loginMutation.error.message
        : t("auth.loginFailed")
  const devLoginErrorMessage =
    devLoginMutation.error instanceof ApiError &&
    devLoginMutation.error.code === "DEV_ACCOUNT_UNAVAILABLE"
      ? t("auth.devAccountUnavailable")
      : devLoginMutation.error instanceof Error
        ? devLoginMutation.error.message
        : t("auth.devLoginFailed")
  const panelClassName =
    "grid w-full max-w-[26rem] gap-6 border border-border/80 bg-card/95 p-6 text-card-foreground shadow-2xl shadow-black/35 sm:p-8 lg:bg-card lg:shadow-none"

  const handleDevLogin = (role: AuthRole) => {
    setSelectedRole(role)
    devLoginMutation.mutate(role)
  }

  return (
    <main
      className="relative grid min-h-svh overflow-x-hidden bg-black lg:grid-cols-2"
      id="main-content"
    >
      <LoginBanner />

      <div className="absolute top-6 left-6 z-20 text-white sm:top-8 sm:left-8">
        <ToneBoxBrand appearance="overlay" />
      </div>

      <section className="relative z-10 flex min-h-svh items-center justify-center px-4 py-28 sm:px-8 sm:py-24 lg:bg-background lg:text-foreground">
        {isDevelopment ? (
          <div className={panelClassName}>
            <div className="grid gap-2">
              <h2 className="text-xl font-semibold text-balance">
                {t("auth.chooseRole")}
              </h2>
              <p className="text-sm leading-6 text-muted-foreground">
                {t("auth.chooseRoleDescription")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                aria-label={t("auth.enterAsCustomer")}
                className="h-auto min-h-32 flex-col items-start justify-start gap-3 p-4 text-left whitespace-normal"
                disabled={devLoginMutation.isPending}
                onClick={() => handleDevLogin("customer")}
                type="button"
                variant="outline"
              >
                <UserRound aria-hidden="true" className="size-5" />
                <span className="grid gap-1">
                  <span className="text-base font-semibold">
                    {devLoginMutation.isPending && selectedRole === "customer"
                      ? t("auth.loggingInAsCustomer")
                      : t("auth.customerRole")}
                  </span>
                  <span className="text-xs leading-5 font-normal text-muted-foreground">
                    {t("auth.customerRoleDescription")}
                  </span>
                </span>
              </Button>

              <Button
                aria-label={t("auth.enterAsAdmin")}
                className="h-auto min-h-32 flex-col items-start justify-start gap-3 p-4 text-left whitespace-normal"
                disabled={devLoginMutation.isPending}
                onClick={() => handleDevLogin("admin")}
                type="button"
                variant="outline"
              >
                <ClipboardCheck aria-hidden="true" className="size-5" />
                <span className="grid gap-1">
                  <span className="text-base font-semibold">
                    {devLoginMutation.isPending && selectedRole === "admin"
                      ? t("auth.loggingInAsAdmin")
                      : t("auth.adminRole")}
                  </span>
                  <span className="text-xs leading-5 font-normal text-muted-foreground">
                    {t("auth.adminRoleDescription")}
                  </span>
                </span>
              </Button>
            </div>

            {devLoginMutation.isError ? (
              <p
                className="border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                role="alert"
              >
                {devLoginErrorMessage}
              </p>
            ) : null}

            <a
              className="justify-self-center text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
              href="/"
              onClick={(event) => {
                if (!shouldHandleClientNavigation(event)) {
                  return
                }

                event.preventDefault()
                onNavigate("/")
              }}
            >
              {t("auth.continueAsGuest")}
            </a>
          </div>
        ) : (
          <form
            className={panelClassName}
            onSubmit={(event) => {
              event.preventDefault()
              loginMutation.mutate({ username, password })
            }}
          >
            <h2 className="text-xl font-semibold text-balance">
              {t("auth.login")}
            </h2>

            <label className="grid gap-2 text-sm font-medium" htmlFor="username">
              {t("auth.username")}
              <input
                autoComplete="username"
                autoFocus
                className="h-11 border border-input bg-background px-3 text-base transition-[border-color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                id="username"
                name="username"
                onChange={(event) => setUsername(event.target.value)}
                required
                value={username}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="password">
              {t("auth.password")}
              <input
                autoComplete="current-password"
                className="h-11 border border-input bg-background px-3 text-base transition-[border-color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                id="password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>

            {loginMutation.isError ? (
              <p
                className="border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                role="alert"
              >
                {loginErrorMessage}
              </p>
            ) : null}

            <Button
              className="h-11"
              disabled={loginMutation.isPending}
              type="submit"
            >
              {loginMutation.isPending
                ? t("auth.loggingIn")
                : t("auth.login")}
            </Button>
          </form>
        )}
      </section>
    </main>
  )
}
