import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import type { CartItem } from '../../types/cart'
import { TrashIcon } from '../Header/icons'
import { formatMoney } from '../../utils/money'

interface CartItemRowProps {
  item: CartItem
}

export function CartItemRow({ item }: CartItemRowProps) {
  const { updateItem, removeItem } = useCart()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong.')
      setBusy(false)
      return
    }
    setBusy(false)
  }

  const setQuantity = (quantity: number) => run(() => updateItem(item.id, quantity))

  return (
    <li className="cart-item" data-available={item.available} aria-busy={busy}>
      <Link to={`/product/${item.product.id}`} className="cart-item__media" tabIndex={-1} aria-hidden="true">
        {item.product.image_url ? (
          <img src={item.product.image_url} alt="" />
        ) : (
          <span className="cart-item__placeholder">{item.product.title.charAt(0)}</span>
        )}
      </Link>

      <div className="cart-item__info">
        <Link to={`/product/${item.product.id}`} className="cart-item__title">
          {item.product.title}
        </Link>
        <p className="cart-item__meta">
          {item.product.platform} · {item.product.region}
        </p>
        <p className="cart-item__seller">Sold by {item.offer.seller_name}</p>
        {!item.available && <p className="cart-item__unavailable">No longer available from this seller</p>}
        {error && (
          <p className="cart-item__error" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="cart-item__controls">
        <div className="quantity" role="group" aria-label={`Quantity of ${item.product.title}`}>
          <button
            type="button"
            className="quantity__button"
            aria-label="Decrease quantity"
            disabled={busy || item.quantity <= 1}
            onClick={() => setQuantity(item.quantity - 1)}
          >
            −
          </button>
          <span className="quantity__value" aria-live="polite">
            {item.quantity}
          </span>
          <button
            type="button"
            className="quantity__button"
            aria-label="Increase quantity"
            disabled={busy || !item.available || item.quantity >= item.max_quantity}
            onClick={() => setQuantity(item.quantity + 1)}
          >
            +
          </button>
        </div>

        <div className="cart-item__price">
          <strong>{formatMoney(item.line_total)}</strong>
          {item.quantity > 1 && <span>{formatMoney(item.unit_price)} each</span>}
        </div>

        <button
          type="button"
          className="cart-item__remove"
          disabled={busy}
          aria-label={`Remove ${item.product.title} from cart`}
          title="Remove"
          onClick={() => run(() => removeItem(item.id))}
        >
          <TrashIcon />
        </button>
      </div>
    </li>
  )
}
