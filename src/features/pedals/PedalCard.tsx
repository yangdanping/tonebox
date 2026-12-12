import { useId } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowRight } from "lucide-react"

import { AppLink } from "@/components/AppLink"
import { useI18n } from "@/i18n/useI18n"
import { withCatalogFilters } from "@/lib/navigation"

import { getPedalTypeLabel } from "./pedal-copy"
import { formatMoney } from "./pedal-format"
import {
  getPedalTypeColorStyle,
  getPedalTypeThemeStyle,
} from "./pedal-type-colors"
import { PedalMedia } from "./PedalMedia"
import type { Pedal } from "./pedals.types"
import { pedalDetailQueryOptions } from "./queries"

export function PedalCard({
  onNavigate,
  pedal,
}: {
  onNavigate: (path: string) => void
  pedal: Pedal
}) {
  const { locale, t } = useI18n()
  const queryClient = useQueryClient()
  const modelId = useId()
  const prefetchDetail = () => {
    void queryClient.prefetchQuery(pedalDetailQueryOptions(pedal.id))
  }

  return (
    <article
      className="min-w-0 border bg-card text-card-foreground"
      data-pedal-type={pedal.type.slug}
      style={getPedalTypeThemeStyle(pedal.type.slug)}
    >
      <AppLink
        aria-labelledby={modelId}
        className="group flex h-full flex-col outline-offset-2 hover:outline-1 hover:outline-foreground/40 focus-visible:outline-2"
        href={withCatalogFilters(`/pedals/${pedal.id}`)}
        onFocus={prefetchDetail}
        onMouseEnter={prefetchDetail}
        onNavigate={onNavigate}
      >
        <PedalMedia pedal={pedal} variant="thumbnail" />
        <div className="flex flex-col gap-3 p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium wrap-anywhere text-muted-foreground">
                {pedal.brand}
              </p>
              <span
                className="shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium"
                style={getPedalTypeColorStyle(pedal.type.slug)}
              >
                {getPedalTypeLabel(pedal.type, t)}
              </span>
            </div>
            <h2
              id={modelId}
              className="mt-1 text-xl font-semibold tracking-tight wrap-anywhere underline-offset-4 group-hover:underline"
            >
              {pedal.model}
            </h2>
          </div>
          <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t pt-3 tabular-nums">
            <div>
              <p className="text-xs text-muted-foreground">{t("card.daily")}</p>
              <p className="text-xl font-semibold tracking-tight">
                {formatMoney(pedal.dailyRate, locale)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">
                {t("card.deposit")}
              </p>
              <p className="font-medium">
                {formatMoney(pedal.depositAmount, locale)}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span
              className={
                pedal.stockCount > 0
                  ? "text-emerald-800 dark:text-emerald-300"
                  : "text-destructive"
              }
            >
              {pedal.stockCount > 0
                ? t("card.available", { count: pedal.stockCount })
                : t("card.outOfStock")}
            </span>
            <span className="flex items-center gap-1 font-medium">
              {t("card.viewDetail")}
              <ArrowRight aria-hidden="true" className="size-4" />
            </span>
          </div>
        </div>
      </AppLink>
    </article>
  )
}
