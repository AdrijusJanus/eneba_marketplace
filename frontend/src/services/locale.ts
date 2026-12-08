import { API_BASE_URL } from './api'
import type { LocaleResponse } from '../types/locale'

export async function getLocale(signal?: AbortSignal): Promise<LocaleResponse> {
  const response = await fetch(`${API_BASE_URL}/api/locale`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Locale request failed with HTTP ${response.status}`)
  }

  return (await response.json()) as LocaleResponse
}
