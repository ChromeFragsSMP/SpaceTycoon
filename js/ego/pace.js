// Entscheidet, wann das Cockpit eine Qualitätsstufe abgibt. Ohne Three.js, damit es sich ohne Grafikkarte prüfen lässt.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
const SLOW = 0.024, PATIENCE = 1.4, SETTLE = 1.5, LAST = 3, WIDE = 1.2, TALL = 92;

/** Öffnungswinkel (Grad, senkrecht) fürs Seitenverhältnis. Hochkant weitet er sich, damit das Pult in ganzer Breite im Bild bleibt. */
export const lens = (fov, aspect) => aspect >= WIDE ? fov : Math.min(TALL, Math.atan(Math.tan(fov * Math.PI / 360) * WIDE / aspect) * 360 / Math.PI);
export class Pace {
  constructor(tier) { this.start = tier; this.rest = SETTLE; this.slow = 0; this.mean = 0; this.first = 0; this.locked = false; }
  /** real: Sekunden seit dem letzten Bild. Gibt die Stufe zurück, die ab jetzt gelten soll. */
  step(real, tier) {
    if (this.locked || real <= 0 || real > 2) return tier; // über zwei Sekunden war der Reiter im Hintergrund
    if (this.rest > 0) { this.rest -= real; this.mean = real; return tier; } // nach dem Aufbau und nach jedem Wechsel ruckelt es kurz
    this.mean += (real - this.mean) * 0.2; this.slow = real > SLOW ? this.slow + real : Math.max(0, this.slow - 0.012); if (this.slow < PATIENCE) return tier;
    this.slow = 0; this.rest = 0.5; this.first ||= this.mean; if (tier < LAST) return tier + 1;
    // Ganz unten und keinen Deut schneller: Dann bremst nicht die Grafik, etwa ein Stromsparmodus mit 30 Bildern. Also zurück zum schönen Bild.
    this.locked = true; return this.mean > this.first * 0.92 ? this.start : tier;
  }
}
