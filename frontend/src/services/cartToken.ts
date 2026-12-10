const STORAGE_KEY = 'cart_token'

/** A random version-4 UUID; also works where crypto.randomUUID is missing (plain http). */
function randomUuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()

  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * This browser's cart token. It lets a visitor fill a cart before logging in;
 * the server moves that cart into their account when they log in.
 */
export function getCartToken(): string {
  let token = localStorage.getItem(STORAGE_KEY)

  if (token === null) {
    token = randomUuid()
    localStorage.setItem(STORAGE_KEY, token)
  }

  return token
}
