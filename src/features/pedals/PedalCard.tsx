import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowRight } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"
import { cn } from "@/lib/utils"
import { preserveLocale, shouldHandleClientNavigation } from "@/lib/navigation"

import { formatMoney } from "./pedal-format"
import { getPedalTypeLabel } from "./pedal-copy"
import {
  getPedalTypeColorStyle,
  getPedalTypeThemeStyle,
} from "./pedal-type-colors"
import type { Pedal } from "./pedals.types"
import { PedalMedia } from "./PedalMedia"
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
  const inStock = pedal.stockCount > 0
  const detailPath = preserveLocale(`/pedals/${pedal.id}`)
  const detailLabel = t("card.openDetail", {
    name: `${pedal.brand} ${pedal.model}`,
  })
  const prefetchDetail = React.useCallback(() => {
    void queryClient.prefetchQuery(pedalDetailQueryOptions(pedal.id))
  }, [pedal.id, queryClient])
  const handleNavigation = React.useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (!shouldHandleClientNavigation(event)) {
        return
      }

      event.preventDefault()
      onNavigate(detailPath)
    },
    [detailPath, onNavigate]
  )

  return (
    <article
      className="group/card relative grid min-h-full overflow-hidden border bg-card text-card-foreground shadow-[0_12px_32px_-28px_color-mix(in_srgb,var(--pedal-type-color)_62%,transparent)] transition-[transform,box-shadow,border-color] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] focus-within:-translate-y-1 focus-within:shadow-[0_24px_48px_-30px_color-mix(in_srgb,var(--pedal-type-color)_80%,transparent)] hover:-translate-y-1 hover:shadow-[0_24px_48px_-30px_color-mix(in_srgb,var(--pedal-type-color)_80%,transparent)] motion-reduce:transform-none motion-reduce:transition-none"
      data-pedal-type={pedal.type.slug}
      style={getPedalTypeThemeStyle(pedal.type.slug)}
    >
      <a
        aria-label={detailLabel}
        className="group/link block outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        href={detailPath}
        onFocus={prefetchDetail}
        onMouseEnter={prefetchDetail}
        onClick={handleNavigation}
      >
        <PedalMedia pedal={pedal} variant="thumbnail" />
      </a>
      <div className="flex min-w-0 flex-col gap-5 p-5">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {pedal.brand}
            </p>
            <span
              className="shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium"
              style={getPedalTypeColorStyle(pedal.type.slug)}
            >
              {getPedalTypeLabel(pedal.type, t)}
            </span>
          </div>
          <h2 className="mt-2 min-h-[2.4em] text-2xl leading-[1.08] font-semibold tracking-[-0.025em] text-pretty">
            <a
              className="line-clamp-2 transition-colors duration-150 outline-none hover:text-[var(--pedal-type-color)] focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
              href={detailPath}
              onFocus={prefetchDetail}
              onMouseEnter={prefetchDetail}
              onClick={handleNavigation}
            >
              {pedal.model}
            </a>
          </h2>
        </div>

        <div className="mt-auto flex items-end justify-between gap-4 border-t border-border pt-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {t("card.daily")}
            </p>
            <p className="mt-0.5 text-2xl font-semibold tracking-[-0.03em] tabular-nums">
              {formatMoney(pedal.dailyRate, locale)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">{t("card.deposit")}</p>
            <p className="mt-0.5 text-sm font-medium tabular-nums">
              {formatMoney(pedal.depositAmount, locale)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 text-sm">
          <span
            className={cn(
              "rounded-full px-2 py-1 text-xs font-medium",
              inStock
                ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                : "bg-destructive/10 text-destructive"
            )}
          >
            {inStock
              ? t("card.available", { count: pedal.stockCount })
              : t("card.outOfStock")}
          </span>
          <a
            className={cn(buttonVariants({ size: "lg" }), "min-h-11 px-4")}
            href={detailPath}
            onFocus={prefetchDetail}
            onMouseEnter={prefetchDetail}
            onClick={handleNavigation}
          >
            <ArrowRight aria-hidden="true" />
            {t("card.viewDetail")}
          </a>
        </div>
      </div>
    </article>
  )
}
