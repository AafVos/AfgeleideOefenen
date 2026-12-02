// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { CustomTestAnswerResult } from '../../actions'

const submitCustomTestAnswerAction = vi.fn()

vi.mock('../../actions', () => ({
  submitCustomTestAnswerAction: (...args: unknown[]) =>
    submitCustomTestAnswerAction(...args),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import { TestRunnerCard } from './runner-card'

afterEach(() => {
  cleanup()
  submitCustomTestAnswerAction.mockReset()
})

const question = {
  id: 'q1',
  latex_body: 'f(x) = 2x',
  difficulty: 1 as const,
  source_label: null,
  source_url: null,
}

describe('TestRunnerCard: dubbelklik op versturen (AFG-1042)', () => {
  it('stuurt een snelle dubbele klik maar één keer naar de server, en toont het goede resultaat', async () => {
    let resolveEerste: (result: CustomTestAnswerResult) => void = () => {}
    submitCustomTestAnswerAction.mockImplementationOnce(
      () =>
        new Promise<CustomTestAnswerResult>((resolve) => {
          resolveEerste = resolve
        }),
    )

    render(
      <TestRunnerCard
        sessionId="s1"
        question={question}
        steps={[]}
        showAnswers="immediate"
      />,
    )

    fireEvent.change(screen.getByPlaceholderText('placeholder'), {
      target: { value: '2' },
    })

    const knop = screen.getByText('submit')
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
    expect(submitCustomTestAnswerAction).toHaveBeenCalledTimes(1)

    resolveEerste({ kind: 'correct', done: false })

    await waitFor(() => expect(screen.getByText('correct')).not.toBeNull())
    // Geen spoor van de "al beantwoord"-foutmelding die de server bij een
    // tweede, overbodige inzending zou teruggeven.
    expect(screen.queryByText('Deze vraag is al beantwoord.')).toBeNull()
  })
})
