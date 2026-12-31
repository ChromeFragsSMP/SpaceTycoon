// Wacht über style-guide.md: Wer eine Farbe, einen Radius oder eine Dauer an tokens.js vorbei schreibt, fällt hier durch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { P, ROLLE, FORM, FILM, FASE, KLASSE, LICHT2D, LICHT3D, SCHATTEN, SCHLEIER, al, kontrast, mix } from '../js/core/tokens.js';
import { css } from '../tools/tokens.mjs';

const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8'), list = (dir, ext) => readdirSync(new URL(dir, root)).filter((f) => f.endsWith(ext)).map((f) => dir + f);
const JS = ['js/', 'js/core/', 'js/data/', 'js/game/', 'js/sim/', 'js/render/', 'js/ui/', 'js/ego/'].flatMap((d) => list(d, '.js')).filter((f) => f !== 'js/core/tokens.js'), CSS = list('css/', '.css').filter((f) => f !== 'css/tokens.css');
const js = Object.fromEntries(JS.map((f) => [f, read(f)])), sheets = Object.fromEntries(CSS.map((f) => [f, read(f)])), tokens = read('css/tokens.css');

test('Farben stehen nur in der Palette', () => {
  for (const [f, s] of Object.entries({ ...js, ...sheets })) { assert.doesNotMatch(s, /['"`:\s(,]#(?:[0-9a-f]{6}|[0-9a-f]{3})\b(?!\w)/i, f + ': feste Farbe'); assert.doesNotMatch(s, f.endsWith('.css') ? /\b(?:rgba?|hsla?)\(/ : /['\"`](?:rgba?|hsla?)\(/, f + ': rgba statt al()'); }
  for (const [f, s] of Object.entries(sheets)) assert.doesNotMatch(s, /:\s*(?:white|black|red|gray|grey|orange|teal)\b/, f);
  for (const m of read('index.html').matchAll(/(?:#|%23)([0-9a-f]{6})\b/gi)) assert.ok(Object.values(P).includes('#' + m[1].toLowerCase()), 'index.html: #' + m[1]);
});
test('Keine toten Farben: Jeder Ton wird gebraucht', () => {
  const all = Object.values(js).join('\n'), roles = Object.values(ROLLE); for (const k of Object.keys(P)) assert.ok(roles.includes(P[k]) || new RegExp(`\\b(?:P|FARBE)\\.${k}\\b`).test(all), k);
  for (const [k, v] of Object.entries({ FORM, FASE, FILM, LICHT3D, SCHATTEN, SCHLEIER, KLASSE, LICHT2D })) assert.ok(Object.keys(v).length, k);
});
test('css/tokens.css passt zu tokens.js (sonst: npm run tokens)', () => assert.equal(tokens, css()));
test('CSS-Variablen sind definiert und werden benutzt', () => {
  const all = Object.values(sheets).join('\n'), used = new Set([...(all + tokens).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1])), defined = [...tokens.matchAll(/^ {2}(--[\w-]+):/gm)].map((m) => m[1]), local = new Set([...(all + Object.values(js).join('\n')).matchAll(/(--[\w-]+)['"]?\s*[:,]/g)].map((m) => m[1]));
  for (const v of defined) assert.ok(used.has(v), v + ' ist unbenutzt'); for (const v of used) assert.ok(defined.includes(v) || local.has(v), v + ' fehlt');
  for (const [f, s] of Object.entries(js)) for (const m of s.matchAll(/var\((--[\w-]+)/g)) assert.ok(defined.includes(m[1]) || local.has(m[1]), `${f}: ${m[1]} fehlt, das Element bliebe ohne Farbe`);
});
test('Radien, Schriftgrößen, Dauern und Rahmen kommen aus den Tokens', () => {
  for (const [f, s] of Object.entries(sheets)) {
    for (const m of s.matchAll(/border-radius:\s*([^;}]+)/g)) assert.match(m[1], /^(?:0|var\(--(?:radius|rund)\))$/, `${f}: Radius ${m[1]}`);
    for (const m of s.matchAll(/font(?:-size)?:\s*([^;}]+)/g)) assert.doesNotMatch(m[1], /\d+(?:\.\d+)?px/, `${f}: Schrift ${m[1]}`);
    for (const m of s.matchAll(/(?:transition|animation)[\w-]*:\s*([^;}]+)/g)) assert.doesNotMatch(m[1], /\d+m?s\b/, `${f}: Dauer ${m[1]}`);
    for (const m of s.matchAll(/(?:border|outline|box-shadow)[\w-]*:\s*([^;}]+)/g)) assert.doesNotMatch(m[1], /\d+px/, `${f}: Rahmen ${m[1]}`);
  }
});
test('Text erreicht 4,5 : 1', () => {
  const R = ROLLE; for (const [a, b] of [['text', 'background'], ['text', 'surface'], ['text', 'raised'], ['text', 'well'], ['text', 'danger'], ['label', 'well'], ['label', 'background'], ['label', 'surface'], ['ink', 'sheet'], ['ink', 'accent'], ['inkSoft', 'sheet'], ['dangerInk', 'sheet'], ['successInk', 'sheet'], ['text', 'successInk'], ['accent', 'surface'], ['success', 'surface'], ['dangerText', 'background'], ['dangerText', 'well'], ['sheet', 'surface']]) assert.ok(kontrast(R[a], R[b]) >= 4.5, `${a} auf ${b}: ${kontrast(R[a], R[b]).toFixed(2)}`);
});
test('Die drei Ebenen werden nach oben heller', () => { const l = (h) => kontrast(h, P.kohle); assert.ok(l(ROLLE.background) < l(ROLLE.surface) && l(ROLLE.surface) < l(ROLLE.raised)); });
test('Bloom bleibt zurückhaltend, Vignette dezent, kein Linseneffekt', () => { assert.ok(FILM.bloom <= 0.8 && FILM.vignette <= 0.2); for (const [f, s] of Object.entries(js)) if (/ego|render/.test(f)) assert.doesNotMatch(s, /lens-?flare|\bflare\(|ghostGroup/i, f); });
test('Jede zeichnende Datei trägt die Art Rules', () => { for (const f of [...list('js/render/', '.js'), ...list('js/ego/', '.js'), ...CSS, 'js/ui/icons.js']) assert.match(read(f), /Art Rules/, f); });
test('Cockpit: Reihenfolge der Nachbearbeitung, scharfe Anzeigen, keine harten Quader', () => {
  const s = js['js/ego/cockpit-scene.js'], at = ['pass', 'bloom', 'smaa', 'output'].map((k) => s.indexOf(`c.addPass(this.${k})`)); assert.ok(at.every((x, i) => x > 0 && (!i || x > at[i - 1]))); assert.match(s, /antialias: true/); assert.match(s, /getMaxAnisotropy/); assert.doesNotMatch(s + js['js/ego/crew.js'], /\bnew BoxGeometry/);
  assert.match(js['js/ego/hud-display.js'], /512 \* FINE/);
});
test('al() und mix() rechnen richtig', () => { assert.equal(al('#ffffff', 0.5), 'rgba(255,255,255,0.5)'); assert.equal(al('#000000', 2), 'rgba(0,0,0,1)'); assert.equal(mix('#000000', '#ffffff'), '#808080'); });
test('Kein Code hinter einem Kommentar: Er wäre stumm, und niemand merkt es (so verschwand die Anzeige „Reserve Δv“)', () => {
  for (const [f, s] of Object.entries(js)) s.split('\n').forEach((z, i) => { const m = /(?<![:'"`\\/])\/\/\s(.*)$/.exec(z); if (m && z.slice(0, m.index).trim()) assert.doesNotMatch(m[1], /(?:\)|\]|\w) *; *(?:\/\/.*)?$|\bthis\.\w+(?:\.\w+)*\(.*\)/, `${f}:${i + 1}`); });
});
