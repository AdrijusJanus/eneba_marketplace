import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ProductCarousel } from '../components/ProductCarousel'
import { useHomepage } from '../hooks/useHomepage'
import { sectionId } from '../services/homepage'
import './Homepage.css'

export default function Homepage() {
  const page = useHomepage()
  const location = useLocation()

  // Scroll to the section named in the URL hash (e.g. /#best-deals) once the
  // sections exist. location.key changes on every click, so clicking the same
  // category link again scrolls back to it.
  useEffect(() => {
    if (page.state !== 'ready' || location.hash === '') return

    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)))
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [page.state, location.hash, location.key])

  return (
    <main className="homepage">
      {/* Reserved space for the top banner. */}
      <div className="homepage__banner" aria-hidden="true" />

      {page.state === 'loading' && <p className="homepage__notice">Loading…</p>}

      {page.state === 'error' && (
        <p className="homepage__notice homepage__notice--error" role="alert">
          Could not load the homepage ({page.message}).
        </p>
      )}

      {page.state === 'ready' && page.blocks.length === 0 && (
        <p className="homepage__notice">Nothing to show yet.</p>
      )}

      {page.state === 'ready' &&
        page.blocks.map((block) => (
          <section
            key={block.key}
            id={sectionId(block.key)}
            className="homepage-block"
            aria-labelledby={`block-${block.key}`}
          >
            <header className="homepage-block__header">
              <h2 id={`block-${block.key}`}>{block.title}</h2>
              {block.subtitle && <p>{block.subtitle}</p>}
            </header>
            <ProductCarousel products={block.items} label={block.title} />
            <div className="homepage-block__footer">
              <Link
                to={`/store?${new URLSearchParams(block.store_query).toString()}`}
                className="homepage-block__show-all"
                aria-label={`Show all: ${block.title}`}
              >
                Show all
              </Link>
            </div>
          </section>
        ))}
    </main>
  )
}
