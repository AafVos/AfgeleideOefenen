import { describe, expect, it } from 'vitest'

import { gooiAlsFout, isUniekeSleutelFout } from './fouten'

describe('gooiAlsFout', () => {
  it('gooit een Error met de Supabase-foutmelding', () => {
    // Zo'n fout op bijvoorbeeld de chapters-query van het dashboard mag niet
    // stilletjes tot een leeg dashboard leiden: hij moet de pagina laten
    // crashen zodat src/app/error.tsx hem logt en een foutmelding toont.
    expect(() => gooiAlsFout({ message: 'storing bij Supabase' })).toThrowError(
      'storing bij Supabase',
    )
  })

  it('doet niets als er geen fout is', () => {
    expect(() => gooiAlsFout(null)).not.toThrow()
  })
})

describe('isUniekeSleutelFout', () => {
  it('herkent Postgres-foutcode 23505', () => {
    expect(isUniekeSleutelFout({ code: '23505', message: 'iets anders' })).toBe(true)
  })

  it('herkent de Engelse foutmelding ook zonder code', () => {
    expect(
      isUniekeSleutelFout({
        message: 'duplicate key value violates unique constraint "profiles_username_key"',
      }),
    ).toBe(true)
    expect(isUniekeSleutelFout({ message: 'violates unique constraint' })).toBe(true)
  })

  it('herkent andere fouten niet', () => {
    expect(isUniekeSleutelFout({ code: '23503', message: 'foreign key' })).toBe(false)
    expect(isUniekeSleutelFout({ message: 'iets anders' })).toBe(false)
    expect(isUniekeSleutelFout({})).toBe(false)
  })
})
