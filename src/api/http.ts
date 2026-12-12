type Fetcher = (input: string, init?: RequestInit) => Promise<Response>

export type ApiOptions = Omit<RequestInit, "body"> & {
  baseUrl?: string
  body?: BodyInit | null
  fetcher?: Fetcher
  json?: unknown
}

type ErrorEnvelope = {
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
}

type DataEnvelope<T> = {
  data: T
}

export class ApiError extends Error {
  readonly code: string
  readonly details: unknown
  readonly status: number

  constructor({
    code,
    details,
    message,
    status,
  }: {
    code: string
    details?: unknown
    message: string
    status: number
  }) {
    super(message)
    this.name = "ApiError"
    this.code = code
    this.details = details ?? {}
    this.status = status
  }
}

function getBaseUrl(baseUrl = import.meta.env.VITE_API_BASE_URL) {
  if (!baseUrl || baseUrl.trim().length === 0) {
    throw new Error("VITE_API_BASE_URL is required")
  }

  return baseUrl.trim().replace(/\/+$/, "")
}

async function readJson<T>(response: Response): Promise<T> {
  let body: T

  try {
    body = (await response.json()) as T
  } catch {
    throw new ApiError({
      code: response.ok ? "INVALID_RESPONSE" : "HTTP_ERROR",
      message: response.ok
        ? "Response was not valid JSON"
        : `Request failed: ${response.status}`,
      status: response.status,
    })
  }

  if (!response.ok) {
    const errorBody = body as ErrorEnvelope

    throw new ApiError({
      code: errorBody?.error?.code ?? "HTTP_ERROR",
      details: errorBody?.error?.details,
      message:
        errorBody?.error?.message ?? `Request failed: ${response.status}`,
      status: response.status,
    })
  }

  if (!body || typeof body !== "object" || !("data" in body)) {
    throw new ApiError({
      code: "INVALID_RESPONSE",
      message: "Missing response data",
      status: response.status,
    })
  }

  return body
}

export async function requestData<T>(path: string, options: ApiOptions = {}) {
  const {
    baseUrl,
    body,
    fetcher = fetch,
    headers,
    json,
    ...requestOptions
  } = options

  if (body !== undefined && json !== undefined) {
    throw new Error("Use either body or json, not both")
  }

  const requestInit: RequestInit = {
    ...requestOptions,
    credentials: "include",
  }

  if (json !== undefined) {
    requestInit.body = JSON.stringify(json)
    const jsonHeaders = new Headers(headers)
    if (!jsonHeaders.has("Content-Type"))
      jsonHeaders.set("Content-Type", "application/json")
    requestInit.headers = jsonHeaders
  } else {
    if (body !== undefined) {
      requestInit.body = body
    }

    if (headers !== undefined) {
      requestInit.headers = headers
    }
  }

  const response = await fetcher(`${getBaseUrl(baseUrl)}${path}`, requestInit)
  const envelope = await readJson<DataEnvelope<T>>(response)

  return envelope.data
}
