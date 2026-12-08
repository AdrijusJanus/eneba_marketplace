import type { Money } from '../types/homepage'

export function formatMoney({ amount, currency }: Money): string {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount)
}
