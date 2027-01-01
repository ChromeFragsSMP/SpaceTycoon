// KONRAD sagen, in welchem Gebiet er landen soll
import { test, expect, neu, schritte, knopf, bis } from './spiel.js';
import { reich } from './staende.js';

const biom = (page) => page.evaluate(async () => { const { biomeId } = await import('/js/data/bodies.js'), c = window.__game.app.room.f.craft; return [c.body.id, !!c.landed, biomeId(c.body, c.th)]; });
const unten = (page) => bis(page, () => { const f = window.__game.state.flug; return f.koerper === 'mond' && f.gelandet && !f.auto; }, null, { hoechstens: 60 * 2500 });

test('Von der Rampe zum Südpol des Mondes, auch nach dem Neuladen', async ({ seite: page }) => {
  test.setTimeout(240000); await neu(page, { sandbox: true }); await page.evaluate(() => window.__game.app.go('halle', { preset: 'mondfalke' })); await schritte(page, 5); await knopf(page, 'Zur Startrampe').click(); await schritte(page, 10);
  const d = page.getByRole('dialog').last(); await d.getByRole('button', { name: /^Mond/ }).first().click(); await expect(d).toContainText('Wo auf dem Mond?'); await expect(d.locator('.ziel')).toHaveCount(4); await expect(d.locator('.ziel').filter({ hasText: 'Südpol' })).toContainText('Eis im Boden');
  await knopf(page, 'Anderes Ziel').click(); await expect(d).toContainText('In den Tanks stecken noch'); await d.getByRole('button', { name: /^Mond/ }).first().click(); await d.locator('.ziel').filter({ hasText: 'Südpol' }).click();
  await expect(d).toContainText('Gelandet wird im Gebiet „Südpol“', { timeout: 90000 }); await knopf(page, 'Losfliegen').click(); await schritte(page, 5); await bis(page, () => window.__game.state.flug.hoehe > 60e3);
  await page.reload(); await page.waitForFunction(() => window.__game?.app.room); await page.evaluate(() => window.__game.app.play(JSON.parse(localStorage.getItem('space-tycoon.stand.sandbox')))); await schritte(page, 5); if (await d.count()) await d.getByRole('button').last().click(); await schritte(page, 5);
  await page.locator('.programme').getByRole('button', { name: /^Weiter ins Gebiet „Südpol“ auf dem Mond/ }).click(); await unten(page); expect(await biom(page)).toEqual(['mond', true, 'pol']);
});

test('Aus der Umlaufbahn in den Tycho-Krater, am Telefon', async ({ seite: page }) => {
  test.setTimeout(180000); await page.setViewportSize({ width: 390, height: 844 }); await neu(page); await reich(page); await schritte(page, 5); await page.evaluate(() => { const A = window.__game.app; A.go('flug', { ship: A.g.S.ships.find((s) => s.name === 'Mondfalke 3') }); const c = A.room.f.craft, r = c.body.R + 12e3; window.__game.teleport(r, 0, { koerper: 'mond', vx: 0, vy: Math.sqrt(c.body.mu / r) }); }); await schritte(page, 40);
  const w = page.getByRole('button', { name: /^Landegebiet wählen/ }); if (!(await w.isVisible())) await page.locator('.bordrechner').getByRole('button').first().click(); await w.click(); await page.locator('.ziel').filter({ hasText: 'Tycho-Krater' }).click(); await unten(page); expect(await biom(page)).toEqual(['mond', true, 'tycho']);
});
