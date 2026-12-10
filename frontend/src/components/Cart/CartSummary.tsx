import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import { ValidationError } from '../../services/http'
import type { Cart } from '../../types/cart'
import { formatMoney } from '../../utils/money'

interface CartSummaryProps {
  cart: Cart
}

export function CartSummary({ cart }: CartSummaryProps) {
  const { applyDiscount, removeDiscount } = useCart()
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const { user } = useAuth()
  const { summary, discount } = cart

  const apply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (code.trim() === '') {
      setCodeError('Enter a discount code.')
      return
    }

    setBusy(true)
    setCodeError(null)
    try {
      await applyDiscount(code)
      setCode('')
    } catch (error) {
      setCodeError(error instanceof ValidationError ? error.firstMessage() : 'Could not apply the code.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await removeDiscount()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="cart-panel cart-summary" aria-labelledby="summary-title">
      <h2 id="summary-title" className="cart-panel__title">
        Summary
      </h2>

      <dl className="cart-summary__rows">
        <div>
          <dt>
            Items ({summary.items_count})
          </dt>
          <dd>{formatMoney(summary.subtotal)}</dd>
        </div>
        {discount?.applied && (
          <div className="cart-summary__discount">
            <dt>Discount ({discount.code})</dt>
            <dd>−{formatMoney(summary.discount)}</dd>
          </div>
        )}
        <div className="cart-summary__total">
          <dt>Total</dt>
          <dd>{formatMoney(summary.total)}</dd>
        </div>
      </dl>

      {discount ? (
        <div className="discount-applied">
          <div>
            <span className="discount-applied__code">{discount.code}</span>
            <span className="discount-applied__description">{discount.description}</span>
            {discount.message && <p className="discount-applied__message">{discount.message}</p>}
          </div>
          <button type="button" className="discount-applied__remove" disabled={busy} onClick={() => void remove()}>
            Remove
          </button>
        </div>
      ) : (
        <form className="discount-form" onSubmit={apply} noValidate>
          <label htmlFor="discount-code" className="discount-form__label">
            Discount code
          </label>
          <div className="discount-form__row">
            <input
              id="discount-code"
              className="discount-form__input"
              placeholder="e.g. WELCOME10"
              autoComplete="off"
              value={code}
              aria-invalid={codeError ? true : undefined}
              aria-describedby={codeError ? 'discount-code-error' : undefined}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
            />
            <button type="submit" className="discount-form__apply" disabled={busy}>
              Apply
            </button>
          </div>
          {codeError && (
            <p id="discount-code-error" className="discount-form__error">
              {codeError}
            </p>
          )}
        </form>
      )}

      <button
        type="button"
        className="cart-summary__checkout"
        disabled={!summary.can_checkout}
        // Guests log in or register first, then land on checkout with this cart.
        onClick={() => navigate(user ? '/checkout' : '/login', user ? undefined : { state: { from: '/checkout' } })}
      >
        Proceed to checkout
      </button>
      {!summary.can_checkout && cart.items.length > 0 && (
        <p className="cart-summary__hint">Remove unavailable items to continue.</p>
      )}
      {user === null && summary.can_checkout && (
        <p className="cart-summary__hint">You will log in or create an account in the next step. Your cart comes with you.</p>
      )}
    </section>
  )
}
