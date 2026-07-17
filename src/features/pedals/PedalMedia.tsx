import * as React from "react"

import { PedalBlueprint } from "./PedalBlueprint"
import { getBlueprintTemplate } from "./pedal-visual-config"
import type { Pedal } from "./pedals.types"

export function PedalMedia({
  pedal,
  variant,
}: {
  pedal: Pedal
  variant: "thumbnail" | "detail"
}) {
  const [failedImageUrl, setFailedImageUrl] = React.useState<string | null>(
    null
  )
  const template = getBlueprintTemplate(pedal)

  if (pedal.imageUrl && failedImageUrl !== pedal.imageUrl) {
    const imageUrl = pedal.imageUrl

    return (
      <div className="relative aspect-[4/3] min-h-36 overflow-hidden border border-foreground/10 bg-muted">
        <img
          alt={pedal.imageAlt ?? `${pedal.brand} ${pedal.model} pedal`}
          className="h-full w-full object-cover"
          fetchPriority={variant === "detail" ? "high" : "auto"}
          height={600}
          loading={variant === "detail" ? "eager" : "lazy"}
          onError={() => setFailedImageUrl(imageUrl)}
          src={imageUrl}
          width={800}
        />
      </div>
    )
  }

  return <PedalBlueprint pedal={pedal} template={template} variant={variant} />
}
