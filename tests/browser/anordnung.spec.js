// Jeder Raum in jeder üblichen Fenstergröße: Nichts verdeckt etwas anderes, nichts ragt aus dem Bild.
import { test, expect, neu, schritte } from './spiel.js';
import { reich } from './staende.js';
import { maengel } from './anordnung.js';

const GROESSEN = [[1920, 1080], [1280, 720], [1024, 768], [820, 1180], [390, 844], [844, 390]];
const geh = (page, name, arg) => page.evaluate(([n, a]) => { const A = window.__game.app, S = A.g.S; A.go(n, a === 'basis' ? { id: S.bases[0].id } : a === 'umlauf' ? { ship: S.ships[0] } : a === 'mond' ? { ship: S.ships[1] } : a); }, [name, arg]);
const ORTE = { zentrum: ['zentrum'], halle: ['halle', { preset: 'mondfalke' }], labor: ['labor'], auftraege: ['auftraege'], kontrolle: ['kontrolle'], basis: ['basis', 'basis'], museum: ['museum'], crew: ['crew'], umlauf: ['flug', 'umlauf'], mond: ['flug', 'mond'] };
for (const [b, h] of GROESSEN) test(`Anordnung bei ${b} × ${h}`, async ({ seite: page }) => {
  await page.setViewportSize({ width: b, height: h }); await neu(page); const funde = [];
  for (const [ort, ziel] of Object.entries(ORTE)) {
    await reich(page); await geh(page, ...ziel); await schritte(page, 40); await page.waitForTimeout(260); await schritte(page, 8); for (const m of await maengel(page)) funde.push(`${ort}: ${m}`);
    if (ort === 'umlauf') { await page.keyboard.press('m'); await schritte(page, 30); for (const m of await maengel(page)) funde.push(`karte: ${m}`); }
  }
  await reich(page); await page.evaluate(() => window.__game.app.settings()); await page.waitForTimeout(250); for (const t of ['Spiel', 'Spielstand', 'Tasten', 'Über']) { await page.getByRole('tab', { name: t, exact: true }).click(); for (const m of await maengel(page)) funde.push(`Einstellungen, ${t}: ${m}`); }
  expect(funde).toEqual([]);
});
