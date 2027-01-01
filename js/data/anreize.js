// Stellschrauben für alles, was zum Wiederkommen einlädt. Beträge in Mio. €, Zeiten in Sekunden echter Uhr, sofern nicht anders angegeben.
// Bestehende Preise, Prämien und Einnahmen stehen in wirtschaft.js und modules.js und bleiben davon unberührt.

/** Ertrag während der Abwesenheit: Einnahmen je Sekunde mal Abwesenheit. tageJeStunde übersetzt die Spieluhr: Eine Stunde fort zählt wie so viele Tage Betrieb.
 *  Der Kalender steht dabei still. Nichts verfällt, keine Frist läuft ab, keine Vorräte werden gegessen. */
export const ABWESEND = { ab: 60, hoechstens: 8 * 3600, tageJeStunde: 7.5 };

/** Ausbaustufen: Ab so vielen fertigen Stück einer Sorte, über alle Basen gezählt, leistet jedes davon das Doppelte, je Stufe erneut. Der Verbrauch bleibt gleich. */
export const AUSBAU = { ab: [25, 50, 100, 200], mal: 2 };

/** Neugründung: freiwilliger Neuanfang gegen Ansehen, das bleibt. Ansehen insgesamt = abgerundet(k · √(Lebensertrag / mass)), je Punkt steigen alle Einnahmen um „je“.
 *  Der Lebensertrag zählt über alle Gründungen weiter, Erstattungen für abgesagte Starts und geborgene Raketen zählen nicht mit.
 *  mass: So viel (Mio. €) hat eine Agentur nach rund zwei bis dreieinhalb Stunden verdient, gerechnet mit KONRADs echten Flugzeiten (Mond und zurück 8 Minuten, Mars und zurück 13) und drei Minuten Vorbereitung je Start.
 *  ab: Die erste Gründung öffnet sich bei so viel Ansehen, vorher wäre der Tausch ein schlechter. */
export const ANSEHEN = { k: 10, mass: 300, je: 0.05, ab: 10 };

/** Feier bei Etappen, Ausbaustufen und Neugründung: Zahl der Papierschnipsel. einnahmen: So viele Sekunden liegen mindestens zwischen zwei aufsteigenden Beträgen aus laufenden Einnahmen. */
export const FEIER = { schnipsel: 28, einnahmen: 1.5 };
