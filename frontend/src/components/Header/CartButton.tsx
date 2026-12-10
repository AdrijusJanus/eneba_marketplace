import { Link } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import { CartIcon } from './icons'

/** Opens the cart; shows how many items it holds. */
export function CartButton() {
  const { cart } = useCart()
  const count = cart?.summary.items_count ?? 0
  const label = count > 0 ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart'

  return (
    <Link to="/cart" className="header-button header-button--icon cart-button" aria-label={label}>
      <CartIcon />
      {count > 0 && (
        <span className="cart-button__count" aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
