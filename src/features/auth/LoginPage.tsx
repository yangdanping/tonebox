import * as React from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft } from "lucide-react"

import { ApiError } from "@/api/http"
import { Button, buttonVariants } from "@/components/ui/button"
import { ToneBoxBrand } from "@/features/pedals/ToneBoxBrand"
import { useI18n } from "@/i18n/useI18n"
import { shouldHandleClientNavigation } from "@/lib/navigation"
import { cn } from "@/lib/utils"

import { login } from "./api"
import { authKeys } from "./queries"

function getSafeReturnTo() {
  const returnTo = new URLSearchParams(window.location.search).get("returnTo")

  if (!returnTo || !returnTo.startsWith("/") || returnTo.startsWith("//")) {
    return "/"
  }

  return returnTo
}

export function LoginPage({
  onNavigate,
}: {
  onNavigate: (path: string) => void
}) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [username, setUsername] = React.useState("")
  const [password, setPassword] = React.useState("")
  const loginMutation = useMutation({
    mutationFn: (input: { username: string; password: string }) => login(input),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me(), user)
      onNavigate(getSafeReturnTo())
    },
  })
  const errorMessage =
    loginMutation.error instanceof ApiError &&
    loginMutation.error.code === "INVALID_CREDENTIALS"
      ? t("auth.invalidCredentials")
      : loginMutation.error instanceof Error
        ? loginMutation.error.message
        : t("auth.loginFailed")

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto grid min-h-svh max-w-5xl content-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-center lg:gap-16 lg:px-8">
        <section className="max-w-xl">
          <ToneBoxBrand />
          <h2 className="mt-10 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
            {t("auth.loginTitle")}
          </h2>
          <p className="mt-4 max-w-[60ch] leading-7 text-pretty text-muted-foreground">
            {t("auth.loginDescription")}
          </p>
          <a
            className={cn(buttonVariants({ variant: "ghost" }), "mt-6")}
            href="/"
            onClick={(event) => {
              if (!shouldHandleClientNavigation(event)) {
                return
              }

              event.preventDefault()
              onNavigate("/")
            }}
          >
            <ArrowLeft aria-hidden="true" />
            {t("auth.backToCatalog")}
          </a>
        </section>

        <form
          className="grid gap-5 border border-border bg-card p-5 text-card-foreground sm:p-7"
          onSubmit={(event) => {
            event.preventDefault()
            loginMutation.mutate({ username, password })
          }}
        >
          <div>
            <h3 className="text-xl font-semibold">{t("auth.login")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("auth.seedAccountHint")}
            </p>
          </div>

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
              {errorMessage}
            </p>
          ) : null}

          <Button
            className="h-11"
            disabled={loginMutation.isPending}
            type="submit"
          >
            {loginMutation.isPending ? t("auth.loggingIn") : t("auth.login")}
          </Button>
        </form>
      </div>
    </main>
  )
}
