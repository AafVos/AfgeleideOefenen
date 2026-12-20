'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'

import { Inklapknop } from '@/components/inklapknop'
import { RichMath } from '@/components/math'
import { Button, cn } from '@/components/ui'
import { gesprekBeurtAction } from '@/lib/ai/gesprek-actions'

type Beurt = { rol: 'leerling' | 'bot'; tekst: string }

/**
 * De hulpknop bij een fout antwoord (AFG-1165, bovenop de gesprekslaag van
 * AFG-1175). Mag dit account geen gesprek zien — de schakelaar staat op
 * `'uit'`, of op `'beheerder'` en dit is een leerling (AFG-1183) — of heeft
 * dit onderdeel geen uitgeschreven inhoud (AFG-1163), dan geeft de server
 * `{ kind: 'uit' }` terug en laat deze component niets zien: geen knop, geen
 * lege ruimte.
 *
 * De eerste beurt (de diagnosevraag) kost niets en wordt dus meteen
 * opgehaald, nog vóór de leerling op de knop klikt. Zo weet de component of
 * er iets te tonen valt, en staat de openingszin al klaar zodra hij openklapt.
 */
export function HelpChat({
  questionId,
  wrongAnswer,
}: {
  questionId: string
  wrongAnswer: string
}) {
  const t = useTranslations('HelpChat')
  const [openingBeurt, setOpeningBeurt] = useState<string | null>(null)

  useEffect(() => {
    let actief = true
    void gesprekBeurtAction(questionId, wrongAnswer, []).then((result) => {
      if (!actief) return
      if (result.kind === 'antwoord') setOpeningBeurt(result.tekst)
    })
    return () => {
      actief = false
    }
  }, [questionId, wrongAnswer])

  if (openingBeurt === null) return null

  return (
    <Inklapknop
      closedLabel={t('openButton')}
      openLabel={t('closeButton')}
      dataMeet="oefenen-help-chat"
    >
      <HelpChatPaneel
        questionId={questionId}
        wrongAnswer={wrongAnswer}
        openingBeurt={openingBeurt}
      />
    </Inklapknop>
  )
}

function HelpChatPaneel({
  questionId,
  wrongAnswer,
  openingBeurt,
}: {
  questionId: string
  wrongAnswer: string
  openingBeurt: string
}) {
  const t = useTranslations('HelpChat')
  const [beurten, setBeurten] = useState<Beurt[]>([{ rol: 'bot', tekst: openingBeurt }])
  const [bericht, setBericht] = useState('')
  const [rustig, setRustig] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = listRef.current
    el?.scrollTo?.({ top: el.scrollHeight, behavior: 'smooth' })
  }, [beurten])

  function verstuur(e: React.FormEvent) {
    e.preventDefault()
    const tekst = bericht.trim()
    if (!tekst || pending || rustig) return

    const nieuweBeurten: Beurt[] = [...beurten, { rol: 'leerling', tekst }]
    setBeurten(nieuweBeurten)
    setBericht('')
    startTransition(async () => {
      const result = await gesprekBeurtAction(questionId, wrongAnswer, nieuweBeurten)
      if (result.kind === 'antwoord') {
        setBeurten((huidig) => [...huidig, { rol: 'bot', tekst: result.tekst }])
      } else if (result.kind === 'rustig') {
        setRustig(result.tekst)
      }
    })
  }

  return (
    <div className="rounded-2xl border border-border bg-surface-2 p-3">
      <div ref={listRef} className="max-h-80 space-y-2 overflow-y-auto pr-1">
        {beurten.map((b, i) => (
          <div
            key={i}
            className={cn(
              'max-w-[90%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm leading-relaxed',
              b.rol === 'bot' ? 'bg-surface text-text' : 'ml-auto bg-accent-light text-text',
            )}
          >
            <RichMath source={b.tekst} />
          </div>
        ))}
        {pending && (
          <div className="max-w-[90%] rounded-2xl bg-surface px-3 py-2 text-sm text-text-muted">
            {t('thinking')}
          </div>
        )}
      </div>

      {rustig && (
        <p className="mt-2 rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-muted">
          {rustig}
        </p>
      )}

      <form onSubmit={verstuur} className="mt-3 flex items-end gap-2">
        <textarea
          value={bericht}
          onChange={(e) => setBericht(e.target.value)}
          placeholder={t('placeholder')}
          rows={2}
          maxLength={1000}
          disabled={pending || !!rustig}
          className="min-h-11 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
        <Button
          type="submit"
          data-meet="oefenen-help-chat-versturen"
          className="min-h-11 px-4"
          disabled={pending || !bericht.trim() || !!rustig}
        >
          {t('send')}
        </Button>
      </form>
    </div>
  )
}
