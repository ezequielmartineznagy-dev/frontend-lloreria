import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_USER_PROFILE, PROFILE_STORAGE_KEY, useUserProfile } from './useUserProfile'

describe('hooks/useUserProfile', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('inicializa con los valores por defecto', () => {
    const { result } = renderHook(() => useUserProfile())
    expect(result.current.profile).toEqual(DEFAULT_USER_PROFILE)
  })

  it('actualiza nombre, bio y nivel de acidez y los persiste en localStorage', () => {
    const { result } = renderHook(() => useUserProfile())

    act(() => {
      result.current.updateProfile({
        name: '  Eze  ',
        bio: '  Estudio ingeniería y tomo mucho café  ',
        acidityLevel: 'sin_filtro',
      })
    })

    expect(result.current.profile).toEqual({
      name: 'Eze',
      bio: 'Estudio ingeniería y tomo mucho café',
      acidityLevel: 'sin_filtro',
    })
    expect(JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) ?? '{}')).toEqual({
      name: 'Eze',
      bio: 'Estudio ingeniería y tomo mucho café',
      acidityLevel: 'sin_filtro',
    })
  })
})
