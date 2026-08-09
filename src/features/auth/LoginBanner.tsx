import { AsciiImage } from "@/components/media/AsciiImage"
import { useI18n } from "@/i18n/useI18n"

export function LoginBanner() {
  const { t } = useI18n()

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-black lg:relative"
      data-testid="login-banner"
    >
      <AsciiImage
        alt={t("auth.loginBannerAlt")}
        background="#070707"
        backdropOpacity={0.3}
        cellSize={9}
        className="login-banner-motion aspect-auto h-full w-[112%] max-w-none"
        contrast={1.24}
        fetchPriority="high"
        focalPoint={{ x: 0.5, y: 0.55 }}
        loading="eager"
        src="/images/auth/login-pedal.jpg"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/60 lg:bg-black/15"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.38)_0%,rgba(0,0,0,0.06)_42%,rgba(0,0,0,0.48)_100%)] lg:bg-[linear-gradient(90deg,rgba(0,0,0,0.32)_0%,rgba(0,0,0,0.03)_58%,rgba(0,0,0,0.26)_100%)]"
      />
    </div>
  )
}
