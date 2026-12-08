import type { Money, Product } from './homepage'

export interface Seller {
  name: string
  rating: number | null
  reviews_count: number
}

export interface Offer {
  id: number
  seller: Seller
  price: Money
  stock: number
}

export interface ProductGenre {
  slug: string
  name: string
}

export interface ProductDetails extends Product {
  description: string | null
  developer: string | null
  publisher: string | null
  genres: ProductGenre[]
  /** Available offers, cheapest first. */
  offers: Offer[]
}

export interface ProductDetailsResponse {
  data: ProductDetails
}
