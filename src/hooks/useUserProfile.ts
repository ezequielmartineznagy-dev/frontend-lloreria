import { useCallback, useState } from 'react'

export type AcidityLevel = 'suave' | 'acida' | 'sin_filtro'

export interface UserProfile {
  name: string
  bio: string
  acidityLevel: AcidityLevel
}

export const PROFILE_STORAGE_KEY = 'lloreria_profile'

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Llorón',
  bio: '',
  acidityLevel: 'acida',
}

function isValidAcidity(value: unknown): value is AcidityLevel {
  return value === 'suave' || value === 'acida' || value === 'sin_filtro'
}

function getStoredProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_USER_PROFILE
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return DEFAULT_USER_PROFILE
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_USER_PROFILE
    const obj = parsed as Partial<UserProfile>
    return {
      name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : DEFAULT_USER_PROFILE.name,
      bio: typeof obj.bio === 'string' ? obj.bio : DEFAULT_USER_PROFILE.bio,
      acidityLevel: isValidAcidity(obj.acidityLevel) ? obj.acidityLevel : DEFAULT_USER_PROFILE.acidityLevel,
    }
  } catch {
    return DEFAULT_USER_PROFILE
  }
}

function persistProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfile>(getStoredProfile)

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => {
      const next: UserProfile = {
        name: patch.name !== undefined ? patch.name.trim() || DEFAULT_USER_PROFILE.name : prev.name,
        bio: patch.bio !== undefined ? patch.bio.trim() : prev.bio,
        acidityLevel:
          patch.acidityLevel && isValidAcidity(patch.acidityLevel)
            ? patch.acidityLevel
            : prev.acidityLevel,
      }
      persistProfile(next)
      return next
    })
  }, [])

  return {
    profile,
    updateProfile,
  }
}

export default useUserProfile
