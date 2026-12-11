import { useContext } from 'react'
import { AddedToCartContext, type AddedToCartContextValue } from '../context/addedToCartContext'

export function useAddedToCart(): AddedToCartContextValue {
  const context = useContext(AddedToCartContext)

  if (context === null) {
    throw new Error('useAddedToCart must be used inside <AddedToCartProvider>')
  }

  return context
}
