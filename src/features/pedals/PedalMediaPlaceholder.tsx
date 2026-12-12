import type { CSSProperties } from "react"
import { ImageOff } from "lucide-react"

import { useI18n } from "@/i18n/useI18n"

import type { Pedal } from "./pedals.types"

export function PedalMediaPlaceholder({
  pedal,
  accentColor,
  reason,
  variant,
}: {
  pedal: Pedal
  accentColor: string
  reason: "pending" | "unavailable"
  variant: "thumbnail" | "detail"
}) {
  const { t } = useI18n()
  const status =
    reason === "pending" ? t("media.photoPending") : t("media.photoUnavailable")
  return (
    <div
      aria-label={t("media.placeholderLabel", {
        name: `${pedal.brand} ${pedal.model}`,
        status,
      })}
      className={
        variant === "detail"
          ? "flex items-center gap-2 text-sm text-muted-foreground"
          : "grid min-h-24 w-full flex-1 place-content-center justify-items-center gap-3 bg-[color-mix(in_srgb,var(--pedal-accent-color)_7%,var(--card))] text-sm text-muted-foreground"
      }
      data-media-state={reason}
      role="img"
      style={{ "--pedal-accent-color": accentColor } as CSSProperties}
    >
      <ImageOff
        aria-hidden="true"
        className={variant === "detail" ? "size-4" : "size-7"}
      />
      <span>{status}</span>
    </div>
  )
}
