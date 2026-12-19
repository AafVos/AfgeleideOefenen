import { describe, expect, it } from 'vitest'
import * as startpaginaSnel from '../src/lib/startpagina-snel'
import { STARTPAGINA_SNEL_FUNCTIES } from '../src/lib/startpagina-snel-functies'
import { TERUGKNOP_CACHE } from '../src/lib/terugknop-cache'
import { ingang, lettertypeFout } from './statische-cache.mjs'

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

// AFG-1020: de kleine ingang serveert /theorie, /uitleg-videos en
// /voorbeeld/<slug> bij een kaal adres (zonder querystring) rechtstreeks als
// bestand, vóórdat src/proxy.ts (en zijn TERUGKNOP_CACHE) kan draaien. Zette
// de kop hier een eigen waarde, dan verloor precies dát kale adres zijn
// terugknop-cache terwijl dezelfde URL mét querystring (die wel langs
// proxy.ts gaat) het goed deed.
describe('de cache-control van de kleine ingang', () => {
  // Elk blok zet zijn eigen cache-control vlak vóór zijn eigen
  // `x-<merker>`-kop, zonder dat een ander blok ertussen zit. De laatste
  // `cache-control`-zet vóór dat merkteken hoort dus bij hetzelfde blok.
  function kopVoor(merker) {
    const merkerIndex = ingang.indexOf(`"x-${merker}", "bestand"`)
    expect(merkerIndex, `geen blok gevonden voor x-${merker}`).toBeGreaterThan(-1)
    const ervoor = ingang.slice(0, merkerIndex)
    const laatsteKop = [...ervoor.matchAll(/cache-control", "([^"]+)"/g)].pop()
    return laatsteKop?.[1]
  }

  it.each(['theorie', 'uitleg-videos', 'voorbeeld'])(
    'geeft %s dezelfde kop als TERUGKNOP_CACHE in proxy.ts',
    (merker) => {
      expect(kopVoor(merker)).toBe(TERUGKNOP_CACHE)
    },
  )

  it.each(['inloggen', 'registreren'])(
    'laat %s bewust op private, no-store staan',
    (merker) => {
      expect(kopVoor(merker)).toBe('private, no-store')
    },
  )
})

// AFG-1167: de webpack-reparatie die het lettertypepad goedzette (AFG-499)
// is weg, want de bouw draait nu op Turbopack. Deze controle in de bouw
// vervangt dat vangnet.
describe('het pad naar de KaTeX-lettertypen in de gebouwde CSS', () => {
  const goed =
    '@font-face{font-family:KaTeX_Main;src:url(/_next/static/media/KaTeX_Main-Regular.abc.woff2) format("woff2")}'

  it('keurt het pad goed dat Turbopack maakt', () => {
    expect(lettertypeFout([goed])).toBeNull()
  })

  it('ziet het pad van AFG-499 als fout', () => {
    const fout = lettertypeFout([
      goed.replace('/_next/static/media/', '/static/media/'),
    ])
    expect(fout).toContain('AFG-499')
    expect(fout).toContain('/static/media/KaTeX_Main-Regular.abc.woff2')
  })

  it('ziet één fout pad tussen goede paden ook', () => {
    expect(
      lettertypeFout([goed, 'a{src:url("/static/media/KaTeX_Size1-Regular.def.woff")}']),
    ).toContain('AFG-499')
  })

  it('klaagt als er helemaal geen KaTeX-lettertypen meer in de CSS staan', () => {
    expect(lettertypeFout(['body{color:red}'])).toContain('Geen KaTeX-lettertypen')
  })
})
