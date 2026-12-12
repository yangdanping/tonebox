import * as React from "react"

import { useI18n } from "@/i18n/useI18n"
import { cn } from "@/lib/utils"

import { getPedalMediaPresentation } from "./pedal-media"
import { PedalMediaPlaceholder } from "./PedalMediaPlaceholder"
import type { Pedal } from "./pedals.types"

export function PedalMedia({
  pedal,
  variant,
}: {
  pedal: Pedal
  variant: "thumbnail" | "detail"
}) {
  const { t } = useI18n()
  const [failedImageUrl, setFailedImageUrl] = React.useState<string | null>(
    null
  )
  const presentation = getPedalMediaPresentation({
    typeSlug: pedal.type.slug,
    visualConfig: pedal.visualConfig,
  })
  const imageUrl =
    pedal.assetSource !== "pending" &&
    pedal.imageUrl &&
    failedImageUrl !== pedal.imageUrl
      ? pedal.imageUrl
      : null

  if (imageUrl) {
    const labelKey =
      pedal.assetSource === "inventory_photo"
        ? "media.inventoryPhoto"
        : "media.referencePhoto"

    return (
      <figure
        className={cn(
          "relative aspect-[4/3] w-full overflow-hidden bg-muted/35",
          variant === "detail" ? "border sm:max-h-[30rem]" : "max-h-72 grow"
        )}
        data-media-state={pedal.assetSource}
      >
        <img
          alt={pedal.imageAlt ?? `${pedal.brand} ${pedal.model} pedal`}
          className={cn(
            "h-full w-full",
            presentation.fit === "contain"
              ? "object-contain p-5 sm:p-7"
              : "object-cover"
          )}
          fetchPriority={variant === "detail" ? "high" : "auto"}
          height={600}
          loading={variant === "detail" ? "eager" : "lazy"}
          onError={() => setFailedImageUrl(imageUrl)}
          src={imageUrl}
          style={{ objectPosition: presentation.position }}
          width={800}
        />
        <figcaption className="absolute top-3 left-3 border border-black/10 bg-white/92 px-2 py-1 text-xs font-semibold tracking-[0.08em] text-neutral-900 uppercase shadow-sm">
          {t(labelKey)}
        </figcaption>
      </figure>
    )
  }

  return (
    <PedalMediaPlaceholder
      accentColor={presentation.accentColor}
      pedal={pedal}
      reason={
        pedal.imageUrl && failedImageUrl === pedal.imageUrl
          ? "unavailable"
          : "pending"
      }
      variant={variant}
    />
  )
}
