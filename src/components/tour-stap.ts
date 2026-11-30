/**
 * Bijhouden bij welke stap van de rondleiding een leerling is, in
 * sessionStorage zodat een nieuwe pagina de rondleiding niet terugzet naar
 * het begin.
 *
 * Eigen bestand, los van `tour-walker.tsx`: dat bestand laadt `welcome-tour.tsx`
 * bewust pas dynamisch (AFG-810), en een gewone import van iets daaruit zou
 * die hele zware module alsnog in de hoofdbundel trekken.
 */
const STAP_SLEUTEL = 'aaf-rondleiding-stap'

export function leesStap(): number | null {
  try {
    const n = Number(sessionStorage.getItem(STAP_SLEUTEL))
    return Number.isInteger(n) && n >= 0 ? n : null
  } catch {
    return null
  }
}

export function bewaarStap(stap: number) {
  try {
    sessionStorage.setItem(STAP_SLEUTEL, String(stap))
  } catch {
    // Een volle of geblokkeerde opslag mag de rondleiding niet stoppen.
  }
}

export function wisStap() {
  try {
    sessionStorage.removeItem(STAP_SLEUTEL)
  } catch {
    // Zie bewaarStap.
  }
}
