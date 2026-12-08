import { useState } from 'react'
import type { Money } from '../../types/homepage'
import type { Offer } from '../../types/product'
import { formatMoney } from '../../utils/money'

interface PurchasePanelProps {
  offer: Offer | null
  isBestOffer: boolean
  originalPrice: Money | null
}

export function PurchasePanel({ offer, isBestOffer, originalPrice }: PurchasePanelProps) {
  const [notice, setNotice] = useState<string | null>(null)

  if (offer === null) {
    return (
      <div className="purchase-panel">
        <p className="purchase-panel__unavailable">No sellers have this product in stock right now.</p>
      </div>
    )
  }

  const discount =
    originalPrice && originalPrice.amount > offer.price.amount
      ? Math.round((1 - offer.price.amount / originalPrice.amount) * 100)
      : null

  // Cart and checkout are not built yet.
  const comingSoon = () => setNotice('Cart and checkout are coming soon.')

  return (
    <div className="purchase-panel">
      {isBestOffer && <span className="purchase-panel__best">Best price</span>}

      <div className="purchase-panel__price">
        <strong>{formatMoney(offer.price)}</strong>
        {discount !== null && originalPrice && (
          <span className="purchase-panel__original">
            <s>{formatMoney(originalPrice)}</s>
            <span className="purchase-panel__discount">-{discount}%</span>
          </span>
        )}
      </div>

      <p className="purchase-panel__seller">
        Sold by <strong>{offer.seller.name}</strong>
        {offer.seller.rating !== null && <> · ★ {offer.seller.rating.toFixed(1)}</>}
      </p>
      <p className="purchase-panel__stock">{offer.stock} in stock</p>

      <div className="purchase-panel__actions">
        <button type="button" className="purchase-panel__button purchase-panel__button--primary" onClick={comingSoon}>
          Buy now
        </button>
        <button type="button" className="purchase-panel__button" onClick={comingSoon}>
          Add to cart
        </button>
      </div>

      {notice && (
        <p className="purchase-panel__notice" role="status">
          {notice}
        </p>
      )}
    </div>
  )
}
