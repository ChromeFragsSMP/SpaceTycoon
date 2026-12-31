// Gemeinsames Werkzeug der Browsertests: Spiel öffnen, Konsole überwachen, Zeit von Hand bewegen.
import { test as basis, expect } from 'playwright/test';

export { expect };
/** Einzige allgemeine Ausnahme: Der Treiber meldet, dass ein Bild aus der Grafikkarte zurückgelesen wurde. So kommt jedes Bauteil auf die
 *  2D-Leinwand, das ist Absicht (js/render/material.js). Die Meldung betrifft die Geschwindigkeit, nicht das Ergebnis, und erscheint nur unter Chromium. */
const TREIBER = /GL Driver Message \(OpenGL, Performance, GL_CLOSE_PATH_NV, High\): GPU stall due to ReadPixels/;
/** Jede Meldung der Seite, die auf einen Fehler deutet, lässt den Test scheitern. Ausnahmen trägt der Test selbst ein: seite.erlaubt.push(/…/) */
export const test = basis.extend({
  seite: async ({ page }, use) => {
    const funde = []; page.erlaubt = [TREIBER]; page.funde = funde;
    page.on('pageerror', (e) => funde.push('pageerror: ' + (e.stack ?? e.message)));
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) funde.push(`${m.type()}: ${m.text()} (${m.location().url}:${m.location().lineNumber})`); });
    page.on('response', (r) => { if (r.status() >= 400) funde.push(`HTTP ${r.status()}: ${r.url()}`); });
    await use(page);
    expect(funde.filter((t) => !page.erlaubt.some((re) => re.test(t))), 'Fehler und Warnungen in der Konsole').toEqual([]);
  },
});

/** Spiel öffnen. hand: Bilder laufen nur über schritte(). stand: Spielstand, der schon im Browser liegt. */
export async function oeffne(page, { seed = 12345, hand = true, stand = null, extra = '' } = {}) {
  if (stand) await page.addInitScript((s) => { if (!sessionStorage.getItem('gelegt')) { localStorage.setItem('space-tycoon.stand' + (s.sandbox ? '.sandbox' : ''), JSON.stringify(s)); sessionStorage.setItem('gelegt', '1'); } }, stand);
  await page.goto(`/index.html?seed=${seed}${hand ? '&takt=hand' : ''}${extra}`);
  await page.waitForFunction(() => window.__game?.app.room);
}
/** Neues Spiel ohne Umweg über das Titelbild. Hinweise von KONRAD bleiben aus, sofern nicht verlangt. */
export async function neu(page, o = {}) {
  await oeffne(page, o);
  await page.evaluate(({ sandbox, hilfe }) => { const a = window.__game.app; a.fresh(!!sandbox); a.g.S.set.hilfe = !!hilfe; a.g.S.set.grafik = 'niedrig'; a.modelle('niedrig'); a.go('zentrum'); }, o);
}
/** n Bilder rechnen, in Portionen, damit dazwischen Zeitgeber und Nachladen zum Zug kommen */
export const schritte = (page, n = 60, o = {}) => page.evaluate(async ([k, w]) => { for (let i = 0; i < k; i += 600) { window.__game.stepFrames(Math.min(600, k - i), w); await new Promise((r) => setTimeout(r, 0)); } }, [n, o]);
/** Rechnen, bis eine Bedingung im Spiel gilt. Scheitert laut, wenn sie nach `hoechstens` Bildern nicht eintritt. */
export async function bis(page, was, arg = null, { hoechstens = 60 * 900, je = 120 } = {}) {
  const r = await page.evaluate(async ([f, a, n, k]) => {
    const fn = new Function('return (' + f + ')')(); for (let i = 0; i <= n; i += k) { if (fn(a)) return { ok: true, i }; window.__game.stepFrames(k, { nurRechnen: true }); await new Promise((r2) => setTimeout(r2, 0)); }
    return { ok: false, lage: window.__game.dumpState().flug, raum: window.__game.app.name };
  }, [was.toString(), arg, hoechstens, je]);
  expect(r.ok, `Nicht eingetreten: ${was}. Lage: ${JSON.stringify(r)}`).toBe(true); return r.i;
}
export const lage = (page) => page.evaluate(() => window.__game.dumpState());
export const knopf = (page, name) => page.getByRole('button', { name, exact: false }).filter({ visible: true }).first();
