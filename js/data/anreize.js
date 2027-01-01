// Stellschrauben für alles, was zum Wiederkommen einlädt. Beträge in Mio. €, Zeiten in Sekunden echter Uhr, sofern nicht anders angegeben.
// Bestehende Preise, Prämien und Einnahmen stehen in wirtschaft.js und modules.js und bleiben davon unberührt.

/** Ertrag während der Abwesenheit: Einnahmen je Sekunde mal Abwesenheit. tageJeStunde übersetzt die Spieluhr: Eine Stunde fort zählt wie so viele Tage Betrieb.
 *  Der Kalender steht dabei still. Nichts verfällt, keine Frist läuft ab, keine Vorräte werden gegessen. */
export const ABWESEND = { ab: 60, hoechstens: 8 * 3600, tageJeStunde: 7.5 };

/** Ausbaustufen: Ab so vielen fertigen Stück einer Sorte, über alle Basen gezählt, leistet jedes davon das Doppelte, je Stufe erneut. Der Verbrauch bleibt gleich. */
export const AUSBAU = { ab: [25, 50, 100, 200], mal: 2 };
