// Zugang zum Firebase-Projekt, in dem Konten und Spielstände liegen. Anleitung: docs/konten.md
// Beide Werte sind öffentlich, sie stehen bei jeder Firebase-Seite im Quelltext. Geschützt werden die Daten durch
// firebase/firestore.rules. Solange ein Wert leer ist, zeigt das Spiel keine Anmeldung an.
export const KONFIG = {
  projekt: '',
  schluessel: '',
  anmeldung: 'https://identitytoolkit.googleapis.com/v1',
  erneuerung: 'https://securetoken.googleapis.com/v1',
  daten: 'https://firestore.googleapis.com/v1',
};
