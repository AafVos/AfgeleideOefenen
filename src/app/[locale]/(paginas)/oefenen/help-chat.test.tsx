// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

const gesprekBeurtAction = vi.fn()
vi.mock('@/lib/ai/gesprek-actions', () => ({
  gesprekBeurtAction: (...args: unknown[]) => gesprekBeurtAction(...args),
}))

import { HelpChat } from './help-chat'

afterEach(() => {
  cleanup()
  gesprekBeurtAction.mockReset()
})

describe('HelpChat: de hulpknop bij een fout antwoord (AFG-1165)', () => {
  it('laat niets zien als het gesprek bij deze som niet mag ("uit")', async () => {
    gesprekBeurtAction.mockResolvedValue({ kind: 'uit' })
    const { container } = render(
      <HelpChat questionId="q1" wrongAnswer="2x" />,
    )

    await waitFor(() => expect(gesprekBeurtAction).toHaveBeenCalledTimes(1))
    expect(container.innerHTML).toBe('')
  })

  it('toont de knop en opent met de openingsbeurt van de server', async () => {
    gesprekBeurtAction.mockResolvedValue({
      kind: 'antwoord',
      tekst: 'Waar loop je vast?',
      trede: 0,
    })
    render(<HelpChat questionId="q1" wrongAnswer="2x" />)

    await waitFor(() => expect(screen.getByText('openButton')).not.toBeNull())
    fireEvent.click(screen.getByText('openButton'))

    await waitFor(() => expect(screen.getByText('Waar loop je vast?')).not.toBeNull())
  })

  it('stuurt een bericht van de leerling mee en toont het antwoord van de bot', async () => {
    gesprekBeurtAction
      .mockResolvedValueOnce({ kind: 'antwoord', tekst: 'Openingsvraag', trede: 0 })
      .mockResolvedValueOnce({ kind: 'antwoord', tekst: 'Volgende hint', trede: 1 })
    render(<HelpChat questionId="q1" wrongAnswer="2x" />)

    await waitFor(() => screen.getByText('openButton'))
    fireEvent.click(screen.getByText('openButton'))
    await waitFor(() => screen.getByText('Openingsvraag'))

    fireEvent.change(screen.getByPlaceholderText('placeholder'), {
      target: { value: 'Ik snap b niet' },
    })
    fireEvent.click(screen.getByText('send'))

    await waitFor(() => expect(screen.getByText('Volgende hint')).not.toBeNull())
    expect(screen.getByText('Ik snap b niet')).not.toBeNull()

    const tweedeAanroep = gesprekBeurtAction.mock.calls[1]
    expect(tweedeAanroep[0]).toBe('q1')
    expect(tweedeAanroep[1]).toBe('2x')
    expect(tweedeAanroep[2]).toEqual([
      { rol: 'bot', tekst: 'Openingsvraag' },
      { rol: 'leerling', tekst: 'Ik snap b niet' },
    ])
  })

  it('toont de dagrem-tekst en zet het invoerveld op pauze', async () => {
    gesprekBeurtAction
      .mockResolvedValueOnce({ kind: 'antwoord', tekst: 'Openingsvraag', trede: 0 })
      .mockResolvedValueOnce({ kind: 'rustig', tekst: 'Je hebt vandaag veel gevraagd.' })
    render(<HelpChat questionId="q1" wrongAnswer="2x" />)

    await waitFor(() => screen.getByText('openButton'))
    fireEvent.click(screen.getByText('openButton'))
    await waitFor(() => screen.getByText('Openingsvraag'))

    fireEvent.change(screen.getByPlaceholderText('placeholder'), {
      target: { value: 'Nog een vraag' },
    })
    fireEvent.click(screen.getByText('send'))

    await waitFor(() =>
      expect(screen.getByText('Je hebt vandaag veel gevraagd.')).not.toBeNull(),
    )
    expect(screen.getByPlaceholderText('placeholder').hasAttribute('disabled')).toBe(true)
  })
})
