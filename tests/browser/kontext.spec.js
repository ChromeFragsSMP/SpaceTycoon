// WebGL-Verlust, Lecks und Kontextgrenze.
import { test, expect, neu, schritte, lage } from './spiel.js';
import { reich } from './staende.js';
import { zaehle, lebend, nimm, gib, unterschied } from './grafik.js';

const still = async (page) => { await page.evaluate(() => { document.querySelectorAll('.meldungen').forEach((e) => { e.style.visibility = 'hidden'; }); }); return page.screenshot(); };
/** Räume, in denen WebGL im Spiel ist. Nach Verlust und Rückgabe muss dasselbe Bild dastehen wie vorher. */
const RAEUME = {
  zentrum: (page) => page.evaluate(() => window.__game.app.go('zentrum')),
  halle: (page) => page.evaluate(() => window.__game.app.go('halle', { preset: 'mondfalke' })),
  basis: (page) => page.evaluate(() => window.__game.app.go('basis', { id: window.__game.app.g.S.bases[0].id })),
  flug: (page) => page.evaluate(() => { const a = window.__game.app; a.go('flug', { ship: a.g.S.ships[1] }); }),
  titel: (page) => page.evaluate(() => window.__game.app.leave()),
};
for (const [name, hin] of Object.entries(RAEUME)) test(`Grafikkarte weg und wieder da: ${name}`, async ({ seite: page }) => {
  await zaehle(page); await neu(page); await reich(page); await page.evaluate(() => { window.__game.app.g.S.set.grafik = 'mittel'; history.replaceState(null, '', location.href + '&modelle=0'); }); await hin(page); await schritte(page, 40); await page.waitForTimeout(300);
  // Wolken und Sonne wandern auch ohne Störung. Wie viel, zeigt ein gleich langer Abschnitt davor.
  await schritte(page, 1); const frueher = await still(page); await schritte(page, 92); const vor = await still(page), wandel = await unterschied(page, frueher, vor); expect(await nimm(page)).toBeGreaterThan(0); await schritte(page, 30); expect((await lage(page)).fehler).toBe(0);
  await gib(page); await schritte(page, 60); await page.waitForTimeout(200); await schritte(page, 2); const nach = await still(page); await test.info().attach('vorher', { body: vor, contentType: 'image/png' }); await test.info().attach('nachher', { body: nach, contentType: 'image/png' });
  expect((await lage(page)).fehler).toBe(0); expect(await unterschied(page, vor, nach), `Anteil veränderter Bildpunkte, von selbst sind es ${wandel}`).toBeLessThan(wandel + 0.02);
});

/** Dieselbe Prüfung mit den Modellen aus Blender: Hier hängt zusätzlich das Fotostudio an der Grafikkarte. */
const fertig = async (page) => { for (let i = 0; i < 60; i++) { await schritte(page, 3); if (await page.evaluate(async () => (await import('/js/render/atelier.js')).ruhig())) return; await page.waitForTimeout(100); } throw new Error('Das Fotostudio wird nicht fertig'); };
for (const name of ['halle', 'flug', 'basis']) test(`B23: Grafikkarte weg und wieder da, mit Blender-Modellen: ${name}`, async ({ seite: page }) => {
  await zaehle(page); await neu(page); await reich(page); await page.evaluate(() => { window.__game.app.g.S.set.grafik = 'mittel'; }); await RAEUME[name](page); await schritte(page, 20); await fertig(page);
  expect(await page.evaluate(async () => (await import('/js/render/atelier.js')).aktiv())).toBe(true); expect(await nimm(page)).toBeGreaterThan(0); await schritte(page, 10); await gib(page); await schritte(page, 30); await fertig(page); await schritte(page, 60);
  const nach = await still(page); await test.info().attach('nachher', { body: nach, contentType: 'image/png' });
  // Nach der Rückgabe müssen neue Aufnahmen gelingen: Eine Rakete, die noch nie im Bild war, bekommt ihre Modelle.
  await page.evaluate(() => window.__game.app.go('halle', { preset: 'marsvogel' })); await schritte(page, 10); await fertig(page); expect((await lage(page)).fehler).toBe(0);
});

const insCockpit = async (page) => { expect(await page.evaluate(() => window.__game.toggleMode())).toBe('cockpit'); };
const imAll = (page) => page.evaluate(() => { const a = window.__game.app; a.go('flug', { ship: a.g.S.ships[0] }); });

test('Grafikkarte weg im Cockpit: zurück in die Außenansicht, weiterfliegen, wieder hinein', async ({ seite: page }) => {
  test.setTimeout(180000); await zaehle(page); await neu(page); await reich(page); await imAll(page); await schritte(page, 5); await insCockpit(page); await schritte(page, 2);
  const vor = (await lage(page)).flug.ut; await nimm(page); await schritte(page, 5); let l = await lage(page); expect(l.ansicht).toBe('aussen'); expect(l.fehler).toBe(0); expect(l.flug.vorbei).toBe(false);
  await gib(page); await schritte(page, 60); l = await lage(page); expect(l.flug.ut).toBeGreaterThan(vor + 0.9); await insCockpit(page); await schritte(page, 2); expect((await lage(page)).fehler).toBe(0);
  expect(await page.evaluate(() => { const e = window.__game.app.room.ego.cockpit, gl = e.renderer.getContext(); return gl.isContextLost(); })).toBe(false);
});

test('50 Wechsel zwischen Außenansicht und Cockpit: Grafikspeicher und Kontexte wachsen nicht', async ({ seite: page }) => {
  test.setTimeout(400000); await zaehle(page); await neu(page); await reich(page); await page.setViewportSize({ width: 800, height: 560 }); await imAll(page); await schritte(page, 5); const werte = [];
  for (let i = 1; i <= 50; i++) { await insCockpit(page); if (i === 5 || i === 50) await schritte(page, 3); if (i % 5 === 0) { const g = (await lage(page)).grafik, rest = await page.evaluate(() => window.__game.app.room.ego.cockpit.constructor.leftover); werte.push({ i, ...g, rest }); } expect(await page.evaluate(() => window.__game.toggleMode())).toBe('aussen'); expect(await lebend(page), 'lebende WebGL-Kontexte').toBeLessThanOrEqual(6); }
  await test.info().attach('werte', { body: JSON.stringify(werte, null, 1), contentType: 'application/json' }); const a = werte[0], b = werte.at(-1);
  for (const k of ['geometries', 'textures']) { expect(a[k]).toBeGreaterThan(0); expect(Math.abs(b[k] / a[k] - 1), `${k}: nach 5 Wechseln ${a[k]}, nach 50 ${b[k]}`).toBeLessThanOrEqual(0.05); expect(b.rest[k], `${k} nach dem Abbau`).toBe(0); }
});

test('40 Raumwechsel lassen keine WebGL-Kontexte zurück', async ({ seite: page }) => {
  await zaehle(page); await neu(page); await reich(page); const orte = ['zentrum', 'halle', 'basis', 'kontrolle', 'museum', 'labor', 'crew', 'auftraege'];
  for (let i = 0; i < 40; i++) { await page.evaluate((n) => { const a = window.__game.app; a.go(n, n === 'basis' ? { id: a.g.S.bases[0].id } : undefined); }, orte[i % orte.length]); await schritte(page, 2); expect(await lebend(page)).toBeLessThanOrEqual(6); }
});

test('B20: Auf der Karte im Cockpit steht kein Schild unter den Statuszeilen', async ({ seite: page }) => {
  await neu(page); await reich(page); await imAll(page); await schritte(page, 5); await insCockpit(page); await schritte(page, 12);
  const r = await page.evaluate(async () => { const { CHART } = await import('/js/ego/bridge.js'), k = window.__game.app.room.ego.bridge.chart; return { oben: CHART.kopf, unten: CHART.h - CHART.fuss, schilder: k.placed.map((q) => ({ s: q.label.s, y: q.y })) }; });
  expect(r.schilder.map((x) => x.s)).toEqual(expect.arrayContaining(['ERDE', 'Nest 1'])); for (const x of r.schilder) { expect(x.y - 4, x.s).toBeGreaterThanOrEqual(r.oben); expect(x.y + 4, x.s).toBeLessThanOrEqual(r.unten); }
});
