// scripts/statische-cache.mjs bouwt de kleine ingang (de stringtemplate met
// het merkteken STARTPAGINA_SNEL) buiten tsconfig om, en importeert daarin
// met de hand functienamen uit startpagina-snel.ts. Dit lijstje is de enige
// plek waar die namen staan: de `satisfies`-regel hieronder laat
// `npm run typecheck` rood kleuren zodra een naam niet meer bestaat in
// startpagina-snel.ts, en scripts/statische-cache.mjs leest dit lijstje in
// om zijn importregel te bouwen — in plaats van zelf een eigen kopie bij te
// houden die stilletjes kan verouderen (AFG-1000).
export const STARTPAGINA_SNEL_FUNCTIES = [
  'anoniemeInloggenPagina',
  'anoniemeRegistrerenPagina',
  'anoniemeStartpagina',
  'anoniemeTheorieBestand',
  'anoniemeUitlegVideosPagina',
  'anoniemeVoorbeeldBestand',
  'metAbsoluteLocatie',
  'statischZonderPersoonlijk',
] as const satisfies readonly (keyof typeof import('./startpagina-snel'))[]
