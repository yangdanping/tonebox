import type { ComponentProps } from "react"

import { preserveLocale, shouldHandleClientNavigation } from "@/lib/navigation"

type AppLinkProps = Omit<ComponentProps<"a">, "href" | "onClick"> & {
  href: string
  onNavigate: (path: string) => void
}

export function AppLink({ href, onNavigate, ...props }: AppLinkProps) {
  const path = preserveLocale(href)
  return (
    <a
      {...props}
      href={path}
      onClick={(event) => {
        if (!shouldHandleClientNavigation(event)) return
        event.preventDefault()
        onNavigate(path)
      }}
    />
  )
}
