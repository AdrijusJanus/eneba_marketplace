import { useCallback, useEffect, useRef, useState } from 'react'
import type { Product } from '../types/homepage'
import { ProductCard } from './ProductCard'
import './ProductCarousel.css'

interface ProductCarouselProps {
  products: Product[]
  label: string
}

type Direction = -1 | 1

export function ProductCarousel({ products, label }: ProductCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)

  const updateArrows = useCallback(() => {
    const track = trackRef.current
    if (!track) return

    const maxScroll = track.scrollWidth - track.clientWidth
    setCanScrollPrev(track.scrollLeft > 1)
    setCanScrollNext(track.scrollLeft < maxScroll - 1)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    updateArrows()
    track.addEventListener('scroll', updateArrows, { passive: true })
    const resizeObserver = new ResizeObserver(updateArrows)
    resizeObserver.observe(track)

    return () => {
      track.removeEventListener('scroll', updateArrows)
      resizeObserver.disconnect()
    }
  }, [updateArrows, products])

  const slide = (direction: Direction) => {
    const track = trackRef.current
    const card = track?.firstElementChild
    if (!track || !(card instanceof HTMLElement)) return

    const gap = parseFloat(getComputedStyle(track).columnGap) || 0
    const step = card.offsetWidth + gap
    // Move by the number of fully visible cards, so each click shows a new set.
    const visibleCards = Math.max(1, Math.floor(track.clientWidth / step))

    track.scrollBy({ left: direction * visibleCards * step, behavior: 'smooth' })
  }

  return (
    <div className="carousel">
      <div ref={trackRef} className="carousel__track" role="list" aria-label={label}>
        {products.map((product) => (
          <div key={product.id} className="carousel__item" role="listitem">
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      {canScrollPrev && (
        <button
          type="button"
          className="carousel__arrow carousel__arrow--prev"
          aria-label={`Previous ${label}`}
          onClick={() => slide(-1)}
        >
          ‹
        </button>
      )}
      {canScrollNext && (
        <button
          type="button"
          className="carousel__arrow carousel__arrow--next"
          aria-label={`Next ${label}`}
          onClick={() => slide(1)}
        >
          ›
        </button>
      )}
    </div>
  )
}
