// Spielstände: einlesen, wechseln, neu laden, doppelt klicken. Nichts geht verloren, nichts verdoppelt sich.
import { test, expect, neu, schritte, bis, lage, knopf } from './spiel.js';
import { reich } from './staende.js';

const gespeichert = (page, sandbox = false) => page.evaluate((s) => JSON.parse(localStorage.getItem('space-tycoon.stand' + (s ? '.sandbox' : ''))), sandbox);
const start = async (page, id = 'huepfer') => { await page.evaluate((p) => { window.__game.app.go('halle', { preset: p }); }, id); await schritte(page, 5); await page.evaluate(() => window.__game.app.room.launch()); await schritte(page, 5); expect((await lage(page)).flug.aufRampe).toBe(true); };

test('B21: Einen normalen Stand einlesen lässt den Flug in der Sandbox bestehen', async ({ seite: page }) => {
  await neu(page, { sandbox: true }); const text = await page.evaluate(async () => { const { exportText, newState } = await import('/js/game/state.js'); return exportText(newState(5)); });
  await start(page); expect((await gespeichert(page, true)).flight).not.toBeNull();
  await page.evaluate(() => window.__game.app.settings()); await page.getByRole('tab', { name: 'Spielstand' }).click(); await page.getByRole('textbox', { name: 'Spielstand einlesen' }).fill(text); await knopf(page, 'Einlesen').click(); await schritte(page, 5);
  expect((await lage(page)).S.sandbox).toBeUndefined(); const alt = await gespeichert(page, true); expect(alt.flight, 'der Sandbox-Flug wartet noch').not.toBeNull(); expect(alt.crew.filter((p) => p.at === 'flug').every((p) => alt.flight.crew.includes(p.id))).toBe(true);
});

test('B21: Wer mitten im Flug neu beginnt, findet beim nächsten Laden nicht das alte Spiel vor', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => window.__game.giveMoney(50)); await start(page); await page.evaluate(() => window.__game.app.fresh()); await schritte(page, 5);
  const neuesGeld = (await lage(page)).S.money, S = await gespeichert(page); expect((await lage(page)).raum).toBe('zentrum'); if (S) { expect(S.flight).toBeNull(); expect(S.money).toBe(neuesGeld); }
});

test('Neu laden auf der Rampe, im Aufstieg und zu Fuß: Geld, Leute und Schiff bleiben, was sie waren', async ({ seite: page }) => {
  await neu(page); await start(page); const ab = async (name) => {
    const vor = await lage(page); await page.reload(); await page.waitForFunction(() => window.__game?.app.room); await schritte(page, 3); await page.evaluate(async () => window.__game.app.play((await import('/js/game/state.js')).load())); await schritte(page, 3); const nach = await lage(page);
    expect(nach.raum, name).toBe('flug'); expect(nach.S.money, name).toBeCloseTo(vor.S.money, 6); expect(nach.S.fp, name).toBe(vor.S.fp); expect(nach.flug.crew, name).toEqual(vor.flug.crew); expect(nach.flug.treibstoff, name).toBeCloseTo(vor.flug.treibstoff, 0); expect(nach.flug.aufRampe, name).toBe(vor.flug.aufRampe); expect(nach.flug.hoehe, name).toBeCloseTo(vor.flug.hoehe, 0); if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape');
  };
  await ab('Rampe'); await page.evaluate(() => window.__game.setAutopilot()); await bis(page, () => window.__game.state.flug.hoehe > 3000, null, { je: 20 }); await ab('Aufstieg');
});

test('B01: Doppelklick auf „Start absagen“ und „Bergen“ zahlt nur einmal', async ({ seite: page }) => {
  await neu(page); const anfang = (await lage(page)).S.money; await start(page); await page.keyboard.press('Escape');
  await page.evaluate(() => { const b = [...document.querySelectorAll('.taten button')].find((x) => /Start absagen/.test(x.textContent)); b.click(); b.click(); }); await schritte(page, 3); expect((await lage(page)).S.money).toBeCloseTo(anfang, 6);
  await start(page); await page.evaluate(() => window.__game.setAutopilot()); await bis(page, () => { const f = window.__game.state.flug; return f.gelandet && !f.aufRampe && !f.auto; }); await schritte(page, 12);
  const r = await page.evaluate(() => { const g = window.__game.app.g, a = g.S.money, b = [...document.querySelectorAll('.taten button')].find((x) => /Bergen/.test(x.textContent)); b.click(); const e = g.S.money; b.click(); return [a, e, g.S.money]; }); expect(r[1]).toBeGreaterThan(r[0]); expect(r[2]).toBe(r[1]);
});

test('B02: Im Raumfahrtzentrum hilft der Förderverein, wenn das Geld für keinen Start mehr reicht', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => window.__game.app.go('crew')); await page.evaluate(() => { while (window.__game.app.g.hire()); }); expect((await lage(page)).S.money).toBeLessThan(3.1);
  await page.evaluate(() => window.__game.app.go('zentrum')); await schritte(page, 5); expect((await lage(page)).S.money).toBe(6); await start(page);
});

test('Zum Titelbild und zurück mitten im Flug', async ({ seite: page }) => {
  await neu(page); await reich(page); await page.evaluate(() => { const a = window.__game.app; a.go('flug', { ship: a.g.S.ships[0] }); }); await schritte(page, 10); const vor = await lage(page); await page.evaluate(() => window.__game.app.leave()); await schritte(page, 10);
  await page.evaluate(() => window.__game.app.settings()); await page.getByRole('switch', { name: 'Ruhige Kamera' }).click(); await page.keyboard.press('Escape'); await page.waitForTimeout(200); await knopf(page, 'Weiterspielen').click(); await page.waitForFunction(() => window.__game.app.g); await schritte(page, 5);
  const nach = await lage(page); expect(nach.raum).toBe('flug'); expect(nach.flug.crew).toEqual(vor.flug.crew); expect(nach.S.ships).toHaveLength(1); expect(nach.S.set.ruhig).toBe(true);
});
