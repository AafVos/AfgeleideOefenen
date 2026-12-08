// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const signInWithOAuth = vi.fn().mockResolvedValue({ error: null })

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({ auth: { signInWithOAuth } }),
}))

import { GoogleKnop } from './google-knop'

afterEach(() => {
  cleanup()
  signInWithOAuth.mockClear()
})

describe('GoogleKnop: herkomst gaat mee naar de OAuth-start (AFG-1122)', () => {
  it('geeft een meegegeven herkomst door als ?van= in redirectTo', async () => {
    render(<GoogleKnop oefenpad={null} herkomst="proefsom" dataMeet="home-proefsom-bewaar-google" />)

    fireEvent.click(screen.getByText('button'))

    await waitFor(() => expect(signInWithOAuth).toHaveBeenCalledTimes(1))
    const redirectTo = signInWithOAuth.mock.calls[0][0].options.redirectTo as string
    expect(redirectTo).toContain('van=proefsom')
  })
})
