import { API_BASE_URL } from './api'
import type { FooterResponse } from '../types/footer'

export async function getFooter(signal?: AbortSignal): Promise<FooterResponse> {
  const response = await fetch(`${API_BASE_URL}/api/footer`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Footer request failed with HTTP ${response.status}`)
  }

  return (await response.json()) as FooterResponse
}
