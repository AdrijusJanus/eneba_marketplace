import type { Money } from './homepage'

/** One row of the order history. */
export interface OrderSummary {
  id: number
  /** Shown to the user as the order ID, e.g. "ORD-261210-CK20AS". */
  number: string
  /** "Game", "Game × 2" or "Game + 2 more". */
  title: string
  status: string
  payment_method: { key: string; name: string }
  total: Money
  items_count: number
  /** When it was paid (ISO 8601). */
  created_at: string
}
