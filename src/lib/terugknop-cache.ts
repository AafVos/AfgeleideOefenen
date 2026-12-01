// `private` omdat de kop de naam van wie is ingelogd kan noemen (een
// gedeelde cache mag de pagina dus niet bewaren); `no-cache` zorgt dat de
// browser bij een gewoon bezoek altijd eerst bij de server navraagt, maar
// laat de terugknop de pagina wél uit zijn eigen cache halen in plaats van
// hem opnieuw op te bouwen (zie src/proxy.ts, TERUGKNOP_PADEN).
//
// `scripts/statische-cache.mjs` zet dezelfde waarde op de kant-en-klare
// bestanden van /theorie, /uitleg-videos en /voorbeeld/<slug>: die worden
// rechtstreeks door Cloudflare geserveerd en komen bij een kaal adres
// (zonder querystring) niet langs `proxy.ts`.
export const TERUGKNOP_CACHE = 'private, no-cache, max-age=0, must-revalidate'
