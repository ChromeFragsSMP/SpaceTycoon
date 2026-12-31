// Funde der zweiten Blindrunde (playtest-reports/summary.md, P35 bis P49)
import { test, expect, neu, schritte, bis, knopf } from './spiel.js';
import { reich } from './staende.js';

const rampe = async (page, preset = 'huepfer') => { await page.evaluate((id) => window.__game.app.go('halle', { preset: id }), preset); await schritte(page, 5); await page.evaluate(() => window.__game.app.room.launchBtn.click()); await schritte(page, 5); };
const zu = async (page) => { if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape'); await page.evaluate(() => window.__game.app.konrad.clear()); await schritte(page, 2); };
const eigen = async (page, rows) => { await page.evaluate((r) => { const A = window.__game.app; A.go('halle', { preset: 'huepfer' }); A.room.rows = r; A.room.changed(); }, rows); await schritte(page, 5); };
const kasten = (page, s) => page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && r.width ? { l: r.left, r: r.right, t: r.top, b: r.bottom } : null; }, s);
const drauf = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
const feldDv = (page) => page.locator('.messwerte > div').filter({ hasText: 'Reserve' }).locator('b');
/** Der „Hüpfer“ ohne seinen Fallschirm */
const ohneSchirm = (page) => page.evaluate(async () => { const { PRESETS } = await import('/js/data/presets.js'), { PARTS } = await import('/js/data/parts.js'); return PRESETS.find((p) => p.id === 'huepfer').rows.filter((r) => !PARTS[r[0]].chute); });

test('P35: Die Reserve steht im Flug als Zahl da, außen dieselbe wie in der Rechnung', async ({ seite: page }) => {
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page); await rampe(page); await zu(page); const feld = feldDv(page); await expect(feld).toHaveText(/^[\d.]+ m\/s$/);
    const v = await page.evaluate(() => Math.round(window.__game.app.room.dv.dv)), zahl = async () => +(await feld.innerText()).replace(/\D/g, ''); expect(await zahl()).toBe(v); await page.evaluate(() => window.__game.app.room.stage()); await schritte(page, 400); const n = await zahl(); expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(v);
  }
  // Auch fünf Stellen bleiben im Feld
  for (const [w, h] of [[1280, 720], [1100, 700], [1024, 768], [844, 390], [390, 844]]) { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => { const R = window.__game.app.room; R.dv = { ...R.dv, dv: 15047 }; R.refresh(); }); await expect(feldDv(page)).toHaveText('15.047 m/s'); const q = await page.evaluate(() => { const e = window.__game.app.room.rDv, r = document.createRange(); r.selectNodeContents(e); return { text: r.getBoundingClientRect().right, feld: e.closest('.messwerte > div').getBoundingClientRect().right }; }); expect(q.text, `Reserve bei ${w}`).toBeLessThanOrEqual(q.feld - 1); }
});

test('P36: Volles Schiff, der Stein bleibt liegen und das Spiel sagt es', async ({ seite: page }) => {
  await neu(page); await reich(page); await schritte(page, 5); await page.evaluate(async () => { const A = window.__game.app, { rocksNear } = await import('/js/game/rocks.js'); A.go('flug', { ship: A.g.S.ships.find((s) => s.name === 'Mondfalke 3') }); const m = A.room.m, c = m.f.craft; c.samples = Array(6).fill('mond.mondstaub'); const w = m.exit(c.crew[0]), r = rocksNear(w.body, w.th, 400, A.g.S.taken?.mond).filter((x) => !x.wet)[0]; w.th = r.th; }); await schritte(page, 30);
  await page.keyboard.press('e'); await expect(page.locator('.meldungen')).toContainText('Das Schiff fasst nur 6 Proben'); expect(await page.evaluate(() => window.__game.app.room.m.walk.pack.length)).toBe(0);
});

test.describe('Telefon mit Finger', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('P37: Doppeltipp auf „Zur Startrampe“ verstellt den Kurs nicht', async ({ seite: page }) => {
    await neu(page); await page.evaluate(() => window.__game.app.go('halle', { preset: 'huepfer' })); await schritte(page, 5); await page.getByRole('tab', { name: 'Daten' }).or(page.getByRole('button', { name: 'Daten' })).first().click(); await schritte(page, 3); await zu(page);
    const b = await page.evaluate(() => { const r = window.__game.app.room.launchBtn.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); await page.touchscreen.tap(b.x, b.y); await page.touchscreen.tap(b.x, b.y); await schritte(page, 5);
    expect(await page.evaluate(() => window.__game.app.name)).toBe('flug'); expect(await page.evaluate(() => window.__game.app.room.f.ctl.sas)).not.toBe('ziel');
    // Danach gehorcht der Kompass wieder
    await page.waitForTimeout(600); await zu(page); const k = await kasten(page, '.rose'); await page.touchscreen.tap(k.r - 25, (k.t + k.b) / 2); expect(await page.evaluate(() => window.__game.app.room.f.ctl.sas)).toBe('ziel');
  });
  test('P45: Nach der Landung sind alle Knöpfe ganz zu sehen', async ({ seite: page }) => {
    await neu(page); await rampe(page); await zu(page); await page.evaluate(() => { const R = window.__game.app.room, c = R.f.craft; c.placeOn(c.body, c.landed.th + 0.002); R.m.left = 'erde'; }); await schritte(page, 10);
    const r = await page.evaluate(() => [...document.querySelectorAll('.taten button')].map((b) => { const q = b.getBoundingClientRect(); return [b.textContent, q.left >= 0 && q.right <= innerWidth && q.top > 0]; })); expect(r.map((x) => x[0]).join()).toContain('Aussteigen'); expect(r.filter((x) => !x[1])).toEqual([]);
  });
});

test('P38: Ohne Fallschirm verspricht KONRAD keine Landung am Schirm', async ({ seite: page }) => {
  await neu(page); await eigen(page, await ohneSchirm(page)); await page.evaluate(() => window.__game.app.room.launchBtn.click()); await schritte(page, 5); await zu(page);
  await expect(page.locator('.bordrechner')).toContainText('kein Fallschirm an Bord'); await expect(page.locator('.bordrechner')).not.toContainText('am Schirm zurück');
  await page.evaluate(() => { const G = window.__game, E = G.app.room.f.craft.body.R; G.teleport(E + 9000, 0, { vx: 60, vy: 0 }); G.app.room.m.left = 'erde'; }); await schritte(page, 5); await expect(page.getByRole('button', { name: /Am Schirm landen/ })).toHaveCount(0);
  await knopf(page, 'Keine Landung möglich').click(); await schritte(page, 3); expect(await page.evaluate(() => ({ auto: window.__game.app.room.f.auto, text: window.__game.app.room.note.text }))).toMatchObject({ auto: null, text: expect.stringContaining('Ohne Fallschirm') });
  await rampe(page); await zu(page); await page.evaluate(() => { const G = window.__game, E = G.app.room.f.craft.body.R; G.teleport(E + 9000, 0, { vx: 60, vy: 0 }); G.app.room.m.left = 'erde'; }); await schritte(page, 5); await expect(knopf(page, 'Am Schirm landen')).toBeVisible();
});

test('P39: Im Lager steht jeder Preis auf seiner eigenen Karte', async ({ seite: page }) => {
  for (const [w, h] of [[1280, 720], [1100, 700], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page); await page.evaluate(() => window.__game.app.go('halle', { preset: 'huepfer' })); await schritte(page, 5);
    for (const g of ['Tanks', 'Antrieb', 'Struktur', 'Landung', 'Nutzlast']) {
      await page.locator('.gruppen button').filter({ hasText: g }).click(); await schritte(page, 2);
      const raus = await page.evaluate(() => { const rand = document.querySelector('.teile').getBoundingClientRect().right; return [...document.querySelectorAll('.teil')].filter((t) => { const k = t.getBoundingClientRect(); return k.right > rand + 1 || [...t.querySelectorAll('b, small, em, svg')].some((e) => { const q = e.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e); const x = r.getBoundingClientRect(); return q.bottom > k.bottom + 1 || x.width && (x.right > k.right + 1 || x.left < k.left - 1); }); }).map((t) => t.textContent); }); expect(raus, `${g} bei ${w}`).toEqual([]);
    }
  }
});

test('P40: Der Glückwunsch liegt weder auf der Rakete noch auf „KONRAD baut“', async ({ seite: page }) => {
  await neu(page, { hilfe: true }); await reich(page, { hilfe: true }); await schritte(page, 5); const gruss = async () => { await page.evaluate(() => { const A = window.__game.app; A.pending.length = 0; A.bannerEl?.remove(); A.bannerEl = null; A.banner({ title: 'Etappe geschafft: Ein kleiner Schritt', text: 'Der Staub hat sich gelegt.', eur: 35, fp: 26 }); }); await expect(page.locator('.banner')).toBeVisible(); await schritte(page, 5); await page.waitForTimeout(500); return kasten(page, '.banner'); };
  for (const [w, h] of [[390, 844], [1024, 768], [1100, 700], [1920, 1080], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => { const A = window.__game.app; A.go('halle', { preset: 'huepfer' }); A.konrad.clear(); }); await schritte(page, 5); const b = await gruss(), k = await page.evaluate(() => { const r = [...document.querySelectorAll('button')].find((x) => /KONRAD baut/.test(x.textContent)).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }); expect(drauf(b, k), `KONRAD baut bei ${w}`).toBe(false); if (w > 700) for (const s of ['.pult', '.palette']) expect(drauf(b, await kasten(page, s)), s).toBe(false);
  }
  await page.evaluate(() => { const A = window.__game.app; A.go('flug', { ship: A.g.S.ships.find((s) => s.name === 'Mondfalke 3') }); A.konrad.clear(); A.konrad.say(['Wir stehen auf dem Mond. Ich gratuliere, in aller Form.', 'Aussteigen, Steine sammeln, Flagge hissen. Bunte Steine sind seltener. Den Heimweg trete ich erst an, wenn Sie „Zurückfliegen“ drücken.']); }); await schritte(page, 10);
  const f = await gruss(); expect(f.l, 'rechts neben der Rakete').toBeGreaterThan(640 + 120); expect(drauf(f, await kasten(page, '.konrad.imflug'))).toBe(false); expect(f.r).toBeLessThanOrEqual(1280);
  // Auf dem Tablet ist neben der Rakete kein Platz: Der Banner wartet, bis KONRAD ausgeredet hat, und steht dann über ihr
  await page.setViewportSize({ width: 1024, height: 768 }); await page.evaluate(() => { const A = window.__game.app; A.bannerEl?.remove(); A.bannerEl = null; A.banner({ title: 'Etappe geschafft', text: 'Staub.', eur: 35, fp: 26 }); }); await page.waitForTimeout(900); await expect(page.locator('.banner')).toHaveCount(0); await page.evaluate(() => window.__game.app.konrad.clear()); await expect(page.locator('.banner')).toBeVisible(); await page.waitForTimeout(500); expect((await kasten(page, '.banner')).b).toBeLessThan(768 * 0.32);
});

test('P41: Im Labor wechselt die Auswahl nur auf Wunsch', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => { const A = window.__game.app; A.g.S.fp = 200; A.go('labor'); A.room.select('stufen', false); }); await schritte(page, 5); await knopf(page, 'Erforschen für').click(); await page.waitForTimeout(2000); await schritte(page, 5);
  const da = await page.evaluate(() => window.__game.app.g.S.tech.length); await expect(page.locator('.aktenfuss')).not.toContainText('Erforschen für'); await page.locator('.aktenfuss button').click(); await schritte(page, 5); expect(await page.evaluate(() => window.__game.app.g.S.tech.length)).toBe(da); expect(await page.evaluate(() => window.__game.app.name)).toBe('halle');
  await page.evaluate(() => { const A = window.__game.app; A.go('labor', { way: ['basisbau'] }); }); await page.waitForTimeout(500); await schritte(page, 3); const erst = await page.evaluate(() => window.__game.app.room.cur); await knopf(page, 'Erforschen für').click(); await knopf(page, 'Ansehen').click(); await schritte(page, 3); await expect(page.locator('.aktenfuss')).toContainText(/Erforschen für|Es fehlen/); expect(await page.evaluate(() => window.__game.app.room.cur)).not.toBe(erst);
});

test('P42: Verbrauch und Angebot stehen in der richtigen Reihenfolge', async ({ seite: page }) => {
  await neu(page); await reich(page); await schritte(page, 5); await page.evaluate(() => window.__game.app.go('kontrolle', { page: 'basen' })); await schritte(page, 5); await page.getByRole('tab', { name: /Basen/ }).click(); await schritte(page, 3); await page.getByRole('button', { name: /Heimweh/ }).first().click(); await schritte(page, 3);
  const [use, gen] = await page.evaluate(async () => { const { report } = await import('/js/game/base.js'), S = window.__game.app.g.S, r = report(S, S.bases[0]); return [Math.round(r.use), Math.round(r.gen)]; }); expect(use).not.toBe(gen); await expect(page.locator('.kontrolle')).toContainText(`Strom: ${use} von ${gen} kW verbraucht`);
});

test('P43, P44: „Entwurf sichern“ gehorcht Eingabetaste und Escape', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => window.__game.app.go('halle', { preset: 'huepfer' })); await schritte(page, 5); const auf = async () => { await knopf(page, 'Entwurf sichern').click(); await expect(page.getByRole('dialog')).toBeVisible(); await expect(page.getByRole('dialog').locator('input')).toBeFocused(); };
  await auf(); await page.keyboard.type('Abc'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await expect(page.getByRole('dialog')).toHaveCount(0); expect(await page.evaluate(() => window.__game.app.g.S.designs.map((d) => d.name))).toEqual(['Abc']);
  await auf(); await page.keyboard.press('Escape'); await page.waitForTimeout(300); await expect(page.getByRole('dialog')).toHaveCount(0); expect(await page.evaluate(() => [window.__game.app.name, window.__game.app.g.S.designs.length])).toEqual(['halle', 1]);
});

test('P46: Die Zeitrafferknöpfe bleiben, wo sie sind', async ({ seite: page }) => {
  await neu(page); await rampe(page); await zu(page); const ort = () => page.evaluate(() => [...document.querySelectorAll('.fwarp button')].map((b) => Math.round(b.getBoundingClientRect().left))), a = await ort();
  for (const [h, v] of [[5e3, 100], [7e4, 0]]) { await page.evaluate(([x, y]) => { const G = window.__game, E = G.app.room.f.craft.body.R; G.teleport(E + x, 0, { koerper: 'erde', vx: y, vy: 0 }); G.app.room.m.left = 'erde'; }, [h, v]); await schritte(page, 30); expect(await ort(), `in ${h} m`).toEqual(a); }
  await page.evaluate(() => { const R = window.__game.app.room; R.ePlace.textContent = 'Unterwegs im Sonnensystem'; R.eClock.textContent = '312T 14:20:09'; R.eWarp.textContent = '×100.000'; }); expect(await ort()).toEqual(a);
});

test('P47: Kein grüner Haken für eine Rakete, die nicht abhebt', async ({ seite: page }) => {
  await neu(page, { sandbox: true }); await eigen(page, await page.evaluate(async () => { const { PRESETS } = await import('/js/data/presets.js'), { PARTS } = await import('/js/data/parts.js'), a = PARTS.foehn, z = PARTS.zephir; return PRESETS.find((p) => p.id === 'huepfer').rows.map((r) => (r[0] === 'foehn' ? ['zephir', r[1] + (a.w - z.w) / 2, r[2] + a.h - z.h, ...r.slice(3)] : [...r])); })); const t = await page.evaluate(() => { const R = window.__game.app.room; return { schub: R.an.stages[0]?.twr0, ja: document.querySelectorAll('.etappen .ja').length, alle: document.querySelectorAll('.etappen li').length }; }); expect(t.schub).toBeLessThan(1); expect(t.alle).toBeGreaterThan(0); expect(t.ja).toBe(0);
  await page.evaluate(() => window.__game.app.go('halle', { preset: 'kiebitz' })); await schritte(page, 5); expect(await page.evaluate(() => document.querySelectorAll('.etappen .ja').length)).toBeGreaterThan(0);
});

test('P48: Nach dem Absturz nennen Fenster und Anzeige dasselbe Tempo', async ({ seite: page }) => {
  await neu(page); await eigen(page, await ohneSchirm(page)); await page.evaluate(() => window.__game.app.room.launchBtn.click()); await schritte(page, 5); await zu(page); await page.evaluate(() => { const G = window.__game, E = G.app.room.f.craft.body.R; G.teleport(E + 1500, 0, { vx: -120, vy: 40 }); G.app.room.m.left = 'erde'; }); await bis(page, () => window.__game.app.room.f.over, null, { je: 20 }); await schritte(page, 5);
  const tempo = (await page.locator('.messwerte > div').filter({ hasText: 'Tempo' }).locator('b').innerText()).replace(/\D/g, ''); await page.waitForTimeout(2600); await schritte(page, 5); const d = page.getByRole('dialog'); await expect(d).toContainText('Aufprall mit'); expect(/Aufprall mit (\d+) m\/s/.exec(await d.innerText())[1]).toBe(tempo); expect(+tempo).toBeGreaterThan(100);
});

test('P49: Neuladen beim Spaziergang: Die Person steht noch dort', async ({ seite: page }) => {
  await neu(page); await reich(page); await schritte(page, 5); await page.evaluate(() => { const A = window.__game.app; A.go('flug', { ship: A.g.S.ships.find((s) => s.name === 'Mondfalke 3') }); const m = A.room.m, w = m.exit(m.f.craft.crew[0]); w.th += 25 / w.body.R; w.pack.push('mond.kreep'); }); await schritte(page, 5);
  await page.evaluate(() => window.__game.app.g.save()); await page.reload(); await page.waitForFunction(() => window.__game?.app.room); await knopf(page, 'Weiterspielen').click(); await schritte(page, 10); await expect(page.locator('.konsole.zufuss')).toBeVisible();
  const e = await page.evaluate(() => { const m = window.__game.app.room.m; return { weg: Math.abs(m.gap()), beutel: m.walk.pack, schiff: m.f.craft.samples.length }; }); expect(e.weg).toBeGreaterThan(20); expect(e.beutel).toEqual(['mond.kreep']); expect(e.schiff).toBe(1); await page.keyboard.down('d'); await schritte(page, 60); await page.keyboard.up('d'); expect(await page.evaluate(() => Math.abs(window.__game.app.room.m.gap()))).toBeGreaterThan(e.weg);
});
