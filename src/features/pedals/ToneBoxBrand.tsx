import { useId } from "react"

import { cn } from "@/lib/utils"

export function ToneBoxBrand({
  appearance = "default",
  className,
}: {
  appearance?: "default" | "overlay"
  className?: string
}) {
  const gradientPrefix = useId().replaceAll(":", "")
  const glassTopId = `${gradientPrefix}-glass-top`
  const glassLeftId = `${gradientPrefix}-glass-left`
  const glassRightId = `${gradientPrefix}-glass-right`

  return (
    <h1
      className={cn("flex min-w-0 items-center gap-3 text-balance", className)}
    >
      <svg
        aria-hidden="true"
        className="size-11 shrink-0 sm:size-12"
        data-testid="tonebox-brand-icon"
        fill="none"
        viewBox="0 0 64 64"
      >
        <defs>
          <linearGradient
            id={glassTopId}
            x1="18"
            x2="44"
            y1="21"
            y2="37"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="currentColor" stopOpacity="0.42" />
            <stop offset="0.48" stopColor="currentColor" stopOpacity="0.16" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient
            id={glassLeftId}
            x1="15"
            x2="34"
            y1="31"
            y2="55"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="currentColor" stopOpacity="0.3" />
            <stop offset="0.55" stopColor="currentColor" stopOpacity="0.1" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.24" />
          </linearGradient>
          <linearGradient
            id={glassRightId}
            x1="50"
            x2="31"
            y1="30"
            y2="56"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="currentColor" stopOpacity="0.2" />
            <stop offset="0.52" stopColor="currentColor" stopOpacity="0.08" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        <g
          data-testid="tonebox-brand-glass"
          opacity={appearance === "overlay" ? "1" : "0.86"}
          stroke="none"
        >
          <path d="M14 28 6.5 40.75 14 42.25Z" fill={`url(#${glassLeftId})`} />
          <path
            d="M50 28 57.5 40.75 50 42.25Z"
            fill={`url(#${glassRightId})`}
          />
          <path
            d="M14 28 32 39 32 57 14 47Z"
            data-testid="tonebox-brand-glass-left"
            fill={`url(#${glassLeftId})`}
          />
          <path
            d="M32 39 50 28 50 47 32 57Z"
            data-testid="tonebox-brand-glass-right"
            fill={`url(#${glassRightId})`}
          />
          <path
            d="m14 28 18-10 18 10-18 11-18-11Z"
            data-testid="tonebox-brand-glass-top"
            fill={`url(#${glassTopId})`}
          />
        </g>

        <g
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
        >
          <path
            d="M14 28 6.5 40.75 14 42.25"
            data-testid="tonebox-brand-lid-left"
          />
          <path
            d="M50 28 57.5 40.75 50 42.25"
            data-testid="tonebox-brand-lid-right"
          />
          <path
            d="M14 28v19l18 10V39M50 28v19L32 57"
            data-testid="tonebox-brand-body"
          />
          <path
            data-testid="tonebox-brand-plane"
            d="m14 28 18-10 18 10-18 11-18-11Z"
          />
        </g>
        <path
          d="M36.25 25.5V3.45c0-1.18 1.14-2.02 2.26-1.64l9.1 3.12A3.5 3.5 0 0 1 50 8.24v3.88c0 3.3-1.38 6.22-3.68 8.05-.64.51-1.58-.03-1.4-.82.45-2.04 1.9-3.74 2.28-5.66.4-2.05-.67-3.78-2.57-4.43l-5.18-1.77V25.5h-3.2ZM39.45 25.3c.43 2.63-2.23 5.52-5.96 6.47s-7.14-.41-7.58-3.04c-.43-2.63 2.23-5.52 5.96-6.47s7.14.41 7.58 3.04Z"
          data-testid="tonebox-brand-note"
          fill="currentColor"
          stroke="none"
        />
      </svg>
      <span
        className="font-wordmark text-2xl leading-none font-semibold tracking-[-0.04em] sm:text-3xl"
        translate="no"
      >
        ToneBox
      </span>
    </h1>
  )
}
