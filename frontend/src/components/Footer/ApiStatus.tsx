import { useEffect, useState } from 'react'
import { getHealth } from '../../services/api'

type ApiStatusState =
  | { state: 'loading' }
  | { state: 'ok'; status: string }
  | { state: 'error'; message: string }

export function ApiStatus() {
  const [apiStatus, setApiStatus] = useState<ApiStatusState>({ state: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    getHealth(controller.signal)
      .then((data) => setApiStatus({ state: 'ok', status: data.status }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Unknown error'
        setApiStatus({ state: 'error', message })
      })

    return () => controller.abort()
  }, [])

  return (
    <span className="api-status" data-state={apiStatus.state}>
      API:{' '}
      {apiStatus.state === 'loading' && 'checking…'}
      {apiStatus.state === 'ok' && apiStatus.status}
      {apiStatus.state === 'error' && `unreachable (${apiStatus.message})`}
    </span>
  )
}
