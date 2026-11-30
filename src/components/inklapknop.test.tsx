// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { Inklapknop } from './inklapknop'

afterEach(cleanup)

describe('Inklapknop', () => {
  it('begint dicht met de dichte tekst', () => {
    render(
      <Inklapknop openLabel="Verberg" closedLabel="Toon">
        <p>inhoud</p>
      </Inklapknop>,
    )
    expect(screen.getByText('Toon')).not.toBeNull()
    expect(screen.queryByText('Verberg')).toBeNull()
  })

  it('begint open met de open tekst als initieelOpen waar is', () => {
    render(
      <Inklapknop openLabel="Verberg" closedLabel="Toon" initieelOpen>
        <p>inhoud</p>
      </Inklapknop>,
    )
    expect(screen.getByText('Verberg')).not.toBeNull()
  })

  it('wisselt naar de open tekst na een klik op de summary, en weer terug', async () => {
    render(
      <Inklapknop openLabel="Verberg" closedLabel="Toon">
        <p>inhoud</p>
      </Inklapknop>,
    )

    fireEvent.click(screen.getByText('Toon'))
    await waitFor(() => expect(screen.queryByText('Verberg')).not.toBeNull())

    fireEvent.click(screen.getByText('Verberg'))
    await waitFor(() => expect(screen.queryByText('Toon')).not.toBeNull())
  })
})
