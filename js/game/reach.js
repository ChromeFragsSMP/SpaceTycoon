// Faustformel für die Montagehalle: Wie viel Geschwindigkeitsvorrat braucht eine Reise? Rechnet mit Hohmann-Bahnen,
// geeicht an geflogenen Reisen des Bordrechners. Verbindlich ist erst der Probeflug in reise.js.
import { BODIES, BODY_LIST } from '../data/bodies.js';

const { sqrt, abs } = Math, E = BODIES.erde;
const LOW = (b) => b.R + b.lowOrbit, circ = (b, r = LOW(b)) => sqrt(b.mu / r);
export const TO_SPACE = 1000, TO_ORBIT = 2500;
/** Schub aus niedriger Kreisbahn, um den Körper mit Restgeschwindigkeit v zu verlassen (oder umgekehrt einzufangen). */
const kick = (b, v, r = b.gas ? b.R * 4 : LOW(b)) => sqrt(v * v + 2 * b.mu / r) - circ(b, r); // Gasriesen umkreist KONRAD in weitem Bogen
/** Restgeschwindigkeiten beim Wechsel zwischen zwei Kreisbahnen um denselben Körper. */
function hohmann(mu, r1, r2) { const a = (r1 + r2) / 2; return [abs(sqrt(mu * (2 / r1 - 1 / a)) - sqrt(mu / r1)), abs(sqrt(mu * (2 / r2 - 1 / a)) - sqrt(mu / r2))]; }

/** Bedarf vom Boden in eine niedrige Kreisbahn */
export const climb = (b) => (b.id === 'erde' ? TO_ORBIT : circ(b) * 1.12 + 40 + (b.atmo ? 270 * sqrt(b.atmo.rho0) : 0));

/** { orbit, land, back }: Bedarf ab Startrampe bis Umlaufbahn, Landung und Rückkehr zur Erde in m/s */
export function needs(id) {
  const b = BODIES[id]; if (id === 'erde') return { orbit: TO_ORBIT, land: TO_ORBIT, back: TO_ORBIT + 80 };
  let go, stop, home; // aus Erdumlaufbahn hin, einbremsen, vom Ziel heim
  if (b.par === E) { const r = LOW(E), at = (r + b.a) / 2, v = sqrt(E.mu * (2 / r - 1 / at)) - circ(E), va = abs(sqrt(E.mu * (2 / b.a - 1 / at)) - b.vOrb); go = v; stop = kick(b, va); home = stop; }
  else {
    const p = b.par.star ? b : b.par, [v1, v2] = hohmann(BODIES.sonne.mu, E.a, p.a); go = kick(E, v1);
    if (p === b) { stop = kick(b, v2); home = stop + 60; }
    else { const v = sqrt(v2 * v2 + 2 * p.mu / b.a), d = abs(v - sqrt(p.mu / b.a)); stop = kick(b, d) + 180; home = kick(b, d) + 400; }
  }
  if (b.gas || b.star) return { orbit: TO_ORBIT + go + stop, land: null, back: null };
  const vc = circ(b), thick = b.atmo && b.atmo.rho0 > 0.8, land = thick ? 40 : b.atmo && b.atmo.rho0 > 0.004 ? 40 + vc * 0.3 : vc * 1.2 + 30, up = climb(b);
  return { orbit: TO_ORBIT + go + stop, land: TO_ORBIT + go + stop + land, back: TO_ORBIT + go + stop + land + up + home };
}
/** Ziele für die Auswahl, nach Aufwand geordnet */
export const GOALS = BODY_LIST.filter((b) => b.landable && b.id !== 'erde').map((b) => ({ id: b.id, name: b.name, ...needs(b.id) })).sort((a, b) => a.land - b.land);
