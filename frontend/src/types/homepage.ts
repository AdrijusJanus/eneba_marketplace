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
}

export interface HomepageBlock {
  key: string
  title: string
  subtitle: string | null
  items: Product[]
}

export interface HomepageResponse {
  blocks: HomepageBlock[]
}
