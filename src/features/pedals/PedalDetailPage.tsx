import { useQuery } from "@tanstack/react-query"
import { ArrowLeft } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import type { AuthUser } from "@/features/auth/auth.types"
import { RentalRequestForm } from "@/features/orders/RentalRequestForm"
import { useI18n } from "@/i18n/useI18n"
import { cn } from "@/lib/utils"
import { preserveLocale, shouldHandleClientNavigation } from "@/lib/navigation"

import { formatMoney } from "./pedal-format"
import { getPedalDescription, getPedalTypeLabel } from "./pedal-copy"
import { PedalMedia } from "./PedalMedia"
import { pedalDetailQueryOptions } from "./queries"

export function PedalDetailPage({
  accountNavigation,
  currentUser,
  id,
  isAuthLoading = false,
  onNavigate,
}: {
  accountNavigation?: React.ReactNode
  currentUser?: AuthUser | null
  id: string
  isAuthLoading?: boolean
  onNavigate: (path: string) => void
}) {
  const { locale, t } = useI18n()
  const pedalQuery = useQuery(pedalDetailQueryOptions(id))
  const catalogPath = preserveLocale("/")
  const errorMessage =
    pedalQuery.error instanceof Error
      ? pedalQuery.error.message
      : t("detail.requestFailed")

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            className={cn(buttonVariants({ variant: "ghost" }), "w-fit")}
            href={catalogPath}
            onClick={(event) => {
              if (!shouldHandleClientNavigation(event)) {
                return
              }

              event.preventDefault()
              onNavigate(catalogPath)
            }}
          >
            <ArrowLeft aria-hidden="true" />
            {t("detail.back")}
          </a>
          {accountNavigation}
        </div>

        {pedalQuery.isPending ? (
          <section
            aria-label={t("detail.loading")}
            className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]"
            role="status"
          >
            <div className="aspect-[4/3] min-h-72 animate-pulse bg-muted motion-reduce:animate-none" />
            <div className="grid content-start gap-4">
              <div className="h-4 w-24 animate-pulse bg-muted motion-reduce:animate-none" />
              <div className="h-12 w-4/5 animate-pulse bg-muted motion-reduce:animate-none" />
              <div className="h-20 animate-pulse bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-24 animate-pulse border border-border bg-muted/50 motion-reduce:animate-none" />
            </div>
          </section>
        ) : pedalQuery.isError ? (
          <section
            className="border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
            role="alert"
          >
            {errorMessage}
          </section>
        ) : (
          <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
            <section className="grid min-w-0 content-start gap-3">
              <PedalMedia pedal={pedalQuery.data} variant="detail" />
              {pedalQuery.data.assetSource === "reference_photo" &&
              pedalQuery.data.imageCredit &&
              pedalQuery.data.imageLicense &&
              pedalQuery.data.imageLicenseUrl &&
              pedalQuery.data.imageSourceUrl ? (
                <div className="grid gap-2 border-l-2 border-foreground/20 pl-3 text-xs text-muted-foreground">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{t("media.credit")}</span>
                    <strong className="font-semibold text-foreground">
                      {pedalQuery.data.imageCredit}
                    </strong>
                    <span aria-hidden="true">·</span>
                    <a
                      className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
                      href={pedalQuery.data.imageLicenseUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {pedalQuery.data.imageLicense}
                    </a>
                    <span aria-hidden="true">·</span>
                    <a
                      className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
                      href={pedalQuery.data.imageSourceUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {t("media.source")}
                    </a>
                  </p>
                  <p>{t("media.referenceNotice")}</p>
                </div>
              ) : null}
            </section>
            <section className="grid min-w-0 content-start gap-6">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {pedalQuery.data.brand}
                </p>
                <h1 className="mt-1 text-4xl font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
                  {pedalQuery.data.model}
                </h1>
                <p className="mt-4 max-w-xl leading-7 text-muted-foreground">
                  {getPedalDescription(pedalQuery.data, t)}
                </p>
              </div>
              <dl className="grid grid-cols-3 border border-border">
                <div>
                  <dt className="px-4 pt-4 text-xs text-muted-foreground">
                    {t("detail.type")}
                  </dt>
                  <dd className="px-4 pb-4 font-medium">
                    {getPedalTypeLabel(pedalQuery.data.type, t)}
                  </dd>
                </div>
                <div className="border-l border-border">
                  <dt className="px-4 pt-4 text-xs text-muted-foreground">
                    {t("detail.daily")}
                  </dt>
                  <dd className="px-4 pb-4 font-medium tabular-nums">
                    {formatMoney(pedalQuery.data.dailyRate, locale)}
                  </dd>
                </div>
                <div className="border-l border-border">
                  <dt className="px-4 pt-4 text-xs text-muted-foreground">
                    {t("detail.stock")}
                  </dt>
                  <dd className="px-4 pb-4 font-medium">
                    {pedalQuery.data.stockCount > 0
                      ? t("card.available", {
                          count: pedalQuery.data.stockCount,
                        })
                      : t("card.outOfStock")}
                  </dd>
                </div>
              </dl>
              {isAuthLoading ? (
                <div
                  className="h-28 animate-pulse border border-border bg-muted motion-reduce:animate-none"
                  role="status"
                >
                  <span className="sr-only">{t("orders.authLoading")}</span>
                </div>
              ) : pedalQuery.data.stockCount <= 0 ? (
                <p className="border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                  {t("orders.outOfStockRequest")}
                </p>
              ) : currentUser?.role === "customer" ? (
                <RentalRequestForm
                  onNavigate={onNavigate}
                  pedal={pedalQuery.data}
                />
              ) : currentUser?.role === "admin" ? (
                <p className="border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                  {t("orders.adminCannotRequest")}
                </p>
              ) : (
                <a
                  className={cn(buttonVariants(), "h-11 w-full")}
                  href={`/login?${new URLSearchParams({
                    returnTo: `${window.location.pathname}${window.location.search}`,
                  })}`}
                  onClick={(event) => {
                    if (!shouldHandleClientNavigation(event)) {
                      return
                    }

                    event.preventDefault()
                    onNavigate(
                      event.currentTarget.getAttribute("href") ?? "/login"
                    )
                  }}
                >
                  {t("orders.loginToRequest")}
                </a>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
