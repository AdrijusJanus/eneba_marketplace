import type { Product } from './homepage'

export type ProductSort =
  | 'relevance'
  | 'newest'
  | 'oldest'
  | 'name_asc'
  | 'name_desc'
  | 'best_selling'
  | 'top_rated'
  | 'biggest_discount'

export interface StoreQuery {
  q: string
  /** A homepage section's key ("Show all"), e.g. "best-deals"; '' for the whole store. */
  collection: string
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
  /** The homepage section being shown, if any. */
  collection: { key: string; title: string } | null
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
