// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useTimeSpent } from './use-time-spent'

// =====================================================================
// Simuleert het tabblad op de achtergrond: jsdom's visibilityState is
// standaard altijd 'visible', dus die zetten we hier zelf om.
// =====================================================================

function stelZichtbaarheidIn(status: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => status,
  })
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  stelZichtbaarheidIn('visible')
  vi.useRealTimers()
})

describe('useTimeSpent', () => {
  it('telt de tijd die verstrijkt zolang het tabblad in beeld is', () => {
    const { result } = renderHook(() => useTimeSpent())

    act(() => {
      vi.advanceTimersByTime(5000)
    })

    expect(result.current.secondsSpent()).toBeCloseTo(5, 1)
  })

  it('pauzeert de klok zodra het tabblad naar de achtergrond gaat', () => {
    const { result } = renderHook(() => useTimeSpent())

    act(() => {
      vi.advanceTimersByTime(3000)
    })
    act(() => {
      stelZichtbaarheidIn('hidden')
      vi.advanceTimersByTime(600_000) // tien minuten in een andere app
    })

    expect(result.current.secondsSpent()).toBeCloseTo(3, 1)
  })

  it('hervat de klok zodra het tabblad weer in beeld komt', () => {
    const { result } = renderHook(() => useTimeSpent())

    act(() => {
      vi.advanceTimersByTime(3000)
      stelZichtbaarheidIn('hidden')
      vi.advanceTimersByTime(600_000)
      stelZichtbaarheidIn('visible')
      vi.advanceTimersByTime(2000)
    })

    expect(result.current.secondsSpent()).toBeCloseTo(5, 1)
  })

  it('restart() zet de teller terug naar nul en de klok blijft lopen', () => {
    const { result } = renderHook(() => useTimeSpent())

    act(() => {
      vi.advanceTimersByTime(10_000)
      result.current.restart()
    })
    expect(result.current.secondsSpent()).toBeCloseTo(0, 1)

    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(result.current.secondsSpent()).toBeCloseTo(4, 1)
  })

  it('verwijdert de visibilitychange-listener bij het weghalen van de kaart', () => {
    const verwijderen = vi.spyOn(document, 'removeEventListener')
    const { unmount } = renderHook(() => useTimeSpent())

    unmount()

    expect(verwijderen).toHaveBeenCalledWith(
      'visibilitychange',
      expect.any(Function),
    )
  })
})
