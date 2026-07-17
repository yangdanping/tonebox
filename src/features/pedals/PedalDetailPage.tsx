import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, Loader2 } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"
import { cn } from "@/lib/utils"
import { preserveLocale, shouldHandleClientNavigation } from "@/lib/navigation"

import { formatMoney } from "./pedal-format"
import { getPedalDescription, getPedalTypeLabel } from "./pedal-copy"
import { PedalMedia } from "./PedalMedia"
import { pedalDetailQueryOptions } from "./queries"

export function PedalDetailPage({
  id,
  onNavigate,
}: {
  id: string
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

        {pedalQuery.isPending ? (
          <section className="grid min-h-72 place-items-center border border-dashed border-border">
            <div
              className="flex items-center gap-2 text-sm text-muted-foreground"
              role="status"
            >
              <Loader2
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
              {t("detail.loading")}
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
            <PedalMedia pedal={pedalQuery.data} variant="detail" />
            <section className="grid min-w-0 content-start gap-5">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {pedalQuery.data.brand}
                </p>
                <h1 className="text-4xl font-semibold tracking-normal">
                  {pedalQuery.data.model}
                </h1>
                <p className="mt-3 text-muted-foreground">
                  {getPedalDescription(pedalQuery.data, t)}
                </p>
              </div>
              <dl className="grid grid-cols-3 gap-3 border border-border p-4">
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t("detail.type")}
                  </dt>
                  <dd className="font-medium">
                    {getPedalTypeLabel(pedalQuery.data.type, t)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t("detail.daily")}
                  </dt>
                  <dd className="font-medium tabular-nums">
                    {formatMoney(pedalQuery.data.dailyRate, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t("detail.stock")}
                  </dt>
                  <dd className="font-medium">
                    {pedalQuery.data.stockCount > 0
                      ? t("card.available", {
                          count: pedalQuery.data.stockCount,
                        })
                      : t("card.outOfStock")}
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
