import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { PlacedOrder } from '../../types/checkout'
import { formatMoney } from '../../utils/money'

interface OrderSuccessModalProps {
  order: PlacedOrder
}

/** Shown after payment: the purchase went through and the keys were emailed. */
export function OrderSuccessModal({ order }: OrderSuccessModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const element = dialog.current
    if (element !== null && !element.open) element.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="order-modal"
      aria-labelledby="order-modal-title"
      aria-describedby="order-modal-text"
      // Escape closes the dialog; there is nothing left on this page, so go home.
      onClose={() => navigate('/')}
    >
      <div className="order-modal__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="3">
          <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h2 id="order-modal-title" className="order-modal__title">
        Purchase successful!
      </h2>
      <p id="order-modal-text" className="order-modal__text">
        Your digital {order.items.length === 1 && order.items[0].quantity === 1 ? 'product has' : 'products have'} been
        sent to <strong>{order.email}</strong>.
      </p>

      <dl className="order-modal__details">
        <div>
          <dt>Order</dt>
          <dd>{order.number}</dd>
        </div>
        <div>
          <dt>Paid</dt>
          <dd>{formatMoney(order.total)}</dd>
        </div>
      </dl>
      <ul className="order-modal__items">
        {/* The same game can appear twice (bought from two sellers), so the title alone is not a unique key. */}
        {order.items.map((item, index) => (
          <li key={`${index}-${item.title}`}>
            {item.title}
            {item.quantity > 1 && <span> × {item.quantity}</span>}
          </li>
        ))}
      </ul>

      <div className="order-modal__actions">
        <Link to="/store" className="order-modal__button order-modal__button--primary">
          Continue shopping
        </Link>
        <Link to="/" className="order-modal__button">
          Back to homepage
        </Link>
      </div>
    </dialog>
  )
}
