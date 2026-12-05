'use client'

import { useSyncExternalStore } from 'react'

/**
 * Of ergens op de huidige pagina een StickyProbeerBalk zichtbaar is.
 * `StickyProbeerBalkRuimte` (ná de voettekst in de layout) luistert hierop om
 * net zoveel ruimte te reserveren als de balk zelf, zodat die de voettekst
 * nooit afdekt (AFG-1083) — de balk zit middenin de pagina-inhoud, vóór de
 * voettekst, dus een spacer op die plek schuift zelf mee uit beeld.
 */
let zichtbaar = false
const listeners = new Set<() => void>()

export function zetStickyProbeerBalkZichtbaar(nieuw: boolean) {
  if (zichtbaar === nieuw) return
  zichtbaar = nieuw
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return zichtbaar
}

function getServerSnapshot() {
  return false
}

export function useStickyProbeerBalkZichtbaar() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
