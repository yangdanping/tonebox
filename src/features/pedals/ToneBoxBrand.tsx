import { cn } from "@/lib/utils"

export function ToneBoxBrand({
  appearance = "default",
  className,
}: {
  appearance?: "default" | "overlay"
  className?: string
}) {
  return (
    <h1
      className={cn(
        "flex min-w-0 items-center gap-3 text-balance",
        className
      )}
    >
      <svg
        aria-hidden="true"
        className="size-11 shrink-0 sm:size-12"
        data-testid="tonebox-brand-icon"
        fill="none"
        viewBox="0 0 64 64"
      >
        <g
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
        >
          <path d="M14 28 4 19 21 8l11 10-18 10Z" />
          <path d="m50 28 10-9L43 8 32 18l18 10Z" />
          <path d="M14 28v19l18 10V39M50 28v19L32 57" />
          <path
            className={
              appearance === "overlay"
                ? "fill-black/55"
                : "fill-background"
            }
            data-testid="tonebox-brand-plane"
            d="m14 28 18-10 18 10-18 11-18-11Z"
          />
          <path d="M36 2v23M36 2l12 4v10" />
          <ellipse
            cx="31"
            cy="29"
            rx="5"
            ry="3.5"
            transform="rotate(-12 31 29)"
          />
        </g>
      </svg>
      <span
        className="font-wordmark text-2xl leading-none font-semibold tracking-[-0.055em] sm:text-3xl"
        translate="no"
      >
        ToneBox
      </span>
    </h1>
  )
}
