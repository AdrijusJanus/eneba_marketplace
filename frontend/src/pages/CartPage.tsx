import { Link } from 'react-router-dom'
import { CartItemRow } from '../components/Cart/CartItemRow'
import { CartSummary } from '../components/Cart/CartSummary'
import { useCart } from '../hooks/useCart'
import './CartPage.css'

export default function CartPage() {
  const { cart, loading, error } = useCart()

  if (error) {
    return (
      <main className="cart-page">
        <p className="cart-page__notice cart-page__notice--error" role="alert">
          Could not load your cart ({error}).
        </p>
      </main>
    )
  }

  if (loading || cart === null) {
    return (
      <main className="cart-page">
        <p className="cart-page__notice">Loading your cart…</p>
      </main>
    )
  }

  if (cart.items.length === 0) {
    return (
      <main className="cart-page">
        <div className="cart-panel cart-page__message">
          <h1 className="cart-panel__title">My cart</h1>
          <p>Your cart is empty.</p>
          <div className="cart-page__actions">
            <Link to="/store" className="cart-page__button cart-page__button--primary">
              Browse the store
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="cart-page">
      <div className="cart-page__layout">
        {/* Left: price summary, discount code and checkout. */}
        <CartSummary cart={cart} />

        {/* Right: the products in the cart. */}
        <section className="cart-panel" aria-labelledby="cart-title">
          <h1 id="cart-title" className="cart-panel__title">
            My cart
          </h1>
          <ul className="cart-items">
            {cart.items.map((item) => (
              <CartItemRow key={item.id} item={item} />
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}
