'use client'

import { useState } from 'react'

/**
 * Een in-/uitklapknop zoals "Toon uitwerking" (zie `uitwerking.tsx` en
 * `docs/ontwerpregels.md`): tekst en pijltje wisselen met de open/dicht-stand.
 *
 * `open` geven we alleen bij de allereerste render aan `<details>` mee (via
 * een losse, bevroren state-waarde die we nooit meer bijwerken): klikt de
 * leerling op `<summary>`, dan zet de browser het attribuut zelf om, vóórdat
 * React iets doet. Blijft `open` ook daarna aan een state gekoppeld die bij
 * elke render meegeeft, dan concurreren de browser en Reacts eigen weergave
 * van diezelfde render met elkaar.
 */
export function Inklapknop({
  openLabel,
  closedLabel,
  initieelOpen = false,
  dataMeet,
  children,
}: {
  openLabel: string
  closedLabel: string
  initieelOpen?: boolean
  dataMeet?: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(initieelOpen)
  const [vasteInitieleOpen] = useState(initieelOpen)

  return (
    <details open={vasteInitieleOpen} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary
        data-meet={dataMeet}
        className="inline-flex min-h-11 w-full cursor-pointer list-none items-center justify-center gap-1.5 font-medium text-accent underline underline-offset-2"
      >
        {open ? openLabel : closedLabel}
        <svg
          viewBox="0 0 24 24"
          className={`size-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  )
}
