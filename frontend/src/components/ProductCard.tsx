import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAddedToCart } from '../hooks/useAddedToCart'
import { useCart } from '../hooks/useCart'
import { ValidationError } from '../services/http'
import type { Product } from '../types/homepage'
import { formatMoney } from '../utils/money'
import './ProductCard.css'

interface ProductCardProps {
  product: Product
}

type AddState = { kind: 'idle' } | { kind: 'adding' } | { kind: 'added' } | { kind: 'error'; message: string }

const BUTTON_LABEL: Record<AddState['kind'], string> = {
  idle: 'Add to cart',
  adding: 'Adding…',
  added: 'Added to cart ✓',
  error: 'Could not add',
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart()
  const { showAdded } = useAddedToCart()
  const [state, setState] = useState<AddState>({ kind: 'idle' })
  const resetTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(resetTimer.current), [])

  const addToCart = async () => {
    if (product.offer_id === null) return

    window.clearTimeout(resetTimer.current)
    setState({ kind: 'adding' })
    try {
      await addItem(product.offer_id)
      setState({ kind: 'idle' })
      showAdded()
      return
    } catch (error) {
      setState({
        kind: 'error',
        message: error instanceof ValidationError ? error.firstMessage() : 'Could not add to cart. Please try again.',
      })
    }
    // Go back to "Add to cart" after a moment so the card can be used again.
    resetTimer.current = window.setTimeout(() => setState({ kind: 'idle' }), 2500)
  }

  const soldOut = product.offer_id === null

  return (
    <article className="product-card" data-state={state.kind}>
      <div className="product-card__media">
        {product.image_url ? (
          <img src={product.image_url} alt="" loading="lazy" />
        ) : (
          <span className="product-card__placeholder" aria-hidden="true">
            {product.title.charAt(0)}
          </span>
        )}
        {product.discount_percent !== null && (
          <span className="product-card__badge">-{product.discount_percent}%</span>
        )}
      </div>

      <div className="product-card__body">
        <h3 className="product-card__title">
          {/* The link covers the whole card (see ::after), so the card stays clickable. */}
          <Link to={`/product/${product.id}`} className="product-card__link">
            {product.title}
          </Link>
        </h3>
        <p className="product-card__meta">
          {product.platform} · {product.region}
        </p>

        <div className="product-card__footer">
          <div className="product-card__price">
            {product.original_price && (
              <s className="product-card__original">{formatMoney(product.original_price)}</s>
            )}
            <strong>{formatMoney(product.price)}</strong>
          </div>
          {product.rating !== null && (
            <span className="product-card__rating" title="Rating">
               {product.rating.toFixed(1)}
            </span>
          )}
        </div>

        {/* Slides out under the price when the card is hovered or focused. */}
        <div className="product-card__action">
          <button
            type="button"
            className="product-card__add"
            disabled={soldOut || state.kind === 'adding'}
            title={state.kind === 'error' ? state.message : undefined}
            aria-label={soldOut ? undefined : `Add ${product.title} to cart`}
            onClick={() => void addToCart()}
          >
            {soldOut ? 'Out of stock' : BUTTON_LABEL[state.kind]}
          </button>
          <span className="visually-hidden" role="status">
            {state.kind === 'added' ? `${product.title} added to cart.` : state.kind === 'error' ? state.message : ''}
          </span>
        </div>
      </div>
    </article>
  )
}
