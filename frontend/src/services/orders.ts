import { apiRequest } from './http'
import type { OrderSummary } from '../types/order'

/** The signed-in user's orders, newest first. */
export async function getOrders(token: string, signal?: AbortSignal): Promise<OrderSummary[]> {
  return (await apiRequest<{ data: OrderSummary[] }>('/api/orders', { token, signal })).data
}
