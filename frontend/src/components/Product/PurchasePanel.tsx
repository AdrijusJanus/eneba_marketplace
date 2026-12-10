import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import { ValidationError } from '../../services/http'
import type { Money } from '../../types/homepage'
import type { Offer } from '../../types/product'
import { formatMoney } from '../../utils/money'

interface PurchasePanelProps {
  offer: Offer | null
  isBestOffer: boolean
  originalPrice: Money | null
}

type Status = { kind: 'added' } | { kind: 'error'; message: string } | null

export function PurchasePanel({ offer, isBestOffer, originalPrice }: PurchasePanelProps) {
  const { addItem } = useCart()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(null)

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

  /** Add the selected offer; then either stay here or go to the cart. */
  const add = async (goToCart: boolean) => {
    setBusy(true)
    setStatus(null)
    try {
      await addItem(offer.id)
      if (goToCart) {
        navigate('/cart')
        return
      }
      setStatus({ kind: 'added' })
    } catch (error) {
      setStatus({
        kind: 'error',
        message: error instanceof ValidationError ? error.firstMessage() : 'Could not add to cart. Please try again.',
      })
    }
    setBusy(false)
  }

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
        <button
          type="button"
          className="purchase-panel__button purchase-panel__button--primary"
          disabled={busy}
          onClick={() => void add(true)}
        >
          Buy now
        </button>
        <button type="button" className="purchase-panel__button" disabled={busy} onClick={() => void add(false)}>
          {busy ? 'Adding…' : 'Add to cart'}
        </button>
      </div>

      {status?.kind === 'added' && (
        <p className="purchase-panel__notice" role="status">
          Added to your cart. <Link to="/cart">View cart</Link>
        </p>
      )}
      {status?.kind === 'error' && (
        <p className="purchase-panel__notice purchase-panel__notice--error" role="alert">
          {status.message}
        </p>
      )}
    </div>
  )
}
