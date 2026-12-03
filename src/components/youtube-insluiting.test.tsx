// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { YoutubeInsluiting } from './youtube-insluiting'

afterEach(cleanup)

describe('YoutubeInsluiting: prioriteit bepaalt of de miniatuur lazy laadt (AFG-1060)', () => {
  it('laadt eager met fetchpriority=high als prioriteit true is', () => {
    const { container } = render(<YoutubeInsluiting videoId="abc123" titel="Een video" prioriteit />)

    const img = container.querySelector('img')
    expect(img?.getAttribute('loading')).toBe('eager')
    expect(img?.getAttribute('fetchpriority')).toBe('high')
  })

  it('blijft lazy als prioriteit niet is meegegeven (standaardgedrag)', () => {
    const { container } = render(<YoutubeInsluiting videoId="abc123" titel="Een video" />)

    const img = container.querySelector('img')
    expect(img?.getAttribute('loading')).toBe('lazy')
    expect(img?.getAttribute('fetchpriority')).toBe('auto')
  })

  it('blijft lazy als prioriteit expliciet false is', () => {
    const { container } = render(
      <YoutubeInsluiting videoId="abc123" titel="Een video" prioriteit={false} />,
    )

    const img = container.querySelector('img')
    expect(img?.getAttribute('loading')).toBe('lazy')
  })
})
