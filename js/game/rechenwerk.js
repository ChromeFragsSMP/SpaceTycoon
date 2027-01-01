// Lange Rechnungen: Entwurf, Probeflug und Reiseprüfung. Läuft im Browser als eigener Strang (Worker), damit das Bild frei bleibt,
// und zur Not auf dem Hauptstrang. Beide Wege rufen ARBEIT mit denselben reinen Daten auf und kommen darum auf dasselbe Ergebnis.
import { design, prove } from './planer.js';
import { trial } from './reise.js';
import { unpackCraft } from './state.js';
import { Flight } from '../sim/flight.js';
import { BODIES } from '../data/bodies.js';

/** Je Arbeit ein Generator. Alle Angaben lassen sich verschicken, Schiffe kommen verpackt. */
export const ARBEIT = {
  probe: (rows, job, ut) => prove(rows, job, ut),
  entwurf: (S, job) => design(S, job),
  reise: (schiff, ziel, wahl) => trial(new Flight(unpackCraft(schiff, schiff.ut), schiff.ut), BODIES[ziel], wahl),
};

/* global WorkerGlobalScope */
// Nur im eigenen Strang: Auftrag annehmen, Zwischenstand melden, sobald er sich ändert, Ergebnis abliefern
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) globalThis.onmessage = ({ data: { art, angaben } }) => {
  try {
    const it = ARBEIT[art](...angaben); let alt = null;
    for (;;) { const s = it.next(); if (s.done) { postMessage({ fertig: true, wert: s.value }); return; } const v = s.value, k = typeof v === 'string' ? v : `${v?.step}|${v?.n}`; if (k !== alt) { alt = k; postMessage({ wert: v }); } }
  } catch (e) { postMessage({ fehler: String(e?.stack ?? e) }); }
};
