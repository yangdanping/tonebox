import { ApiError, requestData, type ApiOptions } from "@/api/http"

import type { AuthUser, DevLoginInput, LoginInput } from "./auth.types"

export async function getCurrentUser(options: ApiOptions = {}) {
  try {
    return await requestData<AuthUser>("/auth/me", options)
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      error.code === "UNAUTHENTICATED"
    ) {
      return null
    }

    throw error
  }
}

export function login(input: LoginInput, options: ApiOptions = {}) {
  return requestData<AuthUser>("/auth/login", {
    ...options,
    json: input,
    method: "POST",
  })
}

export function devLogin(input: DevLoginInput, options: ApiOptions = {}) {
  return requestData<AuthUser>("/auth/dev-login", {
    ...options,
    json: input,
    method: "POST",
  })
}

export function logout(options: ApiOptions = {}) {
  return requestData<{ ok: true }>("/auth/logout", {
    ...options,
    method: "POST",
  })
}
