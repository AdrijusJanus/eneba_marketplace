import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { BankList } from '../components/Checkout/BankList'
import { OrderSuccessModal } from '../components/Checkout/OrderSuccessModal'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useCheckoutStep } from '../hooks/useCheckoutStep'
import { getPaymentMethods, placeOrder } from '../services/checkout'
import { UnauthorizedError, ValidationError } from '../services/http'
import type { Bank, PlacedOrder } from '../types/checkout'
import { formatMoney } from '../utils/money'
import './CheckoutPage.css'

/** The bank list, tagged with the login it was loaded for. */
type LoadedBanks = { token: string; banks: Bank[] } | { token: string; error: string }

export default function CheckoutPage() {
  const { token, user, checking, logout } = useAuth()
  const { cart, loading, error: cartError, reload } = useCart()
  const setStep = useCheckoutStep()

  const [loadedBanks, setLoadedBanks] = useState<LoadedBanks | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)
  const [order, setOrder] = useState<PlacedOrder | null>(null)

  useEffect(() => {
    if (token === null) return

    const controller = new AbortController()

    getPaymentMethods(token, controller.signal)
      .then((banks) => setLoadedBanks({ token, banks }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setLoadedBanks({ token, error: error instanceof Error ? error.message : 'Could not load the banks.' })
      })

    return () => controller.abort()
  }, [token])

  const pay = async () => {
    if (token === null || selected === null) return

    setPaying(true)
    setPayError(null)
    try {
      const placed = await placeOrder(token, selected)
      setOrder(placed)
      setStep(3)
      // The server emptied the cart; refresh the badge in the header. A failure here does not undo the order.
      reload().catch(() => undefined)
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        await logout()
        return
      }
      setPayError(error instanceof ValidationError ? error.firstMessage() : 'The payment did not go through. Please try again.')
    } finally {
      setPaying(false)
    }
  }

  // Once paid, the modal stays up even though the cart is now empty.
  if (order !== null) {
    return (
      <main className="checkout-page">
        <OrderSuccessModal order={order} />
      </main>
    )
  }

  if (!checking && user === null) {
    return <Navigate to="/login" replace state={{ from: '/checkout' }} />
  }

  if (cartError) {
    return (
      <main className="checkout-page">
        <p className="checkout-page__notice checkout-page__notice--error" role="alert">
          Could not load your cart ({cartError}).
        </p>
      </main>
    )
  }

  if (checking || loading || cart === null) {
    return (
      <main className="checkout-page">
        <p className="checkout-page__notice">Loading checkout…</p>
      </main>
    )
  }

  // Nothing to pay for (empty cart or unavailable items): fix it in the cart first.
  if (!cart.summary.can_checkout) {
    return <Navigate to="/cart" replace />
  }

  const current = loadedBanks?.token === token ? loadedBanks : null
  const items = cart.items.filter((item) => item.available)
  const { summary, discount } = cart

  return (
    <main className="checkout-page">
      <div className="checkout-page__layout">
        {/* Left: how to pay. */}
        <section className="checkout-panel" aria-labelledby="payment-title">
          <h1 id="payment-title" className="checkout-panel__title">
            Choose payment method
          </h1>
          <p className="checkout-panel__lead">Pay securely through your bank.</p>

          {current === null && <p className="checkout-page__notice">Loading banks…</p>}
          {current && 'error' in current && (
            <p className="checkout-page__notice checkout-page__notice--error" role="alert">
              Could not load the banks ({current.error}).
            </p>
          )}
          {current && 'banks' in current && (
            <BankList banks={current.banks} selected={selected} disabled={paying} onSelect={setSelected} />
          )}
        </section>

        {/* Right: what is being bought. */}
        <section className="checkout-panel checkout-order" aria-labelledby="order-title">
          <h2 id="order-title" className="checkout-panel__title">
            Order details
          </h2>

          <ul className="checkout-order__items">
            {items.map((item) => (
              <li key={item.id} className="checkout-order__item">
                <div>
                  <span className="checkout-order__name">{item.product.title}</span>
                  <span className="checkout-order__meta">
                    {item.quantity} × {formatMoney(item.unit_price)} · {item.offer.seller_name}
                  </span>
                </div>
                <span className="checkout-order__price">{formatMoney(item.line_total)}</span>
              </li>
            ))}
          </ul>

          <dl className="checkout-order__rows">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatMoney(summary.subtotal)}</dd>
            </div>
            {discount?.applied && (
              <div className="checkout-order__discount">
                <dt>Discount ({discount.code})</dt>
                <dd>−{formatMoney(summary.discount)}</dd>
              </div>
            )}
            <div className="checkout-order__total">
              <dt>Total</dt>
              <dd>{formatMoney(summary.total)}</dd>
            </div>
          </dl>

          <button
            type="button"
            className="checkout-order__continue"
            disabled={selected === null || paying}
            onClick={() => void pay()}
          >
            {paying ? 'Processing payment…' : 'Continue'}
          </button>
          {selected === null && <p className="checkout-order__hint">Choose a bank to continue.</p>}
          {payError && (
            <p className="checkout-order__error" role="alert">
              {payError}
            </p>
          )}

          <Link to="/cart" className="checkout-order__back">
            ← Back to cart
          </Link>
        </section>
      </div>
    </main>
  )
}
