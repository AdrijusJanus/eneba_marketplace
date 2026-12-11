import { useEffect, useState } from 'react'
import { ProductCard } from '../components/ProductCard'
import { FilterSidebar } from '../components/Store/FilterSidebar'
import { Pagination } from '../components/Store/Pagination'
import { sortOptionsFor, useStoreQuery } from '../hooks/useStoreQuery'
import { getProducts, getStoreFilters } from '../services/store'
import type { ProductListResponse, ProductSort, StoreFilterOptions } from '../types/store'
import './StorePage.css'

/** The last response, tagged with the query it was loaded for. */
type Result = { key: string; data: ProductListResponse } | { key: string; error: string }

export default function StorePage() {
  const [query, updateQuery, clearFilters] = useStoreQuery()
  const [options, setOptions] = useState<StoreFilterOptions | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const queryKey = JSON.stringify(query)

  useEffect(() => {
    const controller = new AbortController()

    getStoreFilters(controller.signal)
      .then(setOptions)
      .catch(() => {
        // Without filter options the products still show; the sidebar stays empty.
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    getProducts(query, controller.signal)
      .then((data) => setResult({ key: queryKey, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Unknown error'
        setResult({ key: queryKey, error: message })
      })

    return () => controller.abort()
  }, [query, queryKey])

  const changePage = (page: number) => {
    updateQuery({ page })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // While a new query loads, the previous products stay visible (dimmed).
  const loading = result?.key !== queryKey
  const data = result !== null && 'data' in result ? result.data : null
  const error = !loading && result !== null && 'error' in result ? result.error : null
  const total = data?.meta.total ?? 0

  return (
    <main className="store">
      <div className="store__header">
        <div>
          <h1 className="store__title">
            {query.q ? `Results for “${query.q}”` : (data?.collection?.title ?? 'Store')}
          </h1>
          {data && (
            <p className="store__count">
              {total} {total === 1 ? 'product' : 'products'}
              {query.q && (
                <button type="button" className="store__clear-search" onClick={() => updateQuery({ q: '' })}>
                  Clear search
                </button>
              )}
              {query.collection && (
                <button
                  type="button"
                  className="store__clear-search"
                  onClick={() => updateQuery({ collection: '', sort: query.q ? 'relevance' : 'newest' })}
                >
                  Show all products
                </button>
              )}
            </p>
          )}
        </div>

        <div className="store__controls">
          <button
            type="button"
            className="store__filters-toggle"
            aria-expanded={filtersOpen}
            aria-controls="store-filters"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            Filters
          </button>
          <label className="store__sort">
            <span>Sort by</span>
            <select
              value={query.sort}
              onChange={(event) => updateQuery({ sort: event.target.value as ProductSort })}
            >
              {sortOptionsFor(query.q).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="store__layout">
        <aside id="store-filters" className="store__sidebar" data-open={filtersOpen}>
          {options && (
            <FilterSidebar options={options} query={query} onChange={updateQuery} onClear={clearFilters} />
          )}
        </aside>

        <section className="store__results" aria-busy={loading} aria-label="Products">
          {error && (
            <p className="store__notice store__notice--error" role="alert">
              Could not load products ({error}).
            </p>
          )}

          {data && data.data.length === 0 && (
            <p className="store__notice">No products match these filters.</p>
          )}

          {data && data.data.length > 0 && (
            <div className="store__grid" data-loading={loading}>
              {data.data.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {loading && !data && !error && <p className="store__notice">Loading…</p>}

          {data && (
            <Pagination page={data.meta.current_page} lastPage={data.meta.last_page} onChange={changePage} />
          )}
        </section>
      </div>
    </main>
  )
}
