import { API_BASE_URL } from './api'
import type { ProductDetails, ProductDetailsResponse } from '../types/product'

export class ProductNotFoundError extends Error {
  constructor() {
    super('Product not found')
    this.name = 'ProductNotFoundError'
  }
}

export async function getProduct(id: string, signal?: AbortSignal): Promise<ProductDetails> {
  const response = await fetch(`${API_BASE_URL}/api/products/${encodeURIComponent(id)}`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (response.status === 404) {
    throw new ProductNotFoundError()
  }

  if (!response.ok) {
    throw new Error(`Product request failed with HTTP ${response.status}`)
  }

  return ((await response.json()) as ProductDetailsResponse).data
}
