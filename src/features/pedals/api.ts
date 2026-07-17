import type { Pedal, PedalFilters, PedalType, ToneTag } from "./pedals.types"

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>

type ApiOptions = {
  baseUrl?: string
  fetcher?: Fetcher
  signal?: AbortSignal
}

type DataEnvelope<T> = {
  data: T
}

type ErrorEnvelope = {
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
}

function getBaseUrl(baseUrl = import.meta.env.VITE_API_BASE_URL) {
  if (!baseUrl || baseUrl.trim().length === 0) {
    throw new Error("VITE_API_BASE_URL is required")
  }

  return baseUrl.trim().replace(/\/+$/, "")
}

function buildUrl(path: string, options: ApiOptions = {}) {
  return `${getBaseUrl(options.baseUrl)}${path}`
}

async function readJson<T>(response: Response): Promise<T> {
  let body: T

  try {
    body = (await response.json()) as T
  } catch {
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`)
    }

    throw new Error("Response was not valid JSON")
  }

  if (!response.ok) {
    const errorBody = body as ErrorEnvelope
    throw new Error(errorBody.error?.message ?? `Request failed: ${response.status}`)
  }

  return body
}

async function requestData<T>(path: string, options: ApiOptions = {}) {
  const fetcher = options.fetcher ?? fetch
  const url = buildUrl(path, options)
  const response = options.signal
    ? await fetcher(url, { signal: options.signal })
    : await fetcher(url)
  const body = await readJson<DataEnvelope<T>>(response)

  return body.data
}

function toPedalsQuery(filters: PedalFilters) {
  const params = new URLSearchParams()

  if (filters.type) {
    params.set("type", filters.type)
  }

  if (filters.toneTag) {
    params.set("toneTag", filters.toneTag)
  }

  if (filters.q) {
    params.set("q", filters.q)
  }

  if (filters.availableOnly !== undefined) {
    params.set("availableOnly", String(filters.availableOnly))
  }

  const query = params.toString()

  return query ? `?${query}` : ""
}

export function listPedals(filters: PedalFilters = {}, options: ApiOptions = {}) {
  return requestData<Pedal[]>(`/pedals${toPedalsQuery(filters)}`, options)
}

export function getPedal(id: string, options: ApiOptions = {}) {
  return requestData<Pedal>(`/pedals/${id}`, options)
}

export async function getCatalogFilters(options: ApiOptions = {}) {
  const [toneTags, pedalTypes] = await Promise.all([
    requestData<ToneTag[]>("/tone-tags", options),
    requestData<PedalType[]>("/pedal-types", options),
  ])

  return { toneTags, pedalTypes }
}
