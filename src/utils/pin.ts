export const PIN_HASH_STORAGE_KEY = 'lloreria_pin_hash'

export async function hashPin(pin: string): Promise<string> {
  const encoded = new TextEncoder().encode(pin)
  const digest = await crypto.subtle.digest('SHA-256', encoded)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function hasPinConfigured(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return Boolean(localStorage.getItem(PIN_HASH_STORAGE_KEY))
  } catch {
    return false
  }
}

export async function savePinHash(pin: string): Promise<void> {
  const hash = await hashPin(pin)
  localStorage.setItem(PIN_HASH_STORAGE_KEY, hash)
}

export async function verifyPin(pin: string): Promise<boolean> {
  const storedHash = localStorage.getItem(PIN_HASH_STORAGE_KEY)
  if (!storedHash) return true
  const candidateHash = await hashPin(pin)
  return candidateHash === storedHash
}

export function clearPinHash(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(PIN_HASH_STORAGE_KEY)
  } catch {
    // Ignorar errores de almacenamiento
  }
}
