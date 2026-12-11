import { useMemo, useState, type ReactNode } from 'react'
import { AddedToCartDialog } from '../components/Cart/AddedToCartDialog'
import { AddedToCartContext, type AddedToCartContextValue } from './addedToCartContext'

/** One "Added to cart" dialog for the whole site, opened by any "Add to cart" button. */
export function AddedToCartProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const value = useMemo<AddedToCartContextValue>(() => ({ showAdded: () => setOpen(true) }), [])

  return (
    <AddedToCartContext.Provider value={value}>
      {children}
      <AddedToCartDialog open={open} onClose={() => setOpen(false)} />
    </AddedToCartContext.Provider>
  )
}
