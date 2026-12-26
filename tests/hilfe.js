// Gemeinsame Helfer für die Tests: Rakete auf die Rampe stellen und Bordprogramme im Schnelldurchlauf fliegen.
import { Craft } from '../js/sim/craft.js';
import { Flight } from '../js/sim/flight.js';
import { BODIES, LAUNCH_THETA } from '../js/data/bodies.js';
import { PRESETS } from '../js/data/presets.js';

export const preset = (id) => PRESETS.find((p) => p.id === id);

export function onPad(rows, name = 'Test', ut = 0) {
  const c = new Craft(rows, name);
  c.placeOn(BODIES.erde, LAUNCH_THETA);
  c.crew = c.crewMax ? ['a'] : [];
  return new Flight(c, ut);
}

/** Lässt ein Programm laufen, bis es fertig ist. Liefert den Fehlertext oder null. */
export function fly(f, name, gen, maxReal = 1500) {
  let res = null;
  const off = f.on('auto-ende', (d) => { res = d; });
  f.run(name, gen);
  for (let t = 0; f.auto && !f.over && t < maxReal; t += 1 / 30) f.update(1 / 30);
  off();
  if (f.over) return 'zerstört';
  if (f.auto) return `Zeitlimit bei "${f.auto.step}"`;
  return res?.error ?? null;
}
