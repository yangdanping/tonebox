import { useId, type CSSProperties } from "react"

import { useI18n } from "@/i18n/useI18n"

import { getOrderEventTitle } from "./order-copy"
import type { OrderEvent } from "./orders.types"

import "./OrderTimeline.css"

export function OrderTimeline({ events }: { events: readonly OrderEvent[] }) {
  const { locale, t } = useI18n()
  const headingId = useId()
  const displayEvents = [...events].reverse()
  const segmentCount = Math.max(displayEvents.length - 1, 1)
  const segmentDuration = 3 / segmentCount
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })

  return (
    <section aria-labelledby={headingId}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold" id={headingId}>
          {t("orders.timeline")}
        </h2>
        {displayEvents.length > 1 ? (
          <span className="text-xs text-muted-foreground">
            {t("orders.timelineNewestFirst")}
          </span>
        ) : null}
      </div>

      {displayEvents.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {t("orders.timelineEmpty")}
        </p>
      ) : (
        <ol
          aria-labelledby={headingId}
          className="order-timeline mt-6"
          key={events.map((event) => event.id).join(":")}
        >
          {displayEvents.map((event, index) => (
            <li
              aria-current={index === 0 ? "true" : undefined}
              className="order-timeline-event"
              key={event.id}
            >
              {index < displayEvents.length - 1 ? (
                <span aria-hidden="true" className="order-timeline-connector">
                  <span
                    className="order-timeline-flow"
                    style={
                      {
                        "--flow-duration": `${segmentDuration}s`,
                        "--flow-delay": `${(displayEvents.length - 2 - index) * segmentDuration}s`,
                      } as CSSProperties
                    }
                  />
                </span>
              ) : null}
              <span aria-hidden="true" className="order-timeline-node" />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="leading-6 font-medium">
                  {getOrderEventTitle(event, t)}
                </p>
                {index === 0 ? (
                  <span className="text-xs font-medium text-muted-foreground">
                    {t("orders.timelineLatest")}
                  </span>
                ) : null}
              </div>
              <time
                className="mt-1 block text-sm text-muted-foreground tabular-nums"
                dateTime={event.createdAt}
              >
                {dateTime.format(new Date(event.createdAt))}
              </time>
              {event.description ? (
                <p className="mt-2 max-w-prose text-sm break-words text-muted-foreground">
                  {event.description}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
