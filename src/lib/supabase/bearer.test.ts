import { afterEach, describe, expect, it, vi } from 'vitest'

// =====================================================================
// authenticateBearer is de poortwachter voor de `/api/app/*`-routes (AFG-1094).
// In de route-tests zelf wordt deze functie altijd gemockt, dus de echte
// token-parsing (prefix strippen, trimmen, lege token) en de aanroep naar
// Supabase werden nooit uitgevoerd. Deze test doet dat wel, met een nep
// `createClient` zodat er geen echte Supabase-verbinding nodig is.
// =====================================================================

const { createClient, getUser } = vi.hoisted(() => ({
  createClient: vi.fn(),
  getUser: vi.fn(),
}))

vi.mock('@supabase/supabase-js', () => ({ createClient }))

const { authenticateBearer } = await import('./bearer')

function verzoek(headers: Record<string, string> = {}): Request {
  return new Request('https://afgeleideoefenen.nl/api/app/opgave', { headers })
}

const NEP_SUPABASE = { auth: { getUser } } as never

afterEach(() => {
  vi.clearAllMocks()
})

describe('authenticateBearer', () => {
  it('geeft null bij een ontbrekende Authorization-header', async () => {
    const res = await authenticateBearer(verzoek())

    expect(res).toBeNull()
    expect(createClient).not.toHaveBeenCalled()
  })

  it('geeft null bij een lege Authorization-header', async () => {
    const res = await authenticateBearer(verzoek({ authorization: '' }))

    expect(res).toBeNull()
    expect(createClient).not.toHaveBeenCalled()
  })

  it('geeft null bij "Bearer" zonder token', async () => {
    const res = await authenticateBearer(verzoek({ authorization: 'Bearer' }))

    expect(res).toBeNull()
    expect(createClient).not.toHaveBeenCalled()
  })

  it('geeft null bij "Bearer" gevolgd door alleen spaties', async () => {
    const res = await authenticateBearer(verzoek({ authorization: 'Bearer   ' }))

    expect(res).toBeNull()
    expect(createClient).not.toHaveBeenCalled()
  })

  it('geeft de supabase-client en userId terug bij een geldig token', async () => {
    createClient.mockReturnValue(NEP_SUPABASE)
    getUser.mockResolvedValue({ data: { user: { id: 'gebruiker-1' } } })

    const res = await authenticateBearer(verzoek({ authorization: 'Bearer abc123' }))

    expect(res).toEqual({ supabase: NEP_SUPABASE, userId: 'gebruiker-1' })
    expect(getUser).toHaveBeenCalledWith('abc123')
  })

  it('trimt witruimte rond het token voor het wordt doorgegeven', async () => {
    createClient.mockReturnValue(NEP_SUPABASE)
    getUser.mockResolvedValue({ data: { user: { id: 'gebruiker-1' } } })

    await authenticateBearer(verzoek({ authorization: 'Bearer   abc123   ' }))

    expect(getUser).toHaveBeenCalledWith('abc123')
  })

  it('geeft null als Supabase geen gebruiker teruggeeft voor het token', async () => {
    createClient.mockReturnValue(NEP_SUPABASE)
    getUser.mockResolvedValue({ data: { user: null } })

    const res = await authenticateBearer(verzoek({ authorization: 'Bearer ongeldig' }))

    expect(res).toBeNull()
  })
})
