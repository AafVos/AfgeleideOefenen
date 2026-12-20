import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * De hulpknop staat op stand `'beheerder'` (AFG-1183): alleen een account met
 * `profiles.role === 'admin'` krijgt een beurt terug, een leerling krijgt
 * `{ kind: 'uit' }` en ziet dus geen knop.
 */

const nep = vi.hoisted(() => ({
  user: null as { id: string } | null,
  rol: 'student' as string,
  clusterSlug: 'eenvoudige_breuk' as string | null,
  volgendeBeurt: vi.fn(),
}))

vi.mock('@/lib/supabase/server', () => {
  function rijVoor(tabel: string) {
    if (tabel === 'profiles') return { role: nep.rol }
    if (tabel === 'questions_new') {
      return {
        id: 'v1',
        latex_body: 'f(x)=\\frac{x}{x+1}',
        answer: "f'(x)=\\frac{1}{(x+1)^2}",
        answer_alternatives: [],
        cluster_id: 'c1',
      }
    }
    if (tabel === 'topic_clusters_new') {
      return nep.clusterSlug === null ? null : { slug: nep.clusterSlug }
    }
    return null
  }

  const db = {
    auth: { getUser: async () => ({ data: { user: nep.user } }) },
    from: (tabel: string) => {
      const ketting = {
        select: () => ketting,
        eq: () => ketting,
        maybeSingle: async () => ({ data: rijVoor(tabel), error: null }),
      }
      return ketting
    },
    rpc: () => ({ maybeSingle: async () => ({ data: { mag: true, aantal: 1 }, error: null }) }),
  }

  return { createClient: async () => db, createServiceRoleClient: () => db }
})

vi.mock('@/lib/ai/gesprek', () => ({ volgendeBeurt: nep.volgendeBeurt }))

const { gesprekBeurtAction } = await import('./gesprek-actions')

beforeEach(() => {
  nep.user = { id: 'u1' }
  nep.rol = 'student'
  nep.clusterSlug = 'eenvoudige_breuk'
  nep.volgendeBeurt.mockReset()
  nep.volgendeBeurt.mockResolvedValue({ tekst: 'Wat heb je als eerste gedaan?', trede: 1 })
})

describe('de beurt vanaf het scherm', () => {
  it('geeft een beheerder een beurt terug', async () => {
    nep.rol = 'admin'

    expect(await gesprekBeurtAction('v1', "f'(x)=1", [])).toEqual({
      kind: 'antwoord',
      tekst: 'Wat heb je als eerste gedaan?',
      trede: 1,
    })
  })

  it('houdt het dicht voor een leerling', async () => {
    expect(await gesprekBeurtAction('v1', "f'(x)=1", [])).toEqual({ kind: 'uit' })
    expect(nep.volgendeBeurt).not.toHaveBeenCalled()
  })

  it('houdt het dicht voor wie niet is ingelogd', async () => {
    nep.user = null

    expect(await gesprekBeurtAction('v1', "f'(x)=1", [])).toEqual({ kind: 'uit' })
    expect(nep.volgendeBeurt).not.toHaveBeenCalled()
  })

  it('houdt het ook voor een beheerder dicht bij een soort zonder inhoud', async () => {
    nep.rol = 'admin'
    nep.clusterSlug = 'ketting_lineair'

    expect(await gesprekBeurtAction('v1', "f'(x)=1", [])).toEqual({ kind: 'uit' })
    expect(nep.volgendeBeurt).not.toHaveBeenCalled()
  })
})
