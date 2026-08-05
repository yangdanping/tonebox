import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import {
  AlertCircle,
  Boxes,
  ChevronDown,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react"

import { AsciiImage } from "@/components/media/AsciiImage"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"
import { cn } from "@/lib/utils"

import { getPedalTypeLabel, getToneTagLabel } from "./pedal-copy"
import { PedalCard } from "./PedalCard"
import { getPedalTypeColorStyle } from "./pedal-type-colors"
import type { PedalFilters } from "./pedals.types"
import { catalogFiltersQueryOptions, pedalsListQueryOptions } from "./queries"
import { ToneBoxBrand } from "./ToneBoxBrand"

interface CatalogUrlState {
  query: string
  selectedToneTag?: string
  selectedType?: string
}

const CATALOG_HERO_FOCAL_POINT = { x: 0.5, y: 0.58 } as const

function readCatalogUrlState(): CatalogUrlState {
  const searchParams = new URLSearchParams(window.location.search)

  return {
    query: searchParams.get("q") ?? "",
    selectedToneTag: searchParams.get("tone") || undefined,
    selectedType: searchParams.get("type") || undefined,
  }
}

function writeCatalogUrlState(
  state: CatalogUrlState,
  mode: "push" | "replace"
) {
  const url = new URL(window.location.href)

  const entries = [
    ["q", state.query.trim()],
    ["tone", state.selectedToneTag],
    ["type", state.selectedType],
  ] as const

  entries.forEach(([key, value]) => {
    if (value) {
      url.searchParams.set(key, value)
    } else {
      url.searchParams.delete(key)
    }
  })

  window.history[mode === "replace" ? "replaceState" : "pushState"](
    null,
    "",
    `${url.pathname}${url.search}${url.hash}`
  )
}

function FilterButton({
  active,
  children,
  pedalType,
  onClick,
}: {
  active: boolean
  children: React.ReactNode
  pedalType?: string
  onClick: () => void
}) {
  return (
    <Button
      aria-pressed={active}
      className={cn(
        "min-h-11 rounded-md px-4",
        pedalType && "hover:brightness-110",
        active &&
          !pedalType &&
          "border-foreground bg-foreground text-background hover:bg-foreground/90 dark:border-foreground dark:bg-foreground dark:text-background dark:hover:bg-foreground/90"
      )}
      onClick={onClick}
      style={pedalType ? getPedalTypeColorStyle(pedalType, active) : undefined}
      type="button"
      variant="outline"
    >
      {children}
    </Button>
  )
}

export function CatalogPage({
  accountNavigation,
  onNavigate,
}: {
  accountNavigation?: React.ReactNode
  onNavigate: (path: string) => void
}) {
  const { t } = useI18n()
  const [urlState, setUrlState] =
    React.useState<CatalogUrlState>(readCatalogUrlState)
  const [filtersExpanded, setFiltersExpanded] = React.useState(false)
  const urlStateRef = React.useRef(urlState)
  const { query, selectedToneTag, selectedType } = urlState
  const activeFilterCount =
    Number(selectedType !== undefined) + Number(selectedToneTag !== undefined)
  const deferredQuery = React.useDeferredValue(query)

  const updateUrlState = React.useCallback(
    (update: Partial<CatalogUrlState>, mode: "push" | "replace" = "push") => {
      const next = { ...urlStateRef.current, ...update }
      urlStateRef.current = next
      writeCatalogUrlState(next, mode)
      setUrlState(next)
    },
    []
  )

  React.useEffect(() => {
    const handlePopState = () => {
      const next = readCatalogUrlState()
      urlStateRef.current = next
      setUrlState(next)
    }

    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  const filters = React.useMemo<PedalFilters>(
    () => ({
      type: selectedType,
      toneTag: selectedToneTag,
      q: deferredQuery.trim(),
      availableOnly: true,
    }),
    [deferredQuery, selectedToneTag, selectedType]
  )

  const catalogFiltersQuery = useQuery(catalogFiltersQueryOptions())
  const pedalsQuery = useQuery(pedalsListQueryOptions(filters))
  const toneTags = catalogFiltersQuery.data?.toneTags ?? []
  const pedalTypes = catalogFiltersQuery.data?.pedalTypes ?? []
  const pedals = pedalsQuery.data ?? []
  const error = catalogFiltersQuery.error ?? pedalsQuery.error
  const errorMessage = error instanceof Error ? error.message : null
  const errorTitle = catalogFiltersQuery.error
    ? t("catalog.filtersFailed")
    : t("catalog.requestFailed")

  const refreshPedals = React.useCallback(() => {
    void catalogFiltersQuery.refetch()
    void pedalsQuery.refetch()
  }, [catalogFiltersQuery, pedalsQuery])

  const isLoading = catalogFiltersQuery.isPending || pedalsQuery.isPending

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <section
        className="relative isolate w-full overflow-hidden bg-black"
        data-testid="catalog-hero"
      >
        <AsciiImage
          alt={t("catalog.heroAlt")}
          background="#070707"
          backdropOpacity={0.28}
          cellSize={10}
          className="aspect-[4/3] min-h-72 border-0 sm:aspect-[16/7] lg:aspect-[16/5]"
          contrast={1.22}
          fetchPriority="high"
          focalPoint={CATALOG_HERO_FOCAL_POINT}
          loading="eager"
          src="/images/home/tonebox-pedalboard.jpg"
        />
        <header className="absolute inset-x-0 top-0 z-10 bg-transparent text-white">
          <div className="mx-auto flex w-full max-w-[96rem] flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <ToneBoxBrand appearance="overlay" className="drop-shadow-md" />
            <div className="flex flex-wrap items-center justify-end gap-3">
              <div
                aria-live="polite"
                className="flex items-center gap-2 text-sm text-white/85 drop-shadow-sm"
              >
                <Boxes aria-hidden="true" className="size-4" />
                <span>{t("catalog.loaded", { count: pedals.length })}</span>
              </div>
              {accountNavigation}
            </div>
          </div>
        </header>
      </section>

      <div
        className="mx-auto grid w-full max-w-[96rem] gap-7 px-4 py-7 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start lg:gap-8 lg:px-8"
        data-testid="catalog-content"
      >
        <aside
          className="grid gap-5 lg:sticky lg:top-6 lg:self-start"
          data-testid="catalog-controls"
        >
          <section className="grid gap-3">
            <label className="grid gap-2">
              <span className="text-sm font-medium">
                {t("catalog.searchLabel")}
              </span>
              <span className="relative block border border-input bg-background transition-[border-color,box-shadow] duration-150 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30 motion-reduce:transition-none">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  autoComplete="off"
                  className="h-12 w-full bg-transparent px-9 text-sm outline-none placeholder:text-muted-foreground"
                  name="catalog-search"
                  onChange={(event) =>
                    updateUrlState({ query: event.target.value }, "replace")
                  }
                  placeholder={t("catalog.searchPlaceholder")}
                  type="search"
                  value={query}
                />
              </span>
            </label>
          </section>

          <section className="grid gap-3">
            <div className="hidden items-center gap-2 text-sm font-medium lg:flex">
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {t("catalog.filters")}
            </div>
            <Button
              aria-controls="catalog-filter-groups"
              aria-expanded={filtersExpanded}
              className="min-h-11 w-full justify-between lg:hidden"
              onClick={() => setFiltersExpanded((expanded) => !expanded)}
              type="button"
              variant="outline"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                {t("catalog.filters")}
                {activeFilterCount > 0 ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                    {activeFilterCount}
                  </span>
                ) : null}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "size-4 transition-transform duration-150 motion-reduce:transition-none",
                  filtersExpanded && "rotate-180"
                )}
              />
            </Button>
            <div
              className={cn(
                "gap-5",
                filtersExpanded ? "grid" : "hidden",
                "lg:grid"
              )}
              data-testid="catalog-filter-groups"
              id="catalog-filter-groups"
            >
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">
                  {t("catalog.typeFilters")}
                </legend>
                <div className="flex flex-wrap gap-2">
                  <FilterButton
                    active={selectedType === undefined}
                    onClick={() => updateUrlState({ selectedType: undefined })}
                  >
                    {t("catalog.allTypes")}
                  </FilterButton>
                  {pedalTypes.map((type) => (
                    <FilterButton
                      active={selectedType === type.slug}
                      key={type.id}
                      onClick={() =>
                        updateUrlState({ selectedType: type.slug })
                      }
                      pedalType={type.slug}
                    >
                      {getPedalTypeLabel(type, t)}
                    </FilterButton>
                  ))}
                </div>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">
                  {t("catalog.toneFilters")}
                </legend>
                <div className="flex flex-wrap gap-2">
                  <FilterButton
                    active={selectedToneTag === undefined}
                    onClick={() =>
                      updateUrlState({ selectedToneTag: undefined })
                    }
                  >
                    {t("catalog.allTones")}
                  </FilterButton>
                  {toneTags.map((tag) => (
                    <FilterButton
                      active={selectedToneTag === tag.slug}
                      key={tag.id}
                      onClick={() =>
                        updateUrlState({ selectedToneTag: tag.slug })
                      }
                    >
                      {getToneTagLabel(tag, t)}
                    </FilterButton>
                  ))}
                </div>
              </fieldset>
            </div>
          </section>
        </aside>

        <div
          className="grid min-w-0 content-start gap-5"
          data-testid="catalog-results"
        >
          {error ? (
            <section
              className="flex flex-col items-start gap-3 border border-destructive/30 bg-destructive/10 p-4 text-sm"
              role="alert"
            >
              <div className="flex items-center gap-2 font-medium text-destructive">
                <AlertCircle aria-hidden="true" className="size-4" />
                {errorTitle}
              </div>
              <p className="text-muted-foreground">
                {errorMessage ?? t("catalog.requestFailed")}
              </p>
              <Button
                onClick={refreshPedals}
                size="sm"
                type="button"
                variant="outline"
              >
                <RefreshCw aria-hidden="true" />
                {t("catalog.retry")}
              </Button>
            </section>
          ) : null}

          {error ? null : isLoading ? (
            <section
              aria-label={t("catalog.loading")}
              className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3"
              role="status"
            >
              {[0, 1, 2].map((item) => (
                <div className="grid border border-border" key={item}>
                  <div className="aspect-[4/3] animate-pulse bg-muted motion-reduce:animate-none" />
                  <div className="grid gap-4 p-5">
                    <div className="h-3 w-2/5 animate-pulse bg-muted motion-reduce:animate-none" />
                    <div className="h-8 w-4/5 animate-pulse bg-muted motion-reduce:animate-none" />
                    <div className="mt-4 h-16 animate-pulse border-t border-border bg-muted/45 motion-reduce:animate-none" />
                  </div>
                </div>
              ))}
            </section>
          ) : pedals.length === 0 ? (
            <section className="grid min-h-64 place-items-center border border-dashed border-border p-6 text-center">
              <div className="max-w-sm">
                <h2 className="text-lg font-semibold">
                  {t("catalog.emptyTitle")}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t("catalog.emptyBody")}
                </p>
              </div>
            </section>
          ) : (
            <section
              className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3"
              data-testid="catalog-grid"
            >
              {pedals.map((pedal) => (
                <PedalCard
                  key={pedal.id}
                  onNavigate={onNavigate}
                  pedal={pedal}
                />
              ))}
            </section>
          )}
        </div>
      </div>
    </main>
  )
}
