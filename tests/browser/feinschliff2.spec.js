// Schönheitsfehler der zweiten Blindrunde (playtest-reports/summary.md, P50 bis P54)
import { test, expect, neu, schritte, knopf } from './spiel.js';

test('P50, P51: Museum zeigt ein echtes €-Zeichen und zählt einen Tag als einen', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => window.__game.app.go('museum')); await page.locator('button', { hasText: /^Zahlen/ }).first().click(); await schritte(page, 3); await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.zahlenwand')).toContainText('1 Tag'); await expect(page.locator('.zahlenwand')).not.toContainText('1 Tagen');
  // Die Zierschrift zeichnet für € dasselbe Bild wie für 0. Also vergleichen, was wirklich auf der Leinwand steht.
  const gleich = await page.evaluate(async () => { const f = getComputedStyle(document.querySelector('.zahlenwand b')).font; await document.fonts.load(f, '€0'); const bild = (t) => { const c = document.createElement('canvas'); c.width = c.height = 60; const x = c.getContext('2d'); x.font = f.replace(/\d+px/, '40px'); x.fillText(t, 5, 45); return c.toDataURL(); }; return bild('€') === bild('0'); }); expect(gleich).toBe(false);
});

test('P51: Im Wasser steht KONRAD nicht, er schwimmt', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => window.__game.app.go('halle', { preset: 'huepfer' })); await schritte(page, 5); await page.evaluate(() => window.__game.app.room.launchBtn.click()); await schritte(page, 5);
  const satz = (nass) => page.evaluate(async (n) => { const { isWater } = await import('/js/data/bodies.js'), R = window.__game.app.room, c = R.f.craft; let th = c.landed.th + 0.003; while (isWater(c.body, th) !== n) th += 0.0005; c.placeOn(c.body, th); R.m.left = 'erde'; R.offers = () => []; R.refresh(true); return R.kText.textContent; }, nass);
  expect(await satz(true)).toBe('Wir schwimmen.'); expect(await satz(false)).toBe('Wir stehen gut.');
});

test('P52: Lange Namen bleiben auf ihrer Karte und unter dem Papierkorb frei', async ({ seite: page }) => {
  await neu(page); await page.evaluate(async () => { const { PRESETS } = await import('/js/data/presets.js'), A = window.__game.app; A.g.S.designs = ['W'.repeat(24), '<b>WWWWWWWWWWWWWWWWWWWWW', 'Donaudampfschifffahrtsra'].map((name, i) => ({ name, rows: PRESETS[i].rows.map((r) => [...r]) })); A.go('halle', { preset: 'huepfer' }); A.konrad.clear(); });
  for (const [w, h] of [[1280, 720], [1024, 768], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.__game.app.room.library()); await schritte(page, 3);
    const raus = await page.evaluate(() => [...document.querySelectorAll('.entwurf')].filter((e) => e.querySelector('.weg')).filter((e) => { const k = e.getBoundingClientRect(), m = e.querySelector('.weg').getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e.querySelector('b')); return [...r.getClientRects()].some((q) => q.right > k.right + 1 || q.bottom > k.bottom + 1 || q.right > m.left + 1 && q.top < m.bottom && q.bottom > m.top); }).map((e) => e.textContent)); expect(raus, `bei ${w}`).toEqual([]); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  }
});

test('P53: Im Labor sind alle fünf Spalten ganz zu sehen', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => window.__game.app.go('labor'));
  for (const [w, h] of [[1024, 768], [1100, 700], [1279, 720], [1280, 720], [1366, 768], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h }); await schritte(page, 3); const r = await page.evaluate(() => { const rand = document.querySelector('.akte').getBoundingClientRect().left, T = [...document.querySelectorAll('.technik')], k = T.map((t) => t.getBoundingClientRect()); return { rest: document.querySelector('.baumfeld').scrollWidth - document.querySelector('.baumfeld').clientWidth, verdeckt: T.filter((t, i) => k[i].right > rand).map((t) => t.textContent), text: T.filter((t, i) => { const x = document.createRange(); x.selectNodeContents(t.querySelector('b')); return x.getBoundingClientRect().right > k[i].right - 1; }).map((t) => t.textContent), stapel: T.filter((t, i) => k.some((q, j) => j > i && Math.min(q.right, k[i].right) - Math.max(q.left, k[i].left) > 1 && Math.min(q.bottom, k[i].bottom) - Math.max(q.top, k[i].top) > 1)).map((t) => t.textContent) }; }); expect(r, `bei ${w}`).toEqual({ rest: 0, verdeckt: [], text: [], stapel: [] });
  }
});

test('P54: „Fertig“ ist im Cockpit so unauffällig wie außen', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => window.__game.app.go('halle', { preset: 'huepfer' })); await schritte(page, 5); await page.evaluate(() => window.__game.app.room.launchBtn.click()); await schritte(page, 5); await page.evaluate(() => window.__game.app.konrad.clear());
  await knopf(page, 'Cockpit').click(); const b = page.locator('.egotasten button').last(); await expect(b).toBeVisible({ timeout: 60000 }); await expect(async () => { await schritte(page, 15); await expect(b).toHaveText(/Zünden/, { timeout: 200 }); }).toPass({ timeout: 40000 }); const farbe = () => b.evaluate((e) => getComputedStyle(e).backgroundColor), rot = await farbe();
  await page.evaluate(() => { const f = window.__game.app.room.f; for (let i = 0; i < 6 && f.craft.plan(); i++) f.stage(); }); await expect(async () => { await schritte(page, 15); await expect(b).toHaveText(/Fertig/, { timeout: 200 }); }).toPass({ timeout: 40000 }); const aussen = await page.evaluate(() => getComputedStyle(document.querySelector('.stufe')).backgroundColor); expect(aussen).not.toBe(rot); await expect.poll(farbe).toBe(aussen); // die Farbe blendet über
});
