import { useState, type FormEvent } from 'react'
import type { StoreQueryChange } from '../../hooks/useStoreQuery'
import type { FilterOption, StoreFilterOptions, StoreQuery } from '../../types/store'

interface CheckboxOption extends FilterOption {
  label: string
}

interface CheckboxGroupProps {
  title: string
  options: CheckboxOption[]
  selected: string[]
  onChange: (selected: string[]) => void
}

function CheckboxGroup({ title, options, selected, onChange }: CheckboxGroupProps) {
  if (options.length === 0) return null

  const toggle = (value: string) => {
    onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value])
  }

  return (
    <fieldset className="filter-group">
      <legend className="filter-group__title">{title}</legend>
      <ul className="filter-group__options">
        {options.map((option) => (
          <li key={option.value}>
            <label className="filter-option">
              <input
                type="checkbox"
                checked={selected.includes(option.value)}
                onChange={() => toggle(option.value)}
              />
              <span className="filter-option__label">{option.label}</span>
              <span className="filter-option__count">{option.count}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  )
}

interface PriceFilterProps {
  min: string
  max: string
  bounds: StoreFilterOptions['price']
  onApply: (min: string, max: string) => void
}

function PriceFilter({ min, max, bounds, onApply }: PriceFilterProps) {
  const [draftMin, setDraftMin] = useState(min)
  const [draftMax, setDraftMax] = useState(max)

  const low = draftMin === '' ? null : Number(draftMin)
  const high = draftMax === '' ? null : Number(draftMax)
  const invalid = low !== null && high !== null && high < low

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!invalid) onApply(draftMin, draftMax)
  }

  return (
    <form className="filter-group" onSubmit={handleSubmit}>
      <span className="filter-group__title">Price ({bounds.currency})</span>
      <div className="price-filter">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          className="price-filter__input"
          placeholder={`From ${Math.floor(bounds.min)}`}
          aria-label="Minimum price"
          value={draftMin}
          onChange={(event) => setDraftMin(event.target.value)}
        />
        <span aria-hidden="true">–</span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          className="price-filter__input"
          placeholder={`To ${Math.ceil(bounds.max)}`}
          aria-label="Maximum price"
          value={draftMax}
          onChange={(event) => setDraftMax(event.target.value)}
        />
        <button type="submit" className="price-filter__apply" disabled={invalid}>
          Go
        </button>
      </div>
      {invalid && <p className="price-filter__error">Max must be at least min.</p>}
    </form>
  )
}

interface FilterSidebarProps {
  options: StoreFilterOptions
  query: StoreQuery
  onChange: (change: StoreQueryChange) => void
  onClear: () => void
}

export function FilterSidebar({ options, query, onChange, onClear }: FilterSidebarProps) {
  const hasFilters =
    query.platforms.length > 0 ||
    query.regions.length > 0 ||
    query.genres.length > 0 ||
    query.priceMin !== '' ||
    query.priceMax !== ''

  return (
    <div className="filter-sidebar">
      <div className="filter-sidebar__header">
        <h2 className="filter-sidebar__title">Filters</h2>
        {hasFilters && (
          <button type="button" className="filter-sidebar__clear" onClick={onClear}>
            Clear all
          </button>
        )}
      </div>

      <CheckboxGroup
        title="Platform"
        options={options.platforms.map((option) => ({ ...option, label: option.value }))}
        selected={query.platforms}
        onChange={(platforms) => onChange({ platforms })}
      />
      <CheckboxGroup
        title="Region"
        options={options.regions.map((option) => ({ ...option, label: option.value }))}
        selected={query.regions}
        onChange={(regions) => onChange({ regions })}
      />
      <PriceFilter
        // Reset the inputs whenever the applied price changes (e.g. "Clear all").
        key={`${query.priceMin}-${query.priceMax}`}
        min={query.priceMin}
        max={query.priceMax}
        bounds={options.price}
        onApply={(priceMin, priceMax) => onChange({ priceMin, priceMax })}
      />
      <CheckboxGroup
        title="Genre"
        options={options.genres}
        selected={query.genres}
        onChange={(genres) => onChange({ genres })}
      />
    </div>
  )
}
