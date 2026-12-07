import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Homepage from './pages/Homepage'
import { getHealth } from './services/api'
import './App.css'

type ApiStatus =
  | { state: 'loading' }
  | { state: 'ok'; status: string }
  | { state: 'error'; message: string }

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>({ state: 'loading' })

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
    <BrowserRouter>
      <header className="app-header">
        <span className="app-header__brand">Marketplace</span>
        <span className="api-status" data-state={apiStatus.state}>
          API:{' '}
          {apiStatus.state === 'loading' && 'checking…'}
          {apiStatus.state === 'ok' && apiStatus.status}
          {apiStatus.state === 'error' && `unreachable (${apiStatus.message})`}
        </span>
      </header>
      <Routes>
        <Route path="/" element={<Homepage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
