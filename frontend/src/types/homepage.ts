export interface Money {
  amount: number
  currency: string
}

export interface Product {
  id: number
  title: string
  slug: string
  platform: string
  region: string
  image_url: string | null
  price: Money
  original_price: Money | null
  discount_percent: number | null
  rating: number | null
  sales_count: number
  release_date: string | null
  /** The cheapest offer in stock, which the card's "Add to cart" buys; null when sold out. */
  offer_id: number | null
}

export interface HomepageBlock {
  key: string
  title: string
  subtitle: string | null
  /** Store URL parameters that list every product of this section ("Show all"). */
  store_query: Record<string, string>
  items: Product[]
}

export interface HomepageResponse {
  blocks: HomepageBlock[]
}
