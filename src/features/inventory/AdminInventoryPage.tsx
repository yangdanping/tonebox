import { useQuery } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"

import { adminInventoryQueryOptions } from "./queries"

export function AdminInventoryPage({
  accountNavigation,
}: {
  accountNavigation: React.ReactNode
}) {
  const { t } = useI18n()
  const inventoryQuery = useQuery(adminInventoryQueryOptions())
  const totalUnits = inventoryQuery.data?.reduce(
    (total, group) => total + group.units.length,
    0
  )

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex min-h-8 items-center justify-end">
          {accountNavigation}
        </div>
        <header className="grid gap-3 border-b border-border pb-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              {t("adminInventory.title")}
            </h1>
            <p className="mt-3 max-w-[65ch] leading-7 text-muted-foreground">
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
            <div className="max-w-sm">
              <h2 className="text-lg font-semibold">
                {t("adminInventory.emptyTitle")}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("adminInventory.emptyDescription")}
              </p>
            </div>
          </section>
        ) : (
          <div className="grid gap-6">
            {inventoryQuery.data.map((group) => (
              <section className="border border-border" key={group.pedalId}>
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-muted/30 p-4 sm:p-5">
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-semibold tracking-[-0.02em]">
                      {group.brand} {group.model}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("adminInventory.unitCount", {
                        count: group.units.length,
                      })}
                    </p>
                  </div>
                  <span className="border border-border bg-background px-2 py-1 text-xs font-medium">
                    {t(
                      group.isActive
                        ? "adminInventory.catalogActive"
                        : "adminInventory.catalogInactive"
                    )}
                  </span>
                </header>

                <ul className="divide-y divide-border">
                  {group.units.map((unit) => (
                    <li className="p-4 sm:p-5" key={unit.id}>
                      <dl className="grid gap-4 text-sm sm:grid-cols-3 sm:gap-6">
                        <div className="min-w-0">
                          <dt className="text-muted-foreground">
                            {t("adminInventory.assetTag")}
                          </dt>
                          <dd className="mt-1 font-medium break-all">
                            {unit.assetTag}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-muted-foreground">
                            {t("adminInventory.serialNumber")}
                          </dt>
                          <dd className="mt-1 font-medium break-all">
                            {unit.serialNumber ??
                              t("adminInventory.serialNotRecorded")}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">
                            {t("adminInventory.status")}
                          </dt>
                          <dd className="mt-1 font-medium">
                            {t(`adminInventory.status.${unit.status}`)}
                          </dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
