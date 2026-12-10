import { apiRequest } from './http'
import type { Bank, PlacedOrder } from '../types/checkout'

export async function getPaymentMethods(token: string, signal?: AbortSignal): Promise<Bank[]> {
  return (await apiRequest<{ data: Bank[] }>('/api/checkout/payment-methods', { token, signal })).data
}

/** Pay for the whole cart with the chosen bank. The server empties the cart and emails the keys. */
export async function placeOrder(token: string, paymentMethod: string): Promise<PlacedOrder> {
  const response = await apiRequest<{ data: PlacedOrder }>('/api/checkout', {
    method: 'POST',
    token,
    body: { payment_method: paymentMethod },
  })

  return response.data
}
