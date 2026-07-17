export interface PedalType {
  id: string
  slug: string
  name: string
}

export interface ToneTag {
  id: string
  slug: string
  name: string
  color: string | null
}

export interface Pedal {
  id: string
  slug: string
  brand: string
  model: string
  description: string
  dailyRate: string
  depositAmount: string
  stockCount: number
  imageUrl: string | null
  imageAlt: string | null
  assetSource: string
  audioPreset: Record<string, unknown>
  visualConfig: Record<string, unknown>
  isActive: boolean
  type: PedalType
  toneTags: ToneTag[]
}

export interface PedalFilters {
  type?: string
  toneTag?: string
  q?: string
  availableOnly?: boolean
}
