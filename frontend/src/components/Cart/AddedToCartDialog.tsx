import { useEffect, useRef, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import './AddedToCartDialog.css'

interface AddedToCartDialogProps {
  open: boolean
  onClose: () => void
}

/** Confirms an item was added: how many items the cart holds, and where to go next. */
export function AddedToCartDialog({ open, onClose }: AddedToCartDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const { cart } = useCart()
  const count = cart?.summary.items_count ?? 0

  useEffect(() => {
    const element = dialog.current
    if (element === null) return

    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  // A click on the dimmed backdrop (the dialog element itself, outside its box) closes it.
  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose()
  }

  const viewCart = () => {
    onClose()
    navigate('/cart')
  }

  return (
    <dialog
      ref={dialog}
      className="added-dialog"
      aria-labelledby="added-dialog-title"
      aria-describedby="added-dialog-text"
      onClose={onClose}
      onClick={closeOnBackdrop}
    >
      <div className="added-dialog__box">
        <h2 id="added-dialog-title" className="added-dialog__title">
          Added to cart
        </h2>
        <p id="added-dialog-text" className="added-dialog__text">
          You have {count} {count === 1 ? 'item' : 'items'} in your cart.
        </p>
        <div className="added-dialog__actions">
          {/* autoFocus: Enter or Space right away keeps shopping. */}
          <button type="button" className="added-dialog__button added-dialog__button--continue" autoFocus onClick={onClose}>
            Continue shopping
          </button>
          <button type="button" className="added-dialog__button added-dialog__button--cart" onClick={viewCart}>
            View cart
          </button>
        </div>
      </div>
    </dialog>
  )
}
