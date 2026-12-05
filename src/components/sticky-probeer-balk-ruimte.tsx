'use client'

import { KNOP_CLASSNAME } from '@/components/sticky-probeer-balk'
import { useStickyProbeerBalkZichtbaar } from '@/lib/sticky-probeer-balk-signaal'

/**
 * Reserveert, ná de voettekst, evenveel ruimte als de StickyProbeerBalk
 * zelf — zodat die de voettekst nooit afdekt (AFG-1083). Moet in de layout
 * ná `<SiteFooter />` staan: de balk zit middenin de pagina-inhoud, vóór de
 * voettekst, dus daar reserveren schuift zelf mee uit beeld zodra je naar de
 * bodem scrolt.
 */
export function StickyProbeerBalkRuimte() {
  const zichtbaar = useStickyProbeerBalkZichtbaar()
  if (!zichtbaar) return null

  return (
    <div
      aria-hidden="true"
      className="border-t border-transparent p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className={KNOP_CLASSNAME} />
    </div>
  )
}
