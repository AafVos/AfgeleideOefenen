// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/components/probeer-knop', () => ({
  ProbeerKnop: ({ label }: { label?: string }) => <a href="#">{label ?? 'Oefen dit zelf'}</a>,
}))

vi.mock('@/components/youtube-insluiting', () => ({
  YoutubeInsluiting: ({ titel, prioriteit }: { titel: string; prioriteit?: boolean }) => (
    <div data-testid="youtube-insluiting" data-prioriteit={String(prioriteit ?? false)}>
      {titel}
    </div>
  ),
}))

import { WiskundeMetAafVideos } from './wiskunde-met-aaf-videos'

afterEach(cleanup)

describe('WiskundeMetAafVideos: alleen de eerste video krijgt prioriteit (AFG-1060)', () => {
  it('geeft op /uitleg-videos alleen het eerste item prioriteit mee, de rest niet', () => {
    render(<WiskundeMetAafVideos pagina="uitleg-videos" />)

    const insluitingen = screen.getAllByTestId('youtube-insluiting')
    expect(insluitingen.length).toBeGreaterThan(1)
    expect(insluitingen[0].dataset.prioriteit).toBe('true')
    for (const insluiting of insluitingen.slice(1)) {
      expect(insluiting.dataset.prioriteit).toBe('false')
    }
  })
})
