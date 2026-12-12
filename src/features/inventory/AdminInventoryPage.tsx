import { useQuery } from "@tanstack/react-query"

import { PageNav } from "@/components/PageNav"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"

import { adminInventoryQueryOptions } from "./queries"

export function AdminInventoryPage({
  accountNavigation,
  onNavigate,
}: {
  accountNavigation: React.ReactNode
  onNavigate: (path: string) => void
}) {
  const { t } = useI18n()
  const inventoryQuery = useQuery(adminInventoryQueryOptions())
  const totalUnits = inventoryQuery.data?.reduce(
    (total, group) => total + group.units.length,
    0
  )

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-4 sm:px-6 lg:px-8">
        <PageNav
          accountNavigation={accountNavigation}
          onNavigate={onNavigate}
        />
        <header className="grid gap-3 border-b border-border pb-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              {t("adminInventory.title")}
            </h1>
            <p className="mt-2 max-w-[65ch] text-sm leading-6 text-muted-foreground">
              {t("adminInventory.description")}
            </p>
          </div>
          {inventoryQuery.isSuccess ? (
            <p className="text-sm text-muted-foreground">
              {t("adminInventory.summary", {
                models: inventoryQuery.data.length,
                units: totalUnits ?? 0,
              })}
            </p>
          ) : null}
        </header>

        {inventoryQuery.isPending ? (
          <section
            aria-label={t("adminInventory.loading")}
            className="grid gap-4"
            role="status"
          >
            {[0, 1, 2].map((item) => (
              <div
                className="h-32 animate-pulse border border-border bg-muted motion-reduce:animate-none"
                key={item}
              />
            ))}
          </section>
        ) : inventoryQuery.isError ? (
          <section
            className="grid justify-items-start gap-3 border border-destructive/30 bg-destructive/10 p-4"
            role="alert"
          >
            <p className="text-sm text-destructive">
              {t("adminInventory.loadFailed")}
            </p>
            <Button
              onClick={() => void inventoryQuery.refetch()}
              size="sm"
              variant="outline"
            >
              {t("catalog.retry")}
            </Button>
          </section>
        ) : inventoryQuery.data.length === 0 ? (
          <section className="grid min-h-64 place-items-center border border-dashed border-border p-6 text-center">
            <h2 className="text-lg font-semibold">
              {t("adminInventory.emptyTitle")}
            </h2>
          </section>
        ) : (
          <div className="grid gap-7">
            {inventoryQuery.data.map((group) => (
              <section className="min-w-0" key={group.pedalId}>
                <header className="flex flex-wrap items-center justify-between gap-2 pb-2">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2
                      id={`pedal-${group.pedalId}`}
                      className="text-lg font-semibold tracking-[-0.02em] break-words"
                    >
                      {group.brand} {group.model}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {t("adminInventory.unitCount", {
                        count: group.units.length,
                      })}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    {t(
                      group.isActive
                        ? "adminInventory.catalogActive"
                        : "adminInventory.catalogInactive"
                    )}
                  </span>
                </header>

                <table
                  className="w-full table-fixed text-left text-sm"
                  aria-labelledby={`pedal-${group.pedalId}`}
                >
                  <thead className="bg-muted text-xs text-muted-foreground">
                    <tr>
                      <th
                        scope="col"
                        className="w-[43%] px-2 py-2 font-medium sm:w-2/5"
                      >
                        {t("adminInventory.assetTag")}
                      </th>
                      <th scope="col" className="px-2 py-2 font-medium">
                        {t("adminInventory.serialNumber")}
                      </th>
                      <th
                        scope="col"
                        className="w-[24%] px-2 py-2 text-right font-medium sm:w-1/5"
                      >
                        {t("adminInventory.status")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.units.map((unit) => (
                      <tr className="border-b" key={unit.id}>
                        <th
                          scope="row"
                          className="px-2 py-3 text-xs font-medium tabular-nums sm:text-sm"
                        >
                          {unit.assetTag}
                        </th>
                        <td className="px-2 py-3">
                          {unit.serialNumber ?? (
                            <span className="text-muted-foreground">
                              {t("adminInventory.serialNotRecorded")}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-3 text-right font-medium">
                          {t(`adminInventory.status.${unit.status}`)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
