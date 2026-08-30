import { describe, expect, it } from "vitest"

import { resolvePostLoginDestination } from "./post-login-navigation"

const origin = "https://tonebox.test"

describe("resolvePostLoginDestination", () => {
  it.each([
    ["customer", "/", "/"],
    ["admin", "/pedals/2", "/pedals/2"],
    ["customer", "/pedals/2?lang=en-US#request", "/pedals/2?lang=en-US"],
    ["admin", "/?type=delay&lang=en-US", "/?type=delay&lang=en-US"],
    ["customer", "/orders", "/orders"],
    ["customer", "/orders/42", "/orders/42"],
    ["admin", "/orders/42", "/orders/42"],
    ["admin", "/admin/orders", "/admin/orders"],
    ["admin", "/admin/inventory", "/admin/inventory"],
  ] as const)("keeps a valid %s target", (role, returnTo, expected) => {
    expect(resolvePostLoginDestination(returnTo, role, origin)).toBe(expected)
  })

  it.each([
    ["customer", null, "/orders"],
    ["admin", null, "/admin/orders"],
    ["customer", "/admin/orders", "/orders"],
    ["admin", "/orders", "/admin/orders"],
    ["customer", "/admin/inventory", "/orders"],
    ["customer", "//evil.test", "/orders"],
    ["customer", "/\\evil.test", "/orders"],
    ["customer", "/orders\\42", "/orders"],
    ["admin", "/orders\\42", "/admin/orders"],
    ["customer", "/\\tonebox.test/orders", "/orders"],
    ["admin", "/\\tonebox.test/orders", "/admin/orders"],
    ["customer", "https://evil.test/pedals/2", "/orders"],
    ["customer", "pedals/2", "/orders"],
    ["customer", "/login", "/orders"],
    ["customer", "/unknown", "/orders"],
    ["customer", "/pedals/0", "/orders"],
  ] as const)("falls back for %s target %s", (role, returnTo, expected) => {
    expect(resolvePostLoginDestination(returnTo, role, origin)).toBe(expected)
  })
})
