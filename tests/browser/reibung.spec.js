// Reibungspunkte aus dem Blindtest (playtest-reports/summary-runde1.md, P27 bis P34)
import { test, expect, neu, schritte, bis, knopf } from './spiel.js';
import { reich } from './staende.js';

const rampe = async (page, preset = 'huepfer') => { await page.evaluate((id) => window.__game.app.go('halle', { preset: id }), preset); await schritte(page, 5); await knopf(page, 'Zur Startrampe').click(); await schritte(page, 5); };
const zu = async (page) => { if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape'); await page.evaluate(() => window.__game.app.konrad.clear()); await schritte(page, 2); };
/** Schiff auf eine Kreisbahn setzen, wahlweise mit leeren Tanks */
const kreis = async (page, k, h, leer) => { await page.evaluate(([b, hoch, aus]) => { const G = window.__game, R = G.app.room, c = R.f.craft, q = R.m.g && c.body; G.teleport(1e7, 0, { koerper: b, vx: 0, vy: 1 }); const B = R.f.craft.body, r = B.R + hoch; G.teleport(r, 0, { koerper: b, vx: 0, vy: Math.sqrt(B.mu / r) }); R.m.left = 'erde'; if (aus) for (const p of R.f.craft.live) if (p.fuel) p.fuel = 0; void q; }, [k, h, leer]); await schritte(page, 200); };
const funk = (page) => page.evaluate(() => window.__game.app.room.note?.text ?? '');

test('P27: Ohne Treibstoff im All ruft man den Rettungsdienst vom Schiff aus', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => { window.__game.app.g.S.money = 60; }); await rampe(page); await zu(page); await kreis(page, 'erde', 120e3, true);
  await expect(knopf(page, 'Rettungsdienst rufen')).toBeVisible(); await expect(page.getByRole('button', { name: /Zur Erde zurück/ })).toHaveCount(0);
  const vor = await page.evaluate(() => { const g = window.__game.app.g; return { geld: g.S.money, preis: g.rescueCost({ crew: window.__game.app.room.f.craft.crew, body: 'erde' }) }; }); expect(vor.preis).toBeGreaterThan(0);
  await knopf(page, 'Rettungsdienst rufen').click(); const d = page.getByRole('dialog', { name: /Rettungsdienst/ }); await expect(d).toContainText('verloren'); await d.getByRole('button', { name: 'Abholen lassen' }).click(); await schritte(page, 10);
  const nach = await page.evaluate(() => { const g = window.__game.app.g; return { geld: g.S.money, schiffe: g.S.ships.length, wo: g.S.crew.map((p) => p.at), raum: window.__game.app.name }; });
  expect(nach.geld).toBeCloseTo(vor.geld - vor.preis, 1); expect(nach.schiffe).toBe(0); expect(nach.wo).toContain('erholung'); expect(nach.wo).not.toContain('flug'); expect(nach.raum).not.toBe('flug');
});
test('P27: Mit genug Treibstoff bleibt der Heimflug das Angebot, ohne Geld wartet das Schiff', async ({ seite: page }) => {
  await neu(page); await rampe(page, 'kiebitz').catch(() => {}); await page.evaluate(() => { const g = window.__game.app.g; g.S.money = 1; }); if (await page.evaluate(() => window.__game.app.name) !== 'flug') { await rampe(page); } await zu(page);
  await kreis(page, 'erde', 120e3, false); await expect(knopf(page, 'Zur Erde zurück')).toBeVisible(); await expect(page.getByRole('button', { name: /Rettungsdienst/ })).toHaveCount(0);
  await kreis(page, 'erde', 120e3, true); await page.evaluate(() => { window.__game.app.g.S.money = 1; }); await knopf(page, 'Rettungsdienst rufen').click(); expect(await funk(page)).toContain('nicht in der Kasse'); await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('P27: Eine eigene Station in der Nähe füllt keinen Tank, und Unbemanntes lässt sich aufgeben', async ({ seite: page }) => {
  await neu(page); await reich(page); await schritte(page, 5); await rampe(page); await zu(page); await kreis(page, 'erde', 120e3, true); await expect(knopf(page, 'Rettungsdienst rufen')).toBeVisible(); await expect(page.getByRole('button', { name: /Zur Erde zurück/ })).toHaveCount(0);
  await reich(page); await schritte(page, 5); await rampe(page, 'postbote'); await zu(page); await kreis(page, 'erde', 120e3, true); const n = await page.evaluate(() => window.__game.app.g.S.ships.length);
  await expect(page.getByRole('button', { name: /Zur Erde zurück/ })).toHaveCount(0); await knopf(page, 'Fahrzeug aufgeben').click(); await expect(page.getByRole('dialog')).toContainText('verloren'); await page.getByRole('dialog').getByRole('button', { name: 'Aufgeben' }).click(); await schritte(page, 5); expect(await page.evaluate(() => window.__game.app.g.S.ships.length)).toBe(n);
});

test('P28: Auf der Rampe steht die Erdumlaufbahn als erstes Ziel', async ({ seite: page }) => {
  await neu(page); await reich(page); await schritte(page, 5); await rampe(page, 'postbote'); if (!await page.getByRole('dialog').count()) await page.evaluate(() => window.__game.app.room.travel()); const d = page.getByRole('dialog'); await expect(d).toBeVisible();
  await expect(d.locator('.ziel').first()).toContainText('Erdumlaufbahn'); await expect(d).toContainText('Rot nicht einmal dafür'); await d.locator('.ziel').first().click(); await schritte(page, 400);
  expect(await page.evaluate(() => window.__game.app.room.f.auto?.name)).toBe('Umlaufbahn');
});

test('P29: Der Preis eines nicht erfüllten Auftrags steht dabei und wird abgebucht', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => { const g = window.__game.app.g; g.S.done.alt1 = 1; if (!g.S.offers.length) g.refreshOffers?.(true); window.__game.app.go('auftraege'); }); await schritte(page, 5);
  await expect(page.locator('.pfand').first()).toContainText('sonst −'); await knopf(page, 'Annehmen').click(); const soll = await page.evaluate(() => { const g = window.__game.app.g; return [g.S.money, g.S.contracts[0].eur]; });
  await knopf(page, 'Zurückgeben').click(); await expect(page.getByRole('dialog')).toContainText('Entschädigung'); await page.getByRole('dialog').getByRole('button', { name: 'Zurückgeben' }).click();
  expect(await page.evaluate(() => window.__game.app.g.S.money)).toBeCloseTo(soll[0] - Math.max(0.1, Math.round(soll[1]) / 10), 0); expect(await page.evaluate(() => window.__game.app.g.S.contracts.length)).toBe(0);
});

test('P30: Jede Taste bekommt eine Antwort, auch wenn gerade nichts geht', async ({ seite: page }) => {
  await neu(page); await rampe(page); await zu(page); const taste = async (t) => { await page.evaluate(() => { window.__game.app.room.note = null; }); await page.keyboard.press(t); return funk(page); };
  expect(await taste('f')).toContain('Rampe'); expect(await taste('g')).toContain('zu Fuß');
  await page.evaluate(() => window.__game.teleport(6.2e5 + 9e4, 0, { vx: 0, vy: 2300 })); await schritte(page, 5); expect(await taste('f')).toContain('nach der Landung'); expect(await taste('r')).toContain('Rover');
  await reich(page); await schritte(page, 5); await page.evaluate(() => { const A = window.__game.app; A.go('flug', { ship: A.g.S.ships.find((s) => s.name === 'Mondfalke 3') }); }); await schritte(page, 20); await zu(page); await page.keyboard.press('f'); await schritte(page, 20);
  const d = page.getByRole('dialog'); if (await d.count()) await d.locator('.mensch').first().click(); await schritte(page, 10); expect(await page.evaluate(() => !!window.__game.app.room.m.walk)).toBe(true);
  expect(await taste('r')).toContain('kein Rover'); await page.evaluate(() => { const w = window.__game.app.room.m.walk; w.th += 40 / w.body.R; }); await schritte(page, 5); expect(await taste('f')).toMatch(/näher heran.*weiter links/);
});

test('P31: Fachwörter sind erklärt, in den Einstellungen und auf Tipp an der Anzeige', async ({ seite: page }) => {
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page); await knopf(page, 'Einstellungen').click(); const d = page.getByRole('dialog'); await d.getByRole('tab', { name: 'Begriffe' }).click();
    for (const t of ['Δv', 'FP', 'Scheitel', 'Schub 1,7×', 'Grün, Gelb, Rot', 'Goldener Pfeil']) await expect(d, t).toContainText(t);
    expect(await d.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `Breite ${w}`).toBe(true); expect(await d.getByRole('tab').evaluateAll((l) => l.every((b) => b.getBoundingClientRect().right <= innerWidth && b.scrollWidth <= b.clientWidth + 1)), `Reiter ${w}`).toBe(true); await page.keyboard.press('Escape');
  }
  await rampe(page); await zu(page); await page.locator('.messwerte > div').filter({ hasText: 'Reserve' }).click(); expect(await funk(page)).toContain('Delta v');
});

test('P32: Was zu Hause steht, wird im Kontrollzentrum geborgen statt gerettet', async ({ seite: page }) => {
  await neu(page); await rampe(page); await zu(page); await page.evaluate(() => { const R = window.__game.app.room, c = R.f.craft; c.placeOn(c.body, c.landed.th + 0.05); R.m.left = 'erde'; }); await schritte(page, 10);
  await expect(knopf(page, 'Bergen, +')).toBeVisible(); const w = await knopf(page, 'Bergen, +').innerText();
  await page.evaluate(() => { const A = window.__game.app; A.room.m.leave(); A.go('kontrolle', { page: 'schiffe' }); }); await schritte(page, 5); if (!await page.getByRole('button', { name: /^Bergen/ }).count()) { await page.getByRole('tab', { name: /Schiffe/ }).click(); await schritte(page, 3); await page.locator('.zeilenkopf, .eintrag button, .posten button').first().click().catch(() => {}); await schritte(page, 3); }
  const b = knopf(page, 'Bergen, +'); await expect(b).toBeVisible(); expect((await b.innerText()).trim()).toBe(w.replace('↵', '').trim()); await expect(page.getByRole('button', { name: /Rettungsdienst/ })).toHaveCount(0);
  const vor = await page.evaluate(() => window.__game.app.g.S.money); await b.click(); await schritte(page, 5); await expect(page.getByRole('dialog', { name: 'Willkommen zurück' })).toBeVisible();
  const nach = await page.evaluate(() => { const g = window.__game.app.g; return { geld: g.S.money, schiffe: g.S.ships.length, wo: g.S.crew.filter((p) => p.at === 'flug').length }; }); expect(nach.geld).toBeGreaterThan(vor + 1); expect(nach.schiffe).toBe(0); expect(nach.wo).toBe(0);
});

test('P33: Was die Fähigkeiten bewirken, steht sichtbar im Quartier und in der Halle', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => window.__game.app.go('crew')); await schritte(page, 5); await expect(page.locator('.faehigkeiten')).toContainText('Handsteuerung'); await expect(page.locator('.kopfzeile')).toContainText('Gehälter');
  await page.evaluate(() => window.__game.app.go('halle', { preset: 'huepfer' })); await schritte(page, 5); await expect(page.locator('.faehigkeiten')).toContainText('Forschungspunkte');
});

test('P34: Am offenen Schirm lässt sich bis zum Boden vorspulen', async ({ seite: page }) => {
  await neu(page); await rampe(page); await zu(page); await page.evaluate(() => { const G = window.__game, R = G.app.room, E = R.f.craft.body.R; G.teleport(E + 6000, 0, { vx: -90, vy: 0 }); R.m.left = 'erde'; for (const p of R.f.craft.chutes) p.chute = 1; }); await schritte(page, 240, { nurRechnen: true }); await schritte(page, 10);
  const h0 = await page.evaluate(() => window.__game.app.room.f.craft.agl); expect(h0).toBeGreaterThan(260); await knopf(page, 'Vorspulen bis zum Boden').click(); const n = await bis(page, () => !!window.__game.app.room.f.craft?.landed, null, { hoechstens: 60 * 40, je: 30 }); expect(n, 'Bilder bis zum Boden').toBeLessThan(60 * 35);
  const e = await page.evaluate(() => ({ unten: !!window.__game.app.room.f.craft?.landed, teile: window.__game.app.room.f.craft?.live.length, vorbei: window.__game.app.room.f.over })); expect(e.unten).toBe(true); expect(e.vorbei).toBeFalsy(); expect(e.teile).toBeGreaterThan(1);
});
test('P34: Auf dem Telefon gehört der größte Teil des Bildschirms der Karte', async ({ seite: page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await neu(page); await rampe(page); await zu(page); await kreis(page, 'erde', 120e3, false); const vorher = await page.evaluate(() => document.querySelector('.bordrechner').classList.contains('zu'));
  await page.evaluate(() => window.__game.app.room.toggleMap()); await schritte(page, 5); const frei = await page.evaluate(() => { const o = document.querySelector('.fleiste').getBoundingClientRect().bottom, u = document.querySelector('.funten').getBoundingClientRect().top; return (u - o) / innerHeight; }); expect(frei).toBeGreaterThan(0.55);
  await page.evaluate(() => window.__game.app.room.toggleMap()); await schritte(page, 5); expect(await page.evaluate(() => document.querySelector('.bordrechner').classList.contains('zu'))).toBe(vorher); await expect(page.locator('.rose')).toBeVisible();
});
