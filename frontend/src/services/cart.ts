import { getCartToken } from './cartToken'
import { apiRequest } from './http'
import type { Cart } from '../types/cart'

type CartResponse = { data: Cart }

/**
 * Every cart call sends this browser's cart token, and the login token when
 * there is one (null for guests). Logged in, the server merges the guest cart
 * into the account's cart.
 */
function cartRequest(path: string, token: string | null, options: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; signal?: AbortSignal } = {}): Promise<Cart> {
  return apiRequest<CartResponse>(path, { ...options, token, cartToken: getCartToken() }).then((response) => response.data)
}

export function getCart(token: string | null, signal?: AbortSignal): Promise<Cart> {
  return cartRequest('/api/cart', token, { signal })
}

export function addCartItem(token: string | null, offerId: number, quantity = 1): Promise<Cart> {
  return cartRequest('/api/cart/items', token, { method: 'POST', body: { offer_id: offerId, quantity } })
}

export function updateCartItem(token: string | null, itemId: number, quantity: number): Promise<Cart> {
  return cartRequest(`/api/cart/items/${itemId}`, token, { method: 'PATCH', body: { quantity } })
}

export function removeCartItem(token: string | null, itemId: number): Promise<Cart> {
  return cartRequest(`/api/cart/items/${itemId}`, token, { method: 'DELETE' })
}

export function applyDiscountCode(token: string | null, code: string): Promise<Cart> {
  return cartRequest('/api/cart/discount', token, { method: 'POST', body: { code } })
}

export function removeDiscountCode(token: string | null): Promise<Cart> {
  return cartRequest('/api/cart/discount', token, { method: 'DELETE' })
}
