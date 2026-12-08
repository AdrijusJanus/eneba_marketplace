import { useState } from 'react'
import type { Offer } from '../../types/product'
import { formatMoney } from '../../utils/money'

type OfferSort = 'price' | 'rating'

interface OfferComparisonProps {
  offers: Offer[]
  selectedId: number
  onSelect: (offer: Offer) => void
}

function sortOffers(offers: Offer[], sort: OfferSort): Offer[] {
  if (sort === 'price') return offers

  return [...offers].sort((a, b) => (b.seller.rating ?? 0) - (a.seller.rating ?? 0) || a.price.amount - b.price.amount)
}

/** Every seller's offer side by side, so buyers can compare price, rating and stock. */
export function OfferComparison({ offers, selectedId, onSelect }: OfferComparisonProps) {
  const [sort, setSort] = useState<OfferSort>('price')
  const best = offers[0]

  return (
    <section className="product-panel offers" aria-labelledby="offers-title">
      <div className="offers__header">
        <div>
          <h2 id="offers-title" className="product-panel__title">
            Compare offers
          </h2>
          <p className="offers__subtitle">
            {offers.length} {offers.length === 1 ? 'seller' : 'sellers'}
          </p>
        </div>
        {offers.length > 1 && (
          <label className="offers__sort">
            <span>Sort by</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as OfferSort)}>
              <option value="price">Lowest price</option>
              <option value="rating">Best seller rating</option>
            </select>
          </label>
        )}
      </div>

      <div className="offers__table" role="table" aria-label="Seller offers">
        <div className="offers__row offers__row--head" role="row">
          <span role="columnheader">Seller</span>
          <span role="columnheader">Rating</span>
          <span role="columnheader">In stock</span>
          <span role="columnheader">Price</span>
          <span role="columnheader">
            <span className="visually-hidden">Choose</span>
          </span>
        </div>

        {sortOffers(offers, sort).map((offer) => {
          const isBest = offer.id === best.id
          const isSelected = offer.id === selectedId
          const difference = offer.price.amount - best.price.amount

          return (
            <div key={offer.id} className="offers__row" role="row" data-selected={isSelected}>
              <span role="cell" className="offers__seller">
                {offer.seller.name}
                {isBest && <span className="offers__badge">Best price</span>}
              </span>
              <span role="cell" className="offers__rating">
                {offer.seller.rating !== null ? `★ ${offer.seller.rating.toFixed(1)}` : 'New seller'}
                <span className="offers__reviews">
                  {offer.seller.reviews_count.toLocaleString()} reviews
                </span>
              </span>
              <span role="cell">{offer.stock}</span>
              <span role="cell" className="offers__price">
                <strong>{formatMoney(offer.price)}</strong>
                {difference > 0 && (
                  <span className="offers__difference">
                    +{formatMoney({ amount: difference, currency: offer.price.currency })}
                  </span>
                )}
              </span>
              <span role="cell">
                <button
                  type="button"
                  className="offers__select"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(offer)}
                >
                  {isSelected ? 'Selected' : 'Select'}
                </button>
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
