import type { CSSProperties } from "react"
import { ImageOff } from "lucide-react"

import { useI18n } from "@/i18n/useI18n"
import { cn } from "@/lib/utils"

import { getPedalMediaPresentation } from "./pedal-media"
import type { Pedal } from "./pedals.types"

type PlaceholderStyle = CSSProperties & {
  "--pedal-accent-color": string
}

export function PedalMediaPlaceholder({
  pedal,
  reason,
  variant,
}: {
  pedal: Pedal
  reason: "pending" | "unavailable"
  variant: "thumbnail" | "detail"
}) {
  const { t } = useI18n()
  const presentation = getPedalMediaPresentation({
    typeSlug: pedal.type.slug,
    visualConfig: pedal.visualConfig,
  })
  const status =
    reason === "pending"
      ? t("media.photoPending")
      : t("media.photoUnavailable")
  const detail =
    reason === "pending"
      ? t("media.pendingDescription")
      : t("media.unavailableDescription")
  const style: PlaceholderStyle = {
    "--pedal-accent-color": presentation.accentColor,
  }

  return (
    <div
      aria-label={t("media.placeholderLabel", {
        name: `${pedal.brand} ${pedal.model}`,
        status,
      })}
      className={cn(
        "relative grid aspect-[4/3] w-full overflow-hidden border border-border bg-muted/35 p-5 text-left",
        variant === "detail" ? "min-h-72 sm:min-h-96 sm:p-8" : "min-h-36"
      )}
      data-media-state={reason}
      role="img"
      style={style}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1.5 bg-[var(--pedal-accent-color)]"
      />
      <div className="flex items-start justify-between gap-4">
        <span className="border border-border bg-background px-2 py-1 text-xs font-semibold tracking-[0.08em] uppercase">
          {status}
        </span>
        <ImageOff
          aria-hidden="true"
          className="size-5 text-muted-foreground"
        />
      </div>
      <div className="self-end pl-1">
        {variant === "detail" ? (
          <>
            <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {pedal.brand}
            </p>
            <p
              aria-hidden="true"
              className="mt-1 text-4xl font-semibold tracking-[-0.035em] text-balance sm:text-5xl"
            >
              {pedal.model}
            </p>
          </>
        ) : null}
        <p className="mt-3 max-w-sm text-sm text-muted-foreground">{detail}</p>
      </div>
    </div>
  )
}
