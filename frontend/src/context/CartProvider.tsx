import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import * as cartApi from '../services/cart'
import { UnauthorizedError } from '../services/http'
import type { Cart } from '../types/cart'
import { CartContext, type CartContextValue } from './cartContext'

/** Whose cart a response belongs to: a login token, or the guest. */
const GUEST = 'guest'

/** The last cart response, tagged with whose cart it is. */
type Loaded = { owner: string; cart: Cart } | { owner: string; error: string }

/**
 * The cart works with or without a login: guests get a cart tied to this
 * browser, and logging in moves it into the account (done by the server).
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const { token, checking, logout } = useAuth()
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const owner = token ?? GUEST

  useEffect(() => {
    // Wait until we know whether the saved login is still valid.
    if (checking) return

    const controller = new AbortController()

    cartApi
      .getCart(token, controller.signal)
      .then((cart) => setLoaded({ owner, cart }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setLoaded({ owner, error: error instanceof Error ? error.message : 'Could not load the cart.' })
      })

    return () => controller.abort()
  }, [token, owner, checking])

  /** Run a cart change and keep the cart the server returns. */
  const change = useCallback(
    async (action: (token: string | null) => Promise<Cart>) => {
      try {
        setLoaded({ owner, cart: await action(token) })
      } catch (error) {
        if (error instanceof UnauthorizedError) await logout()
        throw error
      }
    },
    [token, owner, logout],
  )

  const value = useMemo<CartContextValue>(() => {
    const current = loaded?.owner === owner ? loaded : null

    return {
      cart: current && 'cart' in current ? current.cart : null,
      loading: current === null,
      error: current && 'error' in current ? current.error : null,
      addItem: (offerId, quantity = 1) => change((t) => cartApi.addCartItem(t, offerId, quantity)),
      updateItem: (itemId, quantity) => change((t) => cartApi.updateCartItem(t, itemId, quantity)),
      removeItem: (itemId) => change((t) => cartApi.removeCartItem(t, itemId)),
      applyDiscount: (code) => change((t) => cartApi.applyDiscountCode(t, code)),
      removeDiscount: () => change((t) => cartApi.removeDiscountCode(t)),
      reload: () => change((t) => cartApi.getCart(t)),
    }
  }, [owner, loaded, change])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
