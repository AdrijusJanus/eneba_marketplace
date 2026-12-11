import { API_BASE_URL } from './api'
import type { ProductListResponse, StoreFilterOptions, StoreQuery } from '../types/store'

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Request failed with HTTP ${response.status}`)
  }

  return (await response.json()) as T
}

export function getProducts(query: StoreQuery, signal?: AbortSignal): Promise<ProductListResponse> {
  const params = new URLSearchParams()

  if (query.q) params.set('q', query.q)
  if (query.collection) params.set('collection', query.collection)
  query.platforms.forEach((value) => params.append('platforms[]', value))
  query.regions.forEach((value) => params.append('regions[]', value))
  query.genres.forEach((value) => params.append('genres[]', value))
  if (query.priceMin) params.set('price_min', query.priceMin)
  if (query.priceMax) params.set('price_max', query.priceMax)
  params.set('sort', query.sort)
  params.set('page', String(query.page))

  return getJson<ProductListResponse>(`/api/products?${params.toString()}`, signal)
}

export function getStoreFilters(signal?: AbortSignal): Promise<StoreFilterOptions> {
  return getJson<StoreFilterOptions>('/api/products/filters', signal)
}
