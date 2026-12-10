import { createContext } from 'react'
import type { Cart } from '../types/cart'

export interface CartContextValue {
  /** The visitor's cart (a guest cart until they log in); null while loading. */
  cart: Cart | null
  loading: boolean
  /** Set when the cart could not be loaded. */
  error: string | null
  addItem: (offerId: number, quantity?: number) => Promise<void>
  updateItem: (itemId: number, quantity: number) => Promise<void>
  removeItem: (itemId: number) => Promise<void>
  applyDiscount: (code: string) => Promise<void>
  removeDiscount: () => Promise<void>
  /** Fetch the cart again, e.g. after an order emptied it. */
  reload: () => Promise<void>
}

export const CartContext = createContext<CartContextValue | null>(null)
