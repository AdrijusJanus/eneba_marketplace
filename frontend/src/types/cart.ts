import type { Money } from './homepage'

export interface CartItem {
  id: number
  quantity: number
  max_quantity: number
  /** False when the seller ran out or removed the offer; not counted in totals. */
  available: boolean
  product: {
    id: number
    title: string
    platform: string
    region: string
    image_url: string | null
  }
  offer: {
    id: number
    seller_name: string
    stock: number
  }
  unit_price: Money
  line_total: Money
}

export interface CartDiscount {
  code: string
  description: string
  applied: boolean
  message: string | null
}

export interface Cart {
  items: CartItem[]
  discount: CartDiscount | null
  summary: {
    items_count: number
    subtotal: Money
    discount: Money
    total: Money
    can_checkout: boolean
  }
}
