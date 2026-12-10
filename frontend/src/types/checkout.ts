import type { Money } from './homepage'

/** A bank the buyer can pay with. */
export interface Bank {
  key: string
  name: string
}

/** The order the server created after a successful payment. */
export interface PlacedOrder {
  number: string
  /** Where the product keys were sent. */
  email: string
  total: Money
  items: { title: string; quantity: number }[]
}
