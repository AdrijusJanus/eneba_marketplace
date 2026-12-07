import { useEffect, useState } from 'react'
import { ProductCard } from '../components/ProductCard'
import { getHomepage } from '../services/homepage'
import type { HomepageBlock } from '../types/homepage'
import './Homepage.css'

type HomepageState =
  | { state: 'loading' }
  | { state: 'ready'; blocks: HomepageBlock[] }
  | { state: 'error'; message: string }

export default function Homepage() {
  const [page, setPage] = useState<HomepageState>({ state: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    getHomepage(controller.signal)
      .then((data) => setPage({ state: 'ready', blocks: data.blocks }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Unknown error'
        setPage({ state: 'error', message })
      })

    return () => controller.abort()
  }, [])

  if (page.state === 'loading') {
    return <p className="homepage__notice">Loading…</p>
  }

  if (page.state === 'error') {
    return (
      <p className="homepage__notice homepage__notice--error" role="alert">
        Could not load the homepage ({page.message}).
      </p>
    )
  }

  if (page.blocks.length === 0) {
    return <p className="homepage__notice">Nothing to show yet.</p>
  }

  return (
    <main className="homepage">
      {page.blocks.map((block) => (
        <section key={block.key} className="homepage-block" aria-labelledby={`block-${block.key}`}>
          <header className="homepage-block__header">
            <h2 id={`block-${block.key}`}>{block.title}</h2>
            {block.subtitle && <p>{block.subtitle}</p>}
          </header>
          <div className="homepage-block__grid">
            {block.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}
