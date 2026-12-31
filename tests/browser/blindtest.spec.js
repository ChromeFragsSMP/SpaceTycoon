// Funde der Blindtester (playtest-reports/summary-runde1.md, Runde 2026-12-31), soweit sie die Bedienung betreffen. Die Regeln prüft ../blindtest.test.js.
import { test, expect, neu, schritte, bis, lage, knopf } from './spiel.js';

const rampe = async (page, preset = 'huepfer') => { await page.evaluate((id) => window.__game.app.go('halle', { preset: id }), preset); await schritte(page, 5); await knopf(page, 'Zur Startrampe').click(); await schritte(page, 5); if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape'); await schritte(page, 2); };
const umlauf = (page) => page.evaluate(() => window.__game.teleport(window.__game.app.room.f.craft.body.R + 90e3, 0));

test('P03: Die Taste P macht den Schirm scharf, auch wenn der rote Knopf gerade dasselbe täte', async ({ seite: page }) => {
  await neu(page); await rampe(page); const chute = () => page.evaluate(() => window.__game.app.room.f.craft.chutes.map((p) => p.chute));
  await page.keyboard.press('p'); expect(await chute()).toEqual([0]); expect(await page.evaluate(() => window.__game.app.room.note.text)).toContain('Am Boden');
  await page.evaluate(() => window.__game.setAutopilot(true)); await bis(page, () => window.__game.state.flug.hoehe > 3000); await page.evaluate(() => { const r = window.__game.app.room; r.handOver(); r.f.ctl.throttle = 0; }); await schritte(page, 5);
  expect(await chute()).toEqual([0]); await page.keyboard.press('p'); expect((await chute())[0]).toBeGreaterThan(0);
});

test('P16: Die Taste 0 hält die Zeit auch beim Spaziergang an', async ({ seite: page }) => {
  await neu(page, { sandbox: true }); await rampe(page, 'mondfalke'); await page.evaluate(() => { const g = window.__game; g.teleport(0, 1000, { koerper: 'mond' }); const r = g.app.room; r.m.exit(r.m.f.craft.crew[0]); }); await schritte(page, 5);
  expect(await page.evaluate(() => { const r = window.__game.app.room; r.f.warp = 50; return !!r.m.walk; })).toBe(true); await page.keyboard.press('0'); expect(await page.evaluate(() => window.__game.app.room.f.warp)).toBe(1);
});

test('P10: „Manöver ausführen“ steht vom ersten Augenblick an da und tut ohne Werte nichts', async ({ seite: page }) => {
  await neu(page, { sandbox: true }); await rampe(page, 'kiebitz'); await umlauf(page); await schritte(page, 5);
  const liste = () => page.evaluate(() => window.__game.app.room.programs().filter((x) => x.t === 'Manöver ausführen').map((x) => [!!x.off, !!x.main]));
  expect(await liste()).toEqual([]); await page.evaluate(() => { const f = window.__game.app.room.f; f.node = { t: f.ut + 600, pro: 0, rad: 0 }; }); expect(await liste()).toEqual([[true, false]]);
  await page.evaluate(() => { const r = window.__game.app.room; r.programs().find((x) => x.t === 'Manöver ausführen').fn(); }); expect(await page.evaluate(() => !!window.__game.app.room.f.auto)).toBe(false);
  await page.evaluate(() => { window.__game.app.room.f.node.pro = 20; }); expect(await liste()).toEqual([[false, true]]);
});

test('P11, P18: Ein Doppelklick auf „Zur Startrampe“ startet nicht gleich die Rakete', async ({ seite: page }) => {
  await neu(page, { sandbox: true }); await page.evaluate(() => window.__game.app.go('halle', { preset: 'huepfer' })); await schritte(page, 10);
  const b = await knopf(page, 'Zur Startrampe').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  // Ein fremder Knopf erscheint nach dem ersten Klick genau unter der Maus
  await page.evaluate(([px, py]) => { window.fremd = 0; document.addEventListener('click', () => { if (document.querySelector('#fremd')) return; const k = document.createElement('button'); k.id = 'fremd'; k.textContent = 'Zündung'; k.style.cssText = `position:fixed;z-index:999;left:${px - 60}px;top:${py - 30}px;width:120px;height:60px`; k.onclick = () => { window.fremd++; }; document.body.append(k); }); }, [x, y]);
  await page.mouse.dblclick(x, y); await schritte(page, 5); expect((await lage(page)).raum).toBe('flug'); expect(await page.evaluate(() => window.fremd)).toBe(0); expect((await lage(page)).flug.aufRampe).toBe(true);
  await page.waitForTimeout(700); await page.mouse.click(x, y); expect(await page.evaluate(() => window.fremd), 'ein eigener Klick danach zählt').toBe(1);
});

test('P12: „Kundschaft anrufen“ zahlt beim Doppelklick einmal, Plus und Minus bleiben schnell', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => { const g = window.__game.app.g; g.S.money = 200; g.S.done = { alt1: 1, space: 1, orbit: 1 }; window.__game.app.go('auftraege'); }); await schritte(page, 10);
  const geld = () => page.evaluate(() => window.__game.app.g.S.money), k = page.locator('button[data-einmal]').filter({ visible: true }).first(); await expect(k).toContainText('Kundschaft'); const vor = await geld(); await k.click(); const preis = vor - await geld(); expect(preis).toBeGreaterThan(0);
  await page.waitForTimeout(700); const mitte = await geld(); await k.dblclick(); expect(mitte - await geld()).toBeCloseTo(preis, 5);
  await page.evaluate(() => { window.zahl = 0; const b = document.createElement('button'); b.id = 'plus'; b.textContent = '+'; b.style.cssText = 'position:fixed;z-index:999;left:300px;top:300px;width:60px;height:60px'; b.onclick = () => { window.zahl++; }; document.body.append(b); });
  await page.mouse.click(330, 330, { clickCount: 1 }); await page.mouse.dblclick(330, 330); expect(await page.evaluate(() => window.zahl)).toBe(3);
});

test('P07: Erfolgsbanner und Meldungen liegen nicht über KONRADs Sprechblase', async ({ seite: page }) => {
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page); await rampe(page);
    await page.evaluate(async () => { const { toast } = await import('/js/ui/dom.js'); const a = window.__game.app; a.konrad.say('Das ist eine Ansage von einiger Länge, damit die Blase auch wirklich zwei Zeilen hat und Platz braucht.'); a.g.emit('etappe', (await import('/js/data/story.js')).STORY_BY.alt1); toast('Orden „Handarbeit“: Ohne Bordrechner auf einem fremden Himmelskörper gelandet', 'gut'); });
    // Auf dem Telefon wartet der Banner, bis KONRAD ausgeredet hat: Zusammen verdecken beide die Rakete (P40)
    if (w > 700) await page.locator('.banner').waitFor(); await page.waitForTimeout(700); const r = await page.evaluate(() => ['.konrad', '.banner', '.meldungen > *'].map((s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; }));
    expect(r[0], 'Blase').not.toBeNull(); if (w > 700) expect(r[1], 'Banner').not.toBeNull(); else expect(r[1], 'Banner wartet').toBeNull(); const drauf = (a, b) => !!a && !!b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
    expect(drauf(r[0], r[1]), `Banner über Blase bei ${w}: ${JSON.stringify(r)}`).toBe(false); expect(drauf(r[0], r[2]), `Meldung über Blase bei ${w}: ${JSON.stringify(r)}`).toBe(false); expect(drauf(r[1], r[2]), `Meldung über Banner bei ${w}: ${JSON.stringify(r)}`).toBe(false);
    if (w <= 700) { await page.evaluate(() => window.__game.app.konrad.clear()); await expect(page.locator('.banner')).toBeVisible(); }
  }
});

test('P09: Wer das Landen wählt, erfährt, dass der Satellit zu Hause bleibt', async ({ seite: page }) => {
  await neu(page, { sandbox: true }); await page.evaluate(() => window.__game.app.go('halle')); await schritte(page, 10); await knopf(page, 'KONRAD baut').click(); const d = page.getByRole('dialog');
  await d.getByRole('button', { name: /^Mond/ }).first().click(); await d.getByRole('button', { name: /Satellit/ }).first().click(); await d.getByRole('button', { name: /Landen/ }).first().click(); await expect(d.locator('.wahlhinweis')).toContainText('Der Satellit fliegt nun nicht mit');
});

test('P04: Das Thermometer wird nur an der Stufe empfohlen, die am Ziel ankommt', async ({ seite: page }) => {
  await neu(page, { sandbox: true }); await page.evaluate(() => window.__game.app.go('halle', { preset: 'mondfalke' })); await schritte(page, 10);
  const r = await page.evaluate(async () => { const A = await import('/js/game/assembly.js'), h = window.__game.app.room, L = A.lander(h.rows), y = Math.min(...[...L].map((i) => h.rows[i][2])); const m = h.places([['thermo', 0, 0, false]], true); return { n: m.length, err: m.err, tief: m.filter((q) => q.best && (q.y ?? q.rows?.at(-1)[2]) < y).length }; });
  expect(r.n).toBeGreaterThan(0); expect(r.tief).toBe(0);
});

test('P20: Das Einstellungsfenster behält beim Blättern seine Größe', async ({ seite: page }) => {
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page); await page.evaluate(async () => { const m = await import('/js/ui/settings.js'); (m.openSettings ?? m.settings ?? Object.values(m)[0])(window.__game.app); });
    const d = page.locator('.einstellungen'), maße = []; for (const t of ['Spiel', 'Spielstand', 'Tasten', 'Über']) { await d.getByRole('tab', { name: t, exact: false }).or(d.locator('.hellreiter button', { hasText: t })).first().click(); await page.waitForTimeout(250); const b = await d.boundingBox(); maße.push([Math.round(b.y), Math.round(b.height)].join()); }
    expect(new Set(maße).size, maße.join(' | ')).toBe(1); await page.reload(); await page.waitForFunction(() => window.__game?.app.room);
  }
});

test('P06: Reicht der Treibstoff nicht, nennt KONRAD Bedarf und Vorrat statt des Rests eines einzelnen Manövers', async ({ seite: page }) => {
  await neu(page, { sandbox: true }); await rampe(page, 'kiebitz'); await page.evaluate(async () => { const { BODIES } = await import('/js/data/bodies.js'); window.__game.app.room.check({ b: BODIES.mars }); });
  const d = page.getByRole('dialog', { name: 'Der Treibstoff reicht nicht' }); await expect(d).toBeVisible({ timeout: 60000 }); const t = await d.innerText(); expect(t).not.toMatch(/fehlen/);
  const [, need, have] = t.match(/Nötig sind rund ([\d.]+) m\/s, in den Tanks stecken ([\d.]+)/).map((x) => +x.replace('.', '')); expect(need).toBeGreaterThan(have);
});
