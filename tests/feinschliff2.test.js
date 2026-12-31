// Schönheitsfehler der zweiten Blindrunde (playtest-reports/summary.md, P50 bis P54), soweit ohne Browser prüfbar
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { newState } from '../js/game/state.js';
import { taufe } from '../js/ui/entwurf.js';
import { TECH } from '../js/data/techs.js';
import { PRESETS } from '../js/data/presets.js';

const A = PRESETS[0].rows, B = PRESETS[1].rows, C = PRESETS[2].rows;

test('P54: Zwei verschiedene Raketen von KONRAD heißen verschieden, dieselbe behält ihren Namen', () => {
  const S = newState(7), job = { to: 'erde', kind: 'land', seats: 1, load: null }; assert.equal(taufe(S, job, A), 'Kreisläufer');
  S.recent = [{ name: 'Kreisläufer', rows: A }]; assert.equal(taufe(S, job, A), 'Kreisläufer'); assert.equal(taufe(S, job, B), 'Kreisläufer II');
  S.designs = [{ name: 'Kreisläufer II', rows: B }]; assert.equal(taufe(S, job, B), 'Kreisläufer II'); assert.equal(taufe(S, job, C), 'Kreisläufer III');
});
test('P54: Der Name nennt, wofür die Rakete da ist', () => {
  const S = newState(7), n = (o) => taufe(S, { to: 'mond', kind: 'land', seats: 1, load: null, ...o }, A);
  assert.equal(n({ to: 'erde', load: 'sat', seats: 0 }), 'Satellitenträger'); assert.equal(n({ to: 'erde', load: 'station', seats: 0 }), 'Stationsträger'); assert.equal(n({ to: 'raum' }), 'Luftikus'); assert.equal(n({}), 'Mondfahrer'); assert.equal(n({ kind: 'orbit' }), 'Mond-Umrunder'); assert.equal(n({ load: 'kiste', seats: 0 }), 'Mond-Frachter');
});
test('P51: Das Labor verspricht nicht, dass der Mond Schwerlast braucht', () => assert.doesNotMatch(TECH.schwerlast.desc, /Mond/));
test('P51: Tage stehen nie starr in der Mehrzahl hinter einer Zahl', () => {
  for (const f of readdirSync(new URL('../js/ui/', import.meta.url)).filter((x) => x.endsWith('.js'))) assert.doesNotMatch(readFileSync(new URL('../js/ui/' + f, import.meta.url), 'utf8'), /\$\{[^}]*\}\s+Tagen?\b/, f);
});
