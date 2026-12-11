import { createContext } from 'react'

export interface AddedToCartContextValue {
  /** Show the "Added to cart" dialog; call after an item was added. */
  showAdded: () => void
}

export const AddedToCartContext = createContext<AddedToCartContextValue | null>(null)
