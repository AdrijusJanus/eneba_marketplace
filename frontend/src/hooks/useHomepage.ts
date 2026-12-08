import { useEffect, useState } from 'react'
import { loadHomepage } from '../services/homepage'
import type { HomepageBlock } from '../types/homepage'

export type HomepageState =
  | { state: 'loading' }
  | { state: 'ready'; blocks: HomepageBlock[] }
  | { state: 'error'; message: string }

export function useHomepage(): HomepageState {
  const [page, setPage] = useState<HomepageState>({ state: 'loading' })

  useEffect(() => {
    let active = true

    loadHomepage()
      .then((data) => {
        if (active) setPage({ state: 'ready', blocks: data.blocks })
      })
      .catch((error: unknown) => {
        if (!active) return
        const message = error instanceof Error ? error.message : 'Unknown error'
        setPage({ state: 'error', message })
      })

    return () => {
      active = false
    }
  }, [])

  return page
}
