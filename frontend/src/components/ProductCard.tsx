import type { Money, Product } from '../types/homepage'
import './ProductCard.css'

function formatMoney({ amount, currency }: Money): string {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount)
}

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="product-card">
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
        <h3 className="product-card__title">{product.title}</h3>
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
      </div>
    </article>
  )
}
