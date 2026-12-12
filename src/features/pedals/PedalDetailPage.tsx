import { useQuery } from "@tanstack/react-query"

import { ApiError } from "@/api/http"
import { AppLink } from "@/components/AppLink"
import { PageNav } from "@/components/PageNav"
import { Button, buttonVariants } from "@/components/ui/button"
import type { AuthUser } from "@/features/auth/auth.types"
import { RentalRequestForm } from "@/features/orders/RentalRequestForm"
import { useI18n } from "@/i18n/useI18n"
import { loginPath, withCatalogFilters } from "@/lib/navigation"
import { cn } from "@/lib/utils"

import { getPedalDescription, getPedalTypeLabel } from "./pedal-copy"
import { formatMoney } from "./pedal-format"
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
  const pedal = pedalQuery.data
  const hasPhoto = pedal?.assetSource !== "pending" && !!pedal?.imageUrl
  const missing =
    pedalQuery.error instanceof ApiError && pedalQuery.error.status === 404

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-5 sm:px-6 lg:px-8">
        <PageNav
          backTo={withCatalogFilters("/")}
          accountNavigation={accountNavigation}
          onNavigate={onNavigate}
          label={t("detail.back")}
        />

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
        ) : pedalQuery.isError || !pedal ? (
          <section
            className="border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
            role="alert"
          >
            {missing ? t("detail.missing") : t("detail.requestFailed")}
            {!missing && (
              <Button
                className="ml-3 text-foreground"
                variant="outline"
                onClick={() => void pedalQuery.refetch()}
              >
                {t("catalog.retry")}
              </Button>
            )}
          </section>
        ) : (
          <div
            className={cn(
              "grid min-w-0 gap-5",
              hasPhoto
                ? "lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)] lg:grid-rows-[auto_1fr]"
                : currentUser?.role === "customer"
                  ? "lg:grid-cols-2"
                  : "mx-auto w-full max-w-2xl"
            )}
          >
            {hasPhoto && (
              <section className="grid min-w-0 content-start gap-3 lg:row-span-2">
                <PedalMedia pedal={pedal} variant="detail" />
                {pedal.assetSource === "reference_photo" &&
                pedal.imageCredit &&
                pedal.imageLicense &&
                pedal.imageLicenseUrl &&
                pedal.imageSourceUrl ? (
                  <div className="grid gap-2 text-xs text-muted-foreground">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{t("media.credit")}</span>
                      <strong className="font-semibold text-foreground">
                        {pedal.imageCredit}
                      </strong>
                      <span aria-hidden="true">·</span>
                      <a
                        className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
                        href={pedal.imageLicenseUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {pedal.imageLicense}
                      </a>
                      <span aria-hidden="true">·</span>
                      <a
                        className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
                        href={pedal.imageSourceUrl}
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
            )}
            <section className="grid min-w-0 content-start gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {pedal.brand}
                </p>
                <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
                  {pedal.model}
                </h1>
                <p className="mt-2 max-w-xl leading-7 text-muted-foreground">
                  {getPedalDescription(pedal, t)}
                </p>
              </div>
              {!hasPhoto && <PedalMedia pedal={pedal} variant="detail" />}
              <dl className="flex flex-wrap justify-between gap-3 border-y py-3">
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t("detail.type")}
                  </dt>
                  <dd className="mt-1 font-medium">
                    {getPedalTypeLabel(pedal.type, t)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t("detail.daily")}
                  </dt>
                  <dd className="mt-1 font-medium tabular-nums">
                    {formatMoney(pedal.dailyRate, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t("orders.deposit")}
                  </dt>
                  <dd className="mt-1 font-medium tabular-nums">
                    {formatMoney(pedal.depositAmount, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t("detail.stock")}
                  </dt>
                  <dd className="mt-1 font-medium">
                    {pedal.stockCount > 0
                      ? t("detail.quantity", {
                          count: pedal.stockCount,
                        })
                      : t("card.outOfStock")}
                  </dd>
                </div>
              </dl>
            </section>
            <div className={cn("min-w-0", hasPhoto && "lg:col-start-2")}>
              {isAuthLoading ? (
                <div
                  className="h-28 animate-pulse border border-border bg-muted motion-reduce:animate-none"
                  role="status"
                >
                  <span className="sr-only">{t("orders.authLoading")}</span>
                </div>
              ) : pedal.stockCount <= 0 ? (
                <p className="border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                  {t("orders.outOfStockRequest")}
                </p>
              ) : currentUser?.role === "customer" ? (
                <RentalRequestForm
                  key={pedal.id}
                  onNavigate={onNavigate}
                  pedal={pedal}
                />
              ) : currentUser?.role === "admin" ? (
                <p className="border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                  {t("orders.adminCannotRequest")}
                </p>
              ) : (
                <AppLink
                  className={cn(buttonVariants(), "h-11 w-full")}
                  href={loginPath()}
                  onNavigate={onNavigate}
                >
                  {t("orders.loginToRequest")}
                </AppLink>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
