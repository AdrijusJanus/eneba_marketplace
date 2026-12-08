import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { OfferComparison } from '../components/Product/OfferComparison'
import { PurchasePanel } from '../components/Product/PurchasePanel'
import { getProduct, ProductNotFoundError } from '../services/product'
import type { ProductDetails } from '../types/product'
import './ProductPage.css'

/** The last response, tagged with the product id it was loaded for. */
type Result =
  | { id: string; product: ProductDetails }
  | { id: string; notFound: true }
  | { id: string; error: string }

function formatDate(date: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(new Date(date))
}

/**
 * One page for every product: /product/:id loads whichever product the URL
 * names, and reloads when the id changes.
 */
export default function ProductPage() {
  const { id = '' } = useParams()
  const [result, setResult] = useState<Result | null>(null)
  // The offer the buyer picked, remembered per product.
  const [selection, setSelection] = useState<{ productId: string; offerId: number } | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    getProduct(id, controller.signal)
      .then((product) => setResult({ id, product }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ProductNotFoundError) {
          setResult({ id, notFound: true })
        } else {
          setResult({ id, error: error instanceof Error ? error.message : 'Unknown error' })
        }
      })

    return () => controller.abort()
  }, [id])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])

  if (result === null || result.id !== id) {
    return (
      <main className="product-page">
        <p className="product-page__notice">Loading…</p>
      </main>
    )
  }

  if ('notFound' in result) {
    return (
      <main className="product-page">
        <div className="product-page__notice">
          <h1>Product not found</h1>
          <p>
            It may have been removed. <Link to="/store">Browse the store</Link>
          </p>
        </div>
      </main>
    )
  }

  if ('error' in result) {
    return (
      <main className="product-page">
        <p className="product-page__notice product-page__notice--error" role="alert">
          Could not load the product ({result.error}).
        </p>
      </main>
    )
  }

  const { product } = result
  const bestOffer = product.offers[0] ?? null
  const selectedOffer =
    (selection?.productId === id && product.offers.find((offer) => offer.id === selection.offerId)) || bestOffer

  const details: [string, string][] = [
    ['Platform', product.platform],
    ['Region', product.region],
    ...(product.release_date ? [['Release date', formatDate(product.release_date)] as [string, string]] : []),
    ...(product.developer ? [['Developer', product.developer] as [string, string]] : []),
    ...(product.publisher ? [['Publisher', product.publisher] as [string, string]] : []),
  ]

  return (
    <main className="product-page">
      <nav className="product-page__breadcrumbs" aria-label="Breadcrumbs">
        <Link to="/">Home</Link>
        <span aria-hidden="true">›</span>
        <Link to="/store">Store</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">{product.title}</span>
      </nav>

      <div className="product-page__layout">
        {/* Left: everything about the product. */}
        <div className="product-page__main">
          <div className="product-page__hero">
            <div className="product-page__media">
              {product.image_url ? (
                <img src={product.image_url} alt={product.title} />
              ) : (
                <span className="product-page__placeholder" aria-hidden="true">
                  {product.title.charAt(0)}
                </span>
              )}
            </div>

            <div className="product-page__intro">
              <h1 className="product-page__title">{product.title}</h1>
              <p className="product-page__meta">
                {product.platform} · {product.region}
                {product.rating !== null && <> · ★ {product.rating.toFixed(1)}</>}
              </p>
              {product.genres.length > 0 && (
                <ul className="product-page__genres" aria-label="Genres">
                  {product.genres.map((genre) => (
                    <li key={genre.slug}>
                      <Link to={`/store?genre=${encodeURIComponent(genre.slug)}`} className="product-page__genre">
                        {genre.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {product.offers.length > 0 && selectedOffer && (
            <OfferComparison
              offers={product.offers}
              selectedId={selectedOffer.id}
              onSelect={(offer) => setSelection({ productId: id, offerId: offer.id })}
            />
          )}

          {product.description && (
            <section className="product-panel" aria-labelledby="description-title">
              <h2 id="description-title" className="product-panel__title">
                About this game
              </h2>
              <div className="product-page__description">
                {product.description.split(/\n{2,}/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </section>
          )}

          <section className="product-panel" aria-labelledby="details-title">
            <h2 id="details-title" className="product-panel__title">
              Details
            </h2>
            <dl className="product-page__details">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* Right: price and buying. */}
        <aside className="product-page__aside" aria-label="Buy">
          <PurchasePanel
            key={product.id}
            offer={selectedOffer}
            isBestOffer={selectedOffer !== null && selectedOffer.id === bestOffer?.id}
            originalPrice={product.original_price}
          />
        </aside>
      </div>
    </main>
  )
}
