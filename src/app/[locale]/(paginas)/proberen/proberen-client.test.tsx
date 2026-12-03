// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ProefUitslag } from './actions'

const nakijkProefopgave = vi.fn()

vi.mock('./actions', () => ({
  nakijkProefopgave: (...args: unknown[]) => nakijkProefopgave(...args),
}))

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, ...props }: React.ComponentProps<'a'>) => (
    <a {...props}>{children}</a>
  ),
}))

import { ProberenClient } from './proberen-client'

afterEach(() => {
  cleanup()
  nakijkProefopgave.mockReset()
})

const opgaven = [{ id: 'q1', latexBody: 'f(x) = 2x', answerPrefix: null }]
const selectie = { chapter: 'ch1', topic: null, cluster: null }

describe('ProberenClient: dubbelklik op Nakijken (AFG-1065)', () => {
  it('stuurt een snelle dubbele klik maar één keer naar de server, en toont het goede resultaat', async () => {
    let resolveEerste: (result: ProefUitslag) => void = () => {}
    nakijkProefopgave.mockImplementationOnce(
      () =>
        new Promise<ProefUitslag>((resolve) => {
          resolveEerste = resolve
        }),
    )

    render(
      <ProberenClient
        titel="Proberen"
        opgaven={opgaven}
        selectie={selectie}
        googleAan={false}
      />,
    )

    fireEvent.change(screen.getByPlaceholderText('Typ je antwoord'), {
      target: { value: '2x' },
    })

    const knop = screen.getByText('Nakijken')
    // Een echte dubbelklik: beide klikken komen binnen vóórdat React de
    // eerste state-update (en dus de uitgegrijsde knop) heeft verwerkt. Door
    // ze in dezelfde `act`-batch te vuren simuleren we dat: anders flusht
    // `fireEvent` na elke klik en zou de knop bij de tweede klik al disabled
    // zijn, waardoor de test het gat niet zou zien.
    act(() => {
      fireEvent.click(knop)
      fireEvent.click(knop)
    })

    // Zonder de bezigRef-bescherming zou dit twee keer gebeuren.
    expect(nakijkProefopgave).toHaveBeenCalledTimes(1)

    resolveEerste({
      kind: 'goed',
      antwoord: '2x',
      latexAntwoord: null,
      stappen: [],
    })

    await waitFor(() => expect(screen.getByText('Goed!')).not.toBeNull())
  })
})
