import { describe, expect, it } from 'vitest'
import * as startpaginaSnel from '../src/lib/startpagina-snel'
import { STARTPAGINA_SNEL_FUNCTIES } from '../src/lib/startpagina-snel-functies'
import { ingang } from './statische-cache.mjs'

// AFG-1000: de kleine ingang (STARTPAGINA_SNEL) importeert met een
// stringtemplate uit startpagina-snel.ts. Dat valt buiten tsconfig (het is
// geen echte import) en had geen test: een hernoeming in startpagina-snel.ts
// kon hier onopgemerkt blijven tot een echte Cloudflare-deploy. Deze test
// controleert dat de importregel precies overeenkomt met het getypeerde
// lijstje in startpagina-snel-functies.ts, en dat elke naam daarin ook
// echt een functie is in startpagina-snel.ts.
describe('de kleine ingang (STARTPAGINA_SNEL)', () => {
  it('importeert precies de functies uit startpagina-snel-functies.ts', () => {
    const regel = /import \{([\s\S]*?)\} from "\.\.\/src\/lib\/startpagina-snel\.ts";/.exec(
      ingang,
    )
    expect(regel).not.toBeNull()

    const geimporteerd = regel[1]
      .split(',')
      .map((naam) => naam.trim())
      .filter(Boolean)

    expect(geimporteerd).toEqual([...STARTPAGINA_SNEL_FUNCTIES])
  })

  it('elke naam in het lijstje bestaat echt als functie in startpagina-snel.ts', () => {
    for (const naam of STARTPAGINA_SNEL_FUNCTIES) {
      expect(startpaginaSnel[naam], naam).toBeTypeOf('function')
    }
  })
})
