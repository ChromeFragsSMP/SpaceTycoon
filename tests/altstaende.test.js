// Spielstände früherer Fassungen (tests/altstaende/*.json, mit dem damaligen Programm erzeugt) laden ohne Verlust,
// und ihre Einnahmen sind auf den Cent dieselben wie vor den neuen Mechaniken. Verglichen wird mit der Fassung f646ade.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { migrate } from '../js/game/state.js';
import { Game } from '../js/game/game.js';
import { stelle } from '../js/core/takt.js';
import { rng, DAY } from '../js/core/util.js';
import { kaputteZahlen } from '../js/debug.js';

const ORT = new URL('./altstaende/', import.meta.url), namen = readdirSync(ORT).filter((n) => n.endsWith('.json')), lies = (n) => JSON.parse(readFileSync(new URL(n, ORT), 'utf8'));
/** Alles aus alt steht unverändert in neu. Neue Felder sind erlaubt. */
function enthalten(alt, neu, weg) { if (alt && typeof alt === 'object') { assert.ok(neu && typeof neu === 'object', weg); if (Array.isArray(alt)) assert.equal(neu.length, alt.length, weg); for (const [k, v] of Object.entries(alt)) enthalten(v, neu[k], `${weg}.${k}`); } else assert.equal(neu, typeof alt === 'string' ? alt.replace('im niedrigen Orbit', 'im nahen Weltraum') : alt, weg); } // dieser Wortlaut wird seit B83 mit Absicht berichtigt

for (const n of namen) {
  test(`${n}: lädt ohne Verlust und läuft weiter`, () => { const { stand } = lies(n), S = migrate(structuredClone(stand)); assert.ok(S); enthalten(stand, S, 'S'); S.flight = null; const g = new Game(S); g.lebenszeichen?.(Date.now()); for (let i = 0; i < 400; i++) g.advance(DAY / 4); assert.deepEqual(kaputteZahlen(S), []); });
  test(`${n}: Einnahmen wie bisher`, () => { const { stand, nach40Tagen: soll, fassung } = lies(n); if (fassung === '3cfaef5') return; /* damals galten noch andere Satellitenpreise */ const S = migrate(structuredClone(stand)); S.flight = null; stelle({ zufall: rng(99) }); const g = new Game(S); for (let i = 0; i < 160; i++) g.advance(DAY / 4); stelle(); for (const [k, x] of [['money', S.money], ['fp', S.fp], ['verdient', S.stats.verdient]]) assert.ok(Math.abs(x - soll[k]) < 1e-6, `${k}: ${x} statt ${soll[k]}`); });
}
