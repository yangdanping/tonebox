import { ArrowLeft } from "lucide-react"

import { useI18n } from "@/i18n/useI18n"

import { AppLink } from "./AppLink"
import { buttonVariants } from "./ui/button"

export function PageNav({
  accountNavigation,
  backTo = "/",
  label,
  onNavigate,
}: {
  accountNavigation?: React.ReactNode
  backTo?: string
  label?: string
  onNavigate: (path: string) => void
}) {
  const { t } = useI18n()
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <AppLink
        className={buttonVariants({ variant: "ghost", size: "sm" })}
        href={backTo}
        onNavigate={onNavigate}
      >
        <ArrowLeft aria-hidden="true" />
        {label ?? t("orders.backToCatalog")}
      </AppLink>
      {accountNavigation}
    </div>
  )
}
