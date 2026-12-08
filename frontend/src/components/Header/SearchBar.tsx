import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { SearchIcon } from './icons'

const STORE_PATH = '/store'

interface SearchFormProps {
  initialQuery: string
  onSearch: (query: string) => void
}

function SearchForm({ initialQuery, onSearch }: SearchFormProps) {
  const [query, setQuery] = useState(initialQuery)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSearch(query.trim())
  }

  return (
    <form className="search-bar" role="search" onSubmit={handleSubmit}>
      <SearchIcon className="search-bar__icon" />
      <input
        type="search"
        className="search-bar__input"
        placeholder="Search for games, gift cards and more"
        aria-label="Search products by name"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
    </form>
  )
}

/**
 * Searches the store by product name. On the store page it keeps the
 * current filters and sort; anywhere else it opens the store.
 */
export function SearchBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const onStore = location.pathname === STORE_PATH
  const currentQuery = onStore ? (searchParams.get('q') ?? '') : ''

  const search = (query: string) => {
    if (!onStore && query === '') return

    const params = onStore ? new URLSearchParams(searchParams) : new URLSearchParams()
    params.delete('page')
    if (query === '') {
      params.delete('q')
    } else {
      params.set('q', query)
    }

    const search = params.toString()
    navigate(search ? `${STORE_PATH}?${search}` : STORE_PATH)
  }

  // Re-mount the form when the URL's query changes (e.g. "Clear search"),
  // so the input always shows the search that is actually applied.
  return <SearchForm key={currentQuery} initialQuery={currentQuery} onSearch={search} />
}
