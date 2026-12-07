import { API_BASE_URL } from './api'
import type { HomepageResponse } from '../types/homepage'

export async function getHomepage(signal?: AbortSignal): Promise<HomepageResponse> {
  const response = await fetch(`${API_BASE_URL}/api/homepage`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Homepage request failed with HTTP ${response.status}`)
  }

  return (await response.json()) as HomepageResponse
}
