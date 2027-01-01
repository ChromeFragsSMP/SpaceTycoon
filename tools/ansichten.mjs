// Gemeinsame Ansichten für Messung (messen.mjs) und Bildbeweis (bildbeweis.mjs): dieselbe Agentur, dieselben Orte.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const WURZEL = resolve(import.meta.dirname, '..');
export const CHROM = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--force-color-profile=srgb', '--enable-precise-memory-info', '--js-flags=--expose-gc'];
/** Einen Stand ausliefern: '.' ist der Arbeitsstand, sonst ein Commit oder Zweig. Liefert { url, zu }. */
export async function stand(ref, port) {
  let ort = WURZEL, weg = null; if (ref !== '.') { if (existsSync(ref)) ort = resolve(ref); else { weg = mkdtempSync(join(tmpdir(), 'stand-')); const tar = execFileSync('git', ['archive', ref], { cwd: WURZEL, maxBuffer: 1 << 30 }); execFileSync('tar', ['x', '-C', weg], { input: tar }); ort = weg; } }
  const p = spawn(process.execPath, [join(ort, 'tests/server.mjs'), String(port)], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 700)); return { url: `http://127.0.0.1:${port}/`, zu: () => { p.kill(); if (weg) rmSync(weg, { recursive: true, force: true }); } };
}
/** Alle Ansichten. Der Text läuft im Browser mit A = Spiel, G = Prüfstand. TAG(n) stellt den Kalender: 4 Mittag, 33.5 Abend. Der Spielstand selbst beginnt in der Nacht. */
const MOND = "A.go('flug', { ship: A.g.S.ships[1] });", UMLAUF = "A.go('flug', { ship: A.g.S.ships[0] });", TASTE = (k) => `window.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', code: 'Key${k.toUpperCase()}' }));`, COCKPIT = "if (await G.toggleMode() !== 'cockpit') throw new Error('Cockpit blieb zu'); A.room.ego.cockpit.pace.step = () => A.room.ego.cockpit.tier;";
const RAMPE = "A.go('halle', { preset: 'kiebitz' }); A.g.S.offers = []; A.room.launch(); await new Promise((r) => setTimeout(r, 300)); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); document.querySelectorAll('.schleier').forEach((e) => e.click());";
export const ANSICHTEN = {
  zentrum: "A.go('zentrum');", 'zentrum-uhr': "A.go('zentrum'); A.setClock(1);", 'zentrum-tag': "TAG(4); A.go('zentrum');", 'zentrum-abend': "TAG(33.5); A.go('zentrum');", halle: "A.go('halle', { preset: 'mondfalke' });", labor: "A.go('labor');", auftraege: "A.go('auftraege');", museum: "A.go('museum');", crew: "A.go('crew');",
  basis: "A.go('basis', { id: A.g.S.bases[0].id });", 'basis-uhr': "A.go('basis', { id: A.g.S.bases[0].id }); A.setClock(1);", kontrolle: "A.go('kontrolle');", sonnensystem: "A.go('kontrolle'); [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Sonnensystem')).click();",
  rampe: RAMPE, 'rampe-tag': 'TAG(4); ' + RAMPE, 'flug-mond': MOND, 'flug-umlauf': UMLAUF, 'flug-start': "A.go('halle', { preset: 'kiebitz' }); A.g.S.offers = []; A.room.launch(); await new Promise((r) => setTimeout(r, 300)); G.setAutopilot(true);", karte: UMLAUF + TASTE('m'), 'cockpit-umlauf': UMLAUF + COCKPIT, 'cockpit-mond': MOND + COCKPIT,
  // Fünf an Bord: Die Figuren laden nach, erst danach geht es weiter
  'cockpit-mannschaft': UMLAUF + "const c = A.room.f.craft; for (const p of A.g.S.crew) if (c.crew.length < 5 && !c.crew.includes(p.id)) c.crew.push(p.id);" + COCKPIT + " for (let i = 0; i < 400 && !A.room.ego.cockpit.crew.members.every((m) => m.figure); i++) await new Promise((r) => setTimeout(r, 50));", titel: 'A.leave();',
};
/** Seite öffnen, Agentur anlegen. hand: Bilder nur auf Zuruf. */
export async function oeffne(page, url, { hand = false, grafik = 'hoch', modelle = true } = {}) {
  await page.goto(`${url}index.html?seed=1${hand ? '&takt=hand' : ''}${modelle ? '' : '&modelle=0'}`); await page.waitForFunction(() => window.__game?.app.room); const { reich } = await import('../tests/browser/staende.js'); await page.evaluate(() => window.__game.app.fresh()); await reich(page);
  await page.evaluate(async (g) => { const A = window.__game.app, { tuning } = await import('/js/render/film.js'); tuning.auto = false; tuning.cap = 3; A.g.S.set.grafik = g; A.modelle(g); A.konrad.say = () => {}; window.__stand = JSON.stringify(A.g.S); }, grafik);
}
/** Jede Ansicht beginnt mit demselben Spielstand */
export const gehe = (page, name) => page.evaluate(async ([code, n]) => { const A = window.__game.app, G = window.__game; A.play(JSON.parse(window.__stand)); A.setClock(0); A.konrad.clear?.(); await new Function('A', 'G', `return (async () => { ${code} })()`)(A, G); A.konrad.clear?.(); return n; }, [ANSICHTEN[name].replace(/TAG\(([\d.]+)\)/, 'A.g.S.ut = A.g.S.tick = $1 * 86400'), name]);
/** Warten, bis alle Modelle da sind */
export const ruhig = async (page, hand) => { for (let i = 0; i < 200; i++) { if (hand) await page.evaluate(() => window.__game.stepFrames(1)); if (await page.evaluate(async () => { const a = await import('/js/render/atelier.js'); return !a.aktiv() || a.ruhig(); })) { if (i > 3) return; } await page.waitForTimeout(150); } throw new Error('Modelle werden nicht fertig'); };
