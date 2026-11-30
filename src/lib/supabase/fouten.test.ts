import { describe, expect, it } from 'vitest'

import { isUniekeSleutelFout } from './fouten'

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
