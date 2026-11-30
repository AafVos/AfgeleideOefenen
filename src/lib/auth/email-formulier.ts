/**
 * Of het e-mailformulier op /registreren en /inloggen meteen zichtbaar is,
 * of pas na een klik op "Liever met e-mail" (AFG-968).
 *
 * Staat Google aan, dan is de Google-knop de enige primaire actie en blijft
 * het formulier ingeklapt — behalve als er al een fout is die de leerling
 * meteen moet zien (een mislukte Google-login op /inloggen).
 */
export function toonEmailFormulierMeteen(googleAan: boolean, heeftFout: boolean = false): boolean {
  return !googleAan || heeftFout
}
