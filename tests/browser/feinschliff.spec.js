// Schönheitsfehler aus dem Blindtest (playtest-reports/summary-runde1.md, P21 bis P26)
import { test, expect, neu, schritte, knopf } from './spiel.js';

const halle = async (page, preset) => { await page.evaluate((id) => window.__game.app.go('halle', { preset: id }), preset); await schritte(page, 5); };
const rampe = async (page, preset = 'huepfer') => { await halle(page, preset); await knopf(page, 'Zur Startrampe').click(); await schritte(page, 5); if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape'); await page.evaluate(() => window.__game.app.konrad.clear()); await schritte(page, 2); };
const kasten = (page, s) => page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && r.width ? { l: r.left, r: r.right, t: r.top, b: r.bottom } : null; }, s);
const drauf = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;

test('P21, P26: Schilder im Zentrum zählen richtig, das Museum Stücke statt Sorten', async ({ seite: page }) => {
  await neu(page); const schild = async (o) => { await page.evaluate((x) => { const A = window.__game.app; Object.assign(A.g.S, x); A.go('zentrum'); }, o); await schritte(page, 5); return page.locator('.zentrum').innerText(); };
  let t = await schild({ coll: { 'mond.regolith': { n: 1, ut: 0 } }, contracts: [], offers: [{ id: 'x', title: 'x' }] }); expect(t).toContain('1 Probe, 0 Fundstücke'); expect(t).toMatch(/1 Angebot(?!e)/);
  t = await schild({ coll: { 'mond.regolith': { n: 11, ut: 0 } } }); expect(t).toContain('11 Proben');
});

test('P22: Im Cockpit liegen Warnlampe und KONRADs Zeile nicht aufeinander', async ({ seite: page }) => {
  for (const [w, h] of [[1280, 720], [820, 1180]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page); await rampe(page); await page.evaluate(() => { const G = window.__game, R = G.app.room.f.craft.body.R; G.teleport(R + 46e3, 0, { vx: -220, vy: 0 }); }); await schritte(page, 5);
    await page.evaluate(() => window.__game.toggleMode()); await page.evaluate(() => window.__game.app.room.say('Sie haben das Steuer. Ich sehe solange aus dem Fenster.', 'normal', 60)); await schritte(page, 14); await page.waitForTimeout(200);
    const lampe = await kasten(page, '.lampen span'), funk = await kasten(page, '.egofunk'); expect(lampe, 'Lampe').not.toBeNull(); expect(funk, 'Funk').not.toBeNull();
    for (const s of ['.egofunk', '.egomodus', '.egoziel']) expect(drauf(lampe, await kasten(page, s)), `Lampe über ${s} bei ${w}`).toBe(false);
  }
});

test('P23: Jeder Name im Labor bleibt in seinem Kästchen', async ({ seite: page }) => {
  for (const [w, h] of [[1280, 720], [1100, 720], [1920, 1080], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page, { sandbox: false }); await page.evaluate(() => window.__game.app.go('labor')); await schritte(page, 5);
    const raus = await page.evaluate(() => [...document.querySelectorAll('.technik')].filter((b) => { const r = document.createRange(); r.selectNodeContents(b.querySelector('b')); return r.getBoundingClientRect().right > b.getBoundingClientRect().right - 2; }).map((b) => b.getAttribute('aria-label'))); expect(raus, `Breite ${w}`).toEqual([]);
  }
});

test('P24: Der Hinweis zum Fallschirm nennt am Telefon keine Leertaste', async ({ seite: page }) => {
  for (const [w, h, taste] of [[390, 844, false], [1280, 720, true]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page, { hilfe: true }); await rampe(page); await page.evaluate(() => window.__game.app.room.guide('flug')); const k = page.locator('.konrad'); await expect(k).toContainText('der rote Knopf'); expect(/Leertaste/.test(await k.innerText())).toBe(taste);
  }
});

test('P25: Der Kartenhinweis verdeckt keine Knöpfe und geht mit der Karte', async ({ seite: page }) => {
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page, { hilfe: true }); await rampe(page); await page.evaluate(() => window.__game.app.room.toggleMap()); await schritte(page, 3); await expect(page.locator('.konrad')).toContainText('setzt dort ein Manöver'); await page.waitForTimeout(400);
    expect(drauf(await kasten(page, '.konrad'), await kasten(page, '.kartennavi')), `Breite ${w}`).toBe(false); await page.evaluate(() => window.__game.app.room.toggleMap()); await expect(page.locator('.konrad')).toHaveCount(0);
  }
});

test('P26: Ausweise, Preise und Höhen sagen, was stimmt', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => { const g = window.__game.app.g; g.S.money = 200; g.hire(); }); await halle(page, 'huepfer'); await expect(page.locator('.teil em').first()).toContainText('Mio.');
  await rampe(page); const name = await page.evaluate(() => { const G = window.__game, r = G.app.room, c = r.f.craft, id = c.crew[0]; r.m.left = 'mond'; G.teleport(0, 1000, { koerper: 'mond' }); return G.app.g.person(id).name; });
  await page.evaluate(() => { const G = window.__game; G.app.room.m.leave(); G.app.g.live = null; G.app.go('crew'); }); await schritte(page, 5);
  const karte = page.locator('.ausweis').filter({ hasText: name }); await expect(karte).toContainText('„Hüpfer“, auf dem Mond'); expect(await page.locator('.ausweis header span:last-child').allInnerTexts()).toEqual(['Nr. 001', 'Nr. 002', 'Nr. 003', 'Nr. 004'].map((x) => expect.stringMatching(new RegExp(x, 'i'))));
});

test('P26: In Bodennähe steht der Scheitel nie unter dem Tiefpunkt', async ({ seite: page }) => {
  await neu(page, { sandbox: true }); await rampe(page, 'kiebitz'); const r = await page.evaluate(async () => {
    const { BODIES } = await import('/js/data/bodies.js'), G = window.__game, R = G.app.room, b = BODIES.mond, l = [], m = (t) => { const [, z, e] = /([\d.,]+)\s*(km|m)$/.exec(t) ?? []; return z ? +z.replace('.', '').replace(',', '.') * (e === 'km' ? 1000 : 1) : null; };
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28, d = b.R + 10500; G.teleport(d * Math.cos(a), d * Math.sin(a), { koerper: 'mond' }); R.refresh(true); l.push([m(R.rAp.textContent), m(R.rPe.textContent), R.rAp.textContent, R.rPe.textContent]); } return l; });
  expect(r.filter(([, p]) => p !== null).length).toBeGreaterThan(5); expect(r.filter(([a, p]) => p !== null && a < p)).toEqual([]);
});
