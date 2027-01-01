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

test('Ausbau: Balken sagt, wie viele noch fehlen, und die Verdopplung wird gefeiert', async ({ seite: page }) => {
  await neu(page); await reich(page); await page.evaluate(async () => { const B = await import('/js/game/base.js'), { BODIES } = await import('/js/data/bodies.js'), A = window.__game.app, S = A.g.S; for (let k = 0, r = 20; r > 0; k++) { const b = B.makeBase(S, BODIES.mond, 2 + k * 0.3, 'Feld ' + k); for (let i = 1; i <= 7 && r > 0; i++, r--) b.grid[`${i},0`] = { m: 'solar', t: 0 }; } A.go('basis', { id: S.bases[0].id }); }); await schritte(page, 30);
  const karte = page.locator('.modul').filter({ hasText: 'Solarfeld' }); await expect(karte.locator('.ausbau')).toContainText('22 Stück, noch 3 bis ×2'); await expect(page.locator('.modul').filter({ hasText: 'Erzmine' }).locator('.ausbau')).toHaveCount(0);
  await page.evaluate(() => { const A = window.__game.app, b = A.g.S.bases.at(-1); for (const x of [-1, -2, -3]) b.grid[`${x},0`] = { m: 'solar', t: 0.1 }; A.g.advance(86400 * 2); }); await schritte(page, 60); await page.waitForTimeout(300); await schritte(page, 30); await expect(karte.locator('.ausbau')).toContainText('25 Stück, Leistung ×2, noch 25 bis ×4'); await expect(page.locator('.banner')).toContainText('25 × Solarfeld');
});

test('Vorschau: das nächste gesperrte Gebäude als Schattenriss mit Bedingung und Fortschritt', async ({ seite: page }) => {
  await neu(page); await reich(page); await page.evaluate(() => { const A = window.__game.app, S = A.g.S; S.tech = S.tech.filter((t) => t !== 'kernkraft'); S.fp = 30; A.go('basis', { id: S.bases[0].id }); }); await schritte(page, 30);
  const k = page.locator('.modul.naechstes'); await expect(k).toHaveCount(1); await expect(k).toContainText('Kernreaktor'); await expect(k).toContainText('Forschung: Kernkraft'); await expect(k).toContainText('30 von 80 FP, noch 50'); expect(await k.locator('canvas').evaluate((c) => getComputedStyle(c).filter)).toContain('brightness'); await expect(page.locator('.modul').filter({ hasText: 'Kernreaktor' })).toHaveCount(1);
  await page.evaluate(() => { window.__game.app.g.S.fp = 90; }); await schritte(page, 30); await expect(k).toContainText('jetzt im Labor bezahlbar'); await k.click(); await schritte(page, 20); expect(await page.evaluate(() => window.__game.app.name)).toBe('labor');
  await page.evaluate(() => { const A = window.__game.app; A.g.S.tech.push('kernkraft'); A.go('basis', { id: A.g.S.bases[0].id }); }); await schritte(page, 20); await expect(k).toHaveCount(0);
});

test('Neugründung: zeigt Gewinn und Verlust, fragt nach, und erst dann beginnt die Agentur von vorn', async ({ seite: page }) => {
  await neu(page); await reich(page); await page.evaluate(() => { const A = window.__game.app, S = A.g.S; S.done.orbit = 1; S.stats.verdient = 290; S.neu.erstattet = 0; S.designs.push({ name: 'Eigenbau', rows: [] }); A.go('auftraege'); }); await schritte(page, 10);
  const S = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__game.app.g.S))), tab = () => page.getByRole('button', { name: 'Neugründung' }).or(page.getByRole('tab', { name: 'Neugründung' })).first(); await tab().click(); const los = knopf(page, 'Agentur neu gründen'); await expect(los).toHaveAttribute('aria-disabled', 'true');
  await page.evaluate(() => { window.__game.app.g.S.stats.verdient = 1200; window.__game.app.room.draw(); }); await expect(page.locator('.neu')).toContainText('+20 Ansehen'); await expect(page.locator('.neu')).toContainText('+100 %'); await expect(page.locator('.neu')).toContainText('1 Basis und 1 Station'); const vorher = await S();
  await los.click(); await expect(page.getByRole('dialog')).toContainText('Rückgängig machen lässt sich das nicht'); await knopf(page, 'Abbrechen').click(); expect((await S()).money).toBe(vorher.money);
  await los.click(); await page.getByRole('dialog').last().getByRole('button', { name: 'Neu gründen' }).click(); await schritte(page, 30); const n = await S(); expect(n.neu).toEqual({ punkte: 20, mal: 1, erstattet: 0 }); expect(n.money).toBe(26); expect(n.bases.length + n.sats.length + n.tech.length).toBe(0); expect(n.designs.map((d) => d.name)).toContain('Eigenbau'); expect(await page.evaluate(() => window.__game.app.name)).toBe('zentrum');
  await page.reload(); await page.waitForFunction(() => window.__game?.app.room); await schritte(page, 5); await knopf(page, 'Weiterspielen').click(); await schritte(page, 30); expect((await S()).neu.punkte).toBe(20); await page.evaluate(() => window.__game.app.go('auftraege')); await schritte(page, 10); await tab().click(); await expect(page.locator('.neu')).toContainText('20 Ansehen, Einnahmen +100 %'); await expect(knopf(page, 'Agentur neu gründen')).toHaveAttribute('aria-disabled', 'true');
});

test('Rückmeldung: Knöpfe antworten in unter 100 ms, laufende Einnahmen steigen auf', async ({ seite: page }) => {
  await neu(page); await reich(page); await page.evaluate(() => { const A = window.__game.app; A.go('basis', { id: A.g.S.bases[0].id }); }); await schritte(page, 20);
  // vom Drücken bis zum ersten gezeichneten Bild mit verändertem Knopf, gemessen im Browser
  const mess = async (ort) => { await ort.hover(); await ort.evaluate((e) => { window.__t = null; const stil = () => { const s = getComputedStyle(e); return s.translate + s.boxShadow + s.backgroundImage; }, vor = stil(); e.addEventListener('pointerdown', () => { const t = performance.now(), sieh = () => { if (stil() !== vor) window.__t = performance.now() - t; else if (performance.now() - t < 1000) requestAnimationFrame(sieh); }; requestAnimationFrame(sieh); }, { once: true }); }); await page.mouse.down(); await page.waitForFunction(() => window.__t !== null, null, { timeout: 3000 }); const t = await page.evaluate(() => window.__t); await page.mouse.move(2, 400); await page.mouse.up(); return t; };
  await page.evaluate(() => window.__game.app.konrad.clear()); for (const o of [page.locator('.leiste button').first(), page.locator('.reiter button').filter({ hasText: 'Protokoll' }), page.locator('.modul').filter({ hasText: 'Solarfeld' })]) expect(await mess(o)).toBeLessThan(100);
  await page.evaluate(() => { const A = window.__game.app; A.go('zentrum'); A.g.passive = (A.g.passive ?? 0) + 2.5; }); await page.evaluate(() => window.__game.stepFrames(100)); await expect(page.locator('.anzeige.geld .plus').last()).toContainText('+2,5');
});
for (const art of ['no-preference', 'reduce']) test(`Feier: Schnipsel bei ${art === 'reduce' ? 'weniger Bewegung keine' : 'Etappe und Verdopplung'}`, async ({ seite: page }) => {
  await page.emulateMedia({ reducedMotion: art }); await neu(page); await schritte(page, 10); await page.evaluate(() => { window.__schnipsel = 0; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.className === 'feier') window.__schnipsel += n.children.length; }).observe(document.body, { childList: true }); const A = window.__game.app; A.konrad.clear(); A.g.milestone('alt1'); });
  await expect(page.locator('.banner')).toContainText('Erste Zündung'); await expect(page.locator('.anzeige.geld .plus').first()).toContainText('+4'); expect(await page.evaluate(() => window.__schnipsel)).toBe(art === 'reduce' ? 0 : 28); await expect(page.locator('.feier')).toHaveCount(0, { timeout: 4000 });
});
test('Ton aus heißt still, auch beim Feiern', async ({ seite: page }) => {
  await neu(page); await page.mouse.click(5, 300); await page.evaluate(() => { window.__n = 0; for (const k of ['OscillatorNode', 'AudioBufferSourceNode']) { const P = window[k].prototype, s = P.start; P.start = function (...a) { window.__n++; return s.apply(this, a); }; } }); const feier = async (ton, id) => { await page.evaluate(async ([t, e]) => { const { setVolume, sfx } = await import('/js/core/audio.js'); setVolume({ ton: t, musik: 0 }); window.__n = 0; sfx('erfolg'); sfx('geld'); window.__game.app.g.milestone(e); }, [ton, id]); return page.evaluate(() => window.__n); };
  expect(await feier(0.7, 'alt1')).toBeGreaterThan(0); expect(await feier(0, 'space')).toBe(0);
});
