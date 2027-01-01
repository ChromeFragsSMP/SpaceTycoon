// Der Weg, den jede Partie nimmt, durch dieselben Knöpfe wie ein Mensch: bauen, fliegen, landen, abrechnen, sichern, laden, weiterspielen.
import { test, expect, oeffne, neu, schritte, bis, lage, knopf } from './spiel.js';

const S = async (page) => (await lage(page)).S;
const gut = async (page) => { const l = await lage(page); expect(l.zahlen).toEqual([]); expect(l.fehler).toBe(0); return l; };
/** Bergen und Abrechnung lesen */
const bergen = async (page) => { await schritte(page, 10); const vor = (await S(page)).money; await knopf(page, 'Bergen').click(); await expect(page.getByRole('dialog', { name: 'Willkommen zurück' })).toBeVisible(); const nach = (await S(page)).money; expect(nach).toBeGreaterThan(vor); return nach; };
const amBoden = () => { const f = window.__game.state.flug; return !!f && f.gelandet && !f.aufRampe && !f.auto; };

test('Neues Spiel: erster Hüpfer, Abrechnung, Neuladen, Weiterspielen', async ({ seite: page }) => {
  await oeffne(page); await schritte(page, 30); await knopf(page, 'Neues Spiel').click(); await page.locator('.grade button').filter({ hasText: 'Mittel' }).click(); await schritte(page, 60);
  await expect(page.locator('.konrad')).toContainText('KONRAD'); let s = await S(page); expect(s.money).toBe(26); expect(s.crew).toHaveLength(3);
  await knopf(page, 'Verstanden').click(); await knopf(page, 'Zur Montagehalle').click(); await schritte(page, 30); expect((await lage(page)).raum).toBe('halle');
  await knopf(page, 'Zur Startrampe').click(); await schritte(page, 10); let l = await gut(page); expect(l.flug.aufRampe).toBe(true); expect(l.S.money).toBeLessThan(26); const bezahlt = 26 - l.S.money;
  await knopf(page, 'KONRAD fliegt').click(); await bis(page, () => window.__game.state.flug.hoehe > 1000); await bis(page, amBoden);
  l = await gut(page); expect(l.S.done.alt1).toBeDefined(); expect(l.S.stats.starts).toBe(1); expect(l.flug.koerper).toBe('erde');
  const geld = await bergen(page); expect(geld).toBeGreaterThan(26 - bezahlt);
  await knopf(page, 'Zum Raumfahrtzentrum').click(); await schritte(page, 20); s = await S(page); expect(s.flight).toBeNull(); expect(s.crew.every((p) => p.at === 'erde')).toBe(true);
  await page.reload(); await page.waitForFunction(() => window.__game?.app.room); await schritte(page, 5); await knopf(page, 'Weiterspielen').click(); await page.waitForFunction(() => window.__game.app.g); await schritte(page, 20);
  const t = await S(page); expect(t.money).toBe(s.money); expect(t.fp).toBe(s.fp); expect(t.done).toEqual(s.done); expect(t.crew).toEqual(s.crew);
  await knopf(page, 'Montagehalle').click(); await schritte(page, 10); await knopf(page, 'Zur Startrampe').click(); await schritte(page, 5); expect((await gut(page)).flug.aufRampe).toBe(true);
});

test('Auftrag annehmen, Satellit aussetzen, Geld genau einmal buchen', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => { const g = window.__game.app.g, S = g.S; S.money = 200; S.tech = ['stufen', 'sonden', 'orbitaltechnik', 'messtechnik']; S.done = { alt1: 1, space: 1, orbit: 1 }; S.offers = [{ id: 'c900', kind: 'sat', icon: 'satellit', client: 'Prüfamt', title: 'Satellit um die Erde', text: 'Bitte einen.', body: 'erde', goal: { sat: 'erde' }, eur: 11, fp: 4, due: S.ut + 90 * 86400 }]; window.__game.app.go('auftraege'); });
  await schritte(page, 10); await knopf(page, 'Annehmen').click(); expect((await S(page)).contracts).toHaveLength(1);
  await page.evaluate(() => window.__game.app.go('halle', { preset: 'postbote' })); await schritte(page, 10);
  await knopf(page, 'Zur Startrampe').click(); await schritte(page, 5);
  expect((await lage(page)).raum, 'Rakete steht auf der Rampe').toBe('flug');
  await page.keyboard.press('Escape'); await page.evaluate(() => { const r = window.__game.app.room; const p = r.programs().find((x) => x.t === 'In die Umlaufbahn'); p.fn(); });
  await bis(page, () => { const f = window.__game.state.flug; return !f.auto && !f.aufRampe && f.hoehe > 40e3; }); await schritte(page, 30);
  const vor = await S(page); await knopf(page, 'Satellit aussetzen').click(); await schritte(page, 10); const nach = await S(page);
  expect(nach.sats).toHaveLength(1); expect(nach.contracts).toHaveLength(0); const etappe = await page.evaluate(async () => (await import('/js/data/story.js')).STORY_BY.sat.eur); expect(vor.done.sat).toBeUndefined(); expect(nach.money - vor.money).toBeCloseTo(11 + etappe, 2); await expect(page.getByRole('button', { name: 'Satellit aussetzen' })).toHaveCount(0);
  await gut(page);
});

test('Reise zum Mond mit KONRAD: hin, aussteigen, Probe, Flagge, sichern im Flug, heim', async ({ seite: page }) => {
  test.setTimeout(240000);
  await neu(page, { sandbox: true }); await page.evaluate(() => window.__game.app.go('halle', { preset: 'mondfalke' })); await schritte(page, 10); await knopf(page, 'Zur Startrampe').click(); await schritte(page, 10);
  // Reiseziel wählen, KONRAD rechnet vor
  await page.getByRole('dialog').getByRole('button', { name: /^Mond/ }).first().click(); await page.getByRole('button', { name: 'KONRAD sucht aus' }).click(); await page.getByRole('button', { name: 'Losfliegen' }).click({ timeout: 90000 }); await schritte(page, 5);
  await bis(page, () => window.__game.state.flug.koerper === 'erde' && window.__game.state.flug.hoehe > 60e3); await gut(page);
  // Mitten in der Reise neu laden: Der Flug geht dort weiter, wo er war
  const vor = await lage(page); await page.reload(); await page.waitForFunction(() => window.__game?.app.room); await page.evaluate(() => window.__game.app.play(JSON.parse(localStorage.getItem('space-tycoon.stand.sandbox')))); await schritte(page, 5);
  const da = await gut(page); expect(da.raum).toBe('flug'); expect(da.flug.koerper).toBe(vor.flug.koerper); expect(Math.abs(da.flug.treibstoff - vor.flug.treibstoff)).toBeLessThan(vor.flug.treibstoff * 0.02); expect(da.flug.crew).toEqual(vor.flug.crew);
  if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button').last().click(); await schritte(page, 5);
  await page.locator('.programme').getByRole('button', { name: /^Weiter / }).click(); await bis(page, () => { const f = window.__game.state.flug; return f.koerper === 'mond' && f.gelandet && !f.auto; }, null, { hoechstens: 60 * 2500 });
  await schritte(page, 10); await gut(page);
  await page.evaluate(() => { const r = window.__game.app.room; r.m.exit(r.f.craft.crew[0]); }); await schritte(page, 90); expect((await lage(page)).flug.zuFuss).toBe(true);
  await knopf(page, 'Flagge hissen').click(); await page.keyboard.down('KeyD'); await bis(page, () => window.__game.app.room.m.near(), null, { je: 2, hoechstens: 3000 }); await page.keyboard.up('KeyD'); await schritte(page, 12); await knopf(page, 'Aufheben').click(); await schritte(page, 60);
  await page.keyboard.down('KeyA'); await bis(page, () => { const m = window.__game.app.room.m; return Math.abs(m.gap()) < m.reach() - 1; }, null, { je: 2, hoechstens: 4000 }); await page.keyboard.up('KeyA'); await schritte(page, 12); await knopf(page, 'Einsteigen').click(); await schritte(page, 10);
  let l = await gut(page); expect(l.flug.proben).toHaveLength(1); expect(l.S.flags).toHaveLength(1); expect(l.S.done.mond).toBeDefined();
  await page.locator('.programme').getByRole('button', { name: /^Zurückfliegen/ }).click(); await bis(page, () => { const f = window.__game.state.flug; return f.koerper === 'erde' && f.gelandet && !f.auto; }, null, { hoechstens: 60 * 2500 });
  await schritte(page, 10); await knopf(page, 'Bergen').click(); await expect(page.getByRole('dialog', { name: 'Willkommen zurück' })).toBeVisible(); l = await gut(page); expect(l.S.stats.proben).toBe(1); expect(l.S.flight).toBeNull(); expect(l.S.crew.every((p) => p.at === 'erde')).toBe(true);
});
