import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ProductSort, StoreQuery } from '../types/store'

interface SortOption {
  value: ProductSort
  label: string
  /** Only offered while searching. */
  searchOnly?: boolean
}

const SORT_OPTIONS: SortOption[] = [
  { value: 'relevance', label: 'Best match', searchOnly: true },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
  { value: 'best_selling', label: 'Best selling' },
  { value: 'top_rated', label: 'Top rated' },
  { value: 'biggest_discount', label: 'Biggest discount' },
]

/** The sort options that apply: "Best match" only when there is a search. */
export function sortOptionsFor(q: string): SortOption[] {
  return SORT_OPTIONS.filter((option) => !option.searchOnly || q !== '')
}

/** Searches show the best matches first; browsing shows the newest first. */
function defaultSort(q: string): ProductSort {
  return q ? 'relevance' : 'newest'
}

function isSort(value: string | null, q: string): value is ProductSort {
  return sortOptionsFor(q).some((option) => option.value === value)
}

function isPrice(value: string | null): value is string {
  return value !== null && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0
}

export type StoreQueryChange = Partial<Omit<StoreQuery, 'page'>> & { page?: number }

/**
 * The store's filters, sort and page live in the URL (e.g.
 * /store?platform=Steam&sort=name_asc&page=2), so results can be shared and
 * the browser's back button works.
 */
export function useStoreQuery(): [StoreQuery, (change: StoreQueryChange) => void, () => void] {
  const [searchParams, setSearchParams] = useSearchParams()

  const query = useMemo<StoreQuery>(() => {
    const q = searchParams.get('q')?.trim() ?? ''
    const sort = searchParams.get('sort')
    const page = Number(searchParams.get('page'))
    const priceMin = searchParams.get('price_min')
    const priceMax = searchParams.get('price_max')

    return {
      q,
      collection: searchParams.get('collection') ?? '',
      platforms: searchParams.getAll('platform'),
      regions: searchParams.getAll('region'),
      genres: searchParams.getAll('genre'),
      priceMin: isPrice(priceMin) ? priceMin : '',
      priceMax: isPrice(priceMax) ? priceMax : '',
      sort: isSort(sort, q) ? sort : defaultSort(q),
      page: Number.isInteger(page) && page > 1 ? page : 1,
    }
  }, [searchParams])

  const update = useCallback(
    (change: StoreQueryChange) => {
      // Any change other than the page itself starts again from page 1.
      const next: StoreQuery = { ...query, page: 1, ...change }
      if (!isSort(next.sort, next.q)) next.sort = defaultSort(next.q)
      const params = new URLSearchParams()

      if (next.q) params.set('q', next.q)
      if (next.collection) params.set('collection', next.collection)
      next.platforms.forEach((value) => params.append('platform', value))
      next.regions.forEach((value) => params.append('region', value))
      next.genres.forEach((value) => params.append('genre', value))
      if (next.priceMin) params.set('price_min', next.priceMin)
      if (next.priceMax) params.set('price_max', next.priceMax)
      if (next.sort !== defaultSort(next.q)) params.set('sort', next.sort)
      if (next.page > 1) params.set('page', String(next.page))

      setSearchParams(params)
    },
    [query, setSearchParams],
  )

  const clearFilters = useCallback(() => {
    update({ platforms: [], regions: [], genres: [], priceMin: '', priceMax: '' })
  }, [update])

  return [query, update, clearFilters]
}
