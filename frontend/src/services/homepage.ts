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

let cachedHomepage: Promise<HomepageResponse> | null = null

/**
 * Loads the homepage once and shares the result, so the header's category
 * links and the homepage sections come from the same single request.
 * A failed request is not cached, so the next caller retries.
 */
export function loadHomepage(): Promise<HomepageResponse> {
  if (cachedHomepage === null) {
    cachedHomepage = getHomepage().catch((error: unknown) => {
      cachedHomepage = null
      throw error
    })
  }

  return cachedHomepage
}

/** The id of a homepage section, used as its URL hash (e.g. /#best-deals). */
export function sectionId(blockKey: string): string {
  return blockKey
}
