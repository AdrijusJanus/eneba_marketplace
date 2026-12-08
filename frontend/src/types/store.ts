import type { Product } from './homepage'

export type ProductSort = 'relevance' | 'newest' | 'oldest' | 'name_asc' | 'name_desc'

export interface StoreQuery {
  q: string
  platforms: string[]
  regions: string[]
  genres: string[]
  priceMin: string
  priceMax: string
  sort: ProductSort
  page: number
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number | null
  to: number | null
}

export interface ProductListResponse {
  data: Product[]
  meta: PaginationMeta
}

export interface FilterOption {
  value: string
  count: number
}

export interface GenreOption extends FilterOption {
  label: string
}

export interface StoreFilterOptions {
  platforms: FilterOption[]
  regions: FilterOption[]
  genres: GenreOption[]
  price: {
    min: number
    max: number
    currency: string
  }
}
