// Abwesenheit, Ausbaustufen, Vorschau, Neugründung und Rückmeldung im Browser
import { readdirSync, readFileSync } from 'node:fs';
import { test, expect, neu, oeffne, schritte, knopf } from './spiel.js';
import { reich } from './staende.js';

const kasse = (page) => page.evaluate(() => window.__game.app.g.S.money), vor = (page, s) => page.evaluate((x) => window.__game.vorstellen(x), s), zurueck = (page) => page.getByRole('dialog', { name: 'Willkommen zurück' });
const ruhig = async (page) => { await schritte(page, 30); await page.waitForTimeout(250); await schritte(page, 5); };
/** Hintergrund und Rückkehr, wie es der Browser meldet */
const sicht = (page, weg) => page.evaluate((v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, weg);

test('Abwesenheit: Hintergrund, Rückkehr und Neuladen zahlen genau einmal', async ({ seite: page }) => {
  await neu(page); await reich(page); await schritte(page, 10); const k0 = await kasse(page), rate = await page.evaluate(async () => { const { ABWESEND } = await import('/js/data/anreize.js'); return window.__game.app.g.tagesertrag * ABWESEND.tageJeStunde; });
  await sicht(page, true); await vor(page, 2 * 3600 + 20 * 60); await sicht(page, false); await ruhig(page); await expect(zurueck(page)).toContainText('2 Stunden 20 Minuten'); const k1 = await kasse(page); expect(k1 - k0).toBeCloseTo(rate * 7 / 3, 2); await expect(zurueck(page).locator('.ertrag')).toContainText('+');
  await knopf(page, 'Danke, KONRAD').click(); await sicht(page, true); await sicht(page, false); await ruhig(page); await expect(zurueck(page)).toHaveCount(0); expect(await kasse(page)).toBe(k1);
  // geschlossen und drei Tage später wieder geöffnet: höchstens acht Stunden
  await page.evaluate(() => { const A = window.__game.app; A.leave(); const S = JSON.parse(localStorage.getItem('space-tycoon.stand')); S.zuletzt -= 3 * 86400e3; localStorage.setItem('space-tycoon.stand', JSON.stringify(S)); }); await ruhig(page); await knopf(page, 'Weiterspielen').click(); await ruhig(page);
  await expect(zurueck(page)).toContainText('3 Tage'); await expect(zurueck(page)).toContainText('höchstens 8 Stunden'); const k2 = await kasse(page); expect(k2 - k1).toBeCloseTo(rate * 8, 1);
  await page.reload(); await page.waitForFunction(() => window.__game?.app.room); await schritte(page, 5); await knopf(page, 'Weiterspielen').click(); await ruhig(page); await expect(zurueck(page)).toHaveCount(0); expect(await kasse(page)).toBeCloseTo(k2, 6);
  await vor(page, -7200); await ruhig(page); await vor(page, 30); await ruhig(page); await expect(zurueck(page)).toHaveCount(0); expect(await kasse(page)).toBeCloseTo(k2, 6);
});

for (const n of readdirSync(new URL('../altstaende/', import.meta.url))) test(`Alter Spielstand ${n} lädt, läuft und lässt sich wieder sichern`, async ({ seite: page }) => {
  const { stand } = JSON.parse(readFileSync(new URL('../altstaende/' + n, import.meta.url), 'utf8')), platz = 'space-tycoon.stand' + (stand.sandbox ? '.sandbox' : ''); await oeffne(page);
  await page.evaluate(([p, s]) => { localStorage.setItem(p, JSON.stringify({ ...s, set: { ...s.set, grafik: 'niedrig', hilfe: false } })); }, [platz, stand]); await page.reload(); await page.waitForFunction(() => window.__game?.app.room); await schritte(page, 5);
  if (stand.sandbox) { await knopf(page, 'Sandbox').click(); await page.getByRole('dialog').getByRole('button', { name: 'Weiterspielen' }).click(); } else await knopf(page, 'Weiterspielen').click(); await schritte(page, 30);
  const S = await page.evaluate(() => JSON.parse(JSON.stringify(window.__game.app.g.S))); expect(S.money).toBeCloseTo(stand.money, 6); expect(S.tech).toEqual(stand.tech); expect(Object.keys(S.done)).toEqual(Object.keys(stand.done)); expect(S.bases.length).toBe(stand.bases.length); expect(S.sats.length).toBe(stand.sats.length);
  expect(await page.evaluate(() => window.__game.app.name)).toBe(stand.flight ? 'flug' : 'zentrum'); for (const r of ['zentrum', 'halle', 'labor', 'auftraege', 'kontrolle', 'museum', 'crew', ...(stand.bases.length ? ['basis'] : [])]) { await page.evaluate((x) => window.__game.app.go(x), r); await schritte(page, 20); } expect(await page.evaluate(() => window.__game.app.faults)).toBe(0);
});
