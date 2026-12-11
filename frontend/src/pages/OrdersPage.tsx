import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getOrders } from '../services/orders'
import type { OrderSummary } from '../types/order'
import { formatMoney } from '../utils/money'
import './OrdersPage.css'

/** The orders, tagged with the login they were loaded for. */
type Loaded = { token: string; orders: OrderSummary[] } | { token: string; error: string }

const STATUS_LABEL: Record<string, string> = { paid: 'Paid' }

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

export default function OrdersPage() {
  const { token, user, checking } = useAuth()
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  // Remember that someone was logged in here, so logging out goes home instead of to the login page.
  const [wasSignedIn, setWasSignedIn] = useState(false)
  if (user !== null && !wasSignedIn) setWasSignedIn(true)

  useEffect(() => {
    if (token === null) return

    const controller = new AbortController()

    getOrders(token, controller.signal)
      .then((orders) => setLoaded({ token, orders }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setLoaded({ token, error: error instanceof Error ? error.message : 'Could not load your orders.' })
      })

    return () => controller.abort()
  }, [token])

  if (!checking && user === null) {
    return wasSignedIn ? <Navigate to="/" replace /> : <Navigate to="/login" replace state={{ from: '/orders' }} />
  }

  const current = loaded?.token === token ? loaded : null

  return (
    <main className="orders-page">
      <section className="orders-panel" aria-labelledby="orders-title">
        <h1 id="orders-title" className="orders-panel__title">
          Order history
        </h1>

        {current === null && <p className="orders-page__notice">Loading your orders…</p>}

        {current && 'error' in current && (
          <p className="orders-page__notice orders-page__notice--error" role="alert">
            Could not load your orders ({current.error}).
          </p>
        )}

        {current && 'orders' in current && current.orders.length === 0 && (
          <div className="orders-page__empty">
            <p>You have not bought anything yet.</p>
            <Link to="/store" className="orders-page__button">
              Browse the store
            </Link>
          </div>
        )}

        {current && 'orders' in current && current.orders.length > 0 && (
          <table className="orders-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Order ID</th>
                <th scope="col">Order</th>
                <th scope="col">Payment method</th>
                <th scope="col">Status</th>
                <th scope="col" className="orders-table__amount">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {current.orders.map((order) => (
                <tr key={order.id}>
                  <td data-label="Date">
                    <time dateTime={order.created_at}>{formatDate(order.created_at)}</time>
                  </td>
                  <td data-label="Order ID" className="orders-table__number">
                    {order.number}
                  </td>
                  <td data-label="Order" className="orders-table__title">
                    {order.title}
                  </td>
                  <td data-label="Payment method">{order.payment_method.name}</td>
                  <td data-label="Status">
                    <span className="orders-table__status" data-status={order.status}>
                      {STATUS_LABEL[order.status] ?? order.status}
                    </span>
                  </td>
                  <td data-label="Total" className="orders-table__amount">
                    {formatMoney(order.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}
