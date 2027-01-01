// Reibungspunkte der zweiten Blindrunde (playtest-reports/summary.md, P55 bis P66)
import { test, expect, neu, schritte, knopf } from './spiel.js';
import { reich } from './staende.js';

const halle = async (page, arg = { preset: 'huepfer' }) => { await page.evaluate((a) => window.__game.app.go('halle', a), arg); await schritte(page, 5); };
const rampe = async (page, preset = 'huepfer') => { await halle(page, { preset }); await page.evaluate(() => window.__game.app.room.launchBtn.click()); await schritte(page, 5); };
const kasten = (page, s) => page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && r.width ? { l: r.left, r: r.right, t: r.top, b: r.bottom } : null; }, s);

test('P55: Warnungen sind ohne Rollen zu sehen, und die Tafel sagt, dass unten mehr steht', async ({ seite: page }) => {
  await neu(page); await halle(page); await page.evaluate(() => { const R = window.__game.app.room; R.rows = R.rows.filter((r) => r[0] !== 'schirm'); R.changed(); }); await schritte(page, 5);
  const d = await kasten(page, '.daten'), w = await page.locator('.maengel li').filter({ hasText: 'Kein Fallschirm' }).boundingBox(); expect(w.y + w.height).toBeLessThan(d.b - 28); const mehr = page.locator('.tiefer'); await expect(mehr).not.toHaveClass(/weg/); const m = await mehr.boundingBox(); expect(m.y + m.height).toBeLessThanOrEqual(d.b + 1);
  await page.evaluate(() => { const e = document.querySelector('.daten'); e.scrollTop = e.scrollHeight; }); await expect(mehr).toHaveClass(/weg/); await expect(knopf(page, 'Probeflug rechnen')).toBeInViewport();
});

test('P58: KONRADs erste Hinweise lassen frei, wovon sie sprechen', async ({ seite: page }) => {
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await neu(page, { hilfe: true }); await halle(page); await expect(page.locator('.konrad')).toContainText('Hüpfer'); await page.waitForTimeout(400); await schritte(page, 5);
    const spitze = await page.evaluate(() => { const R = window.__game.app.room, v = R.view(), r = R.cv.getBoundingClientRect(); return r.top + v.y0 - (R.v.box.y1 - R.v.box.y0) * v.s; }); expect((await kasten(page, '.konrad .blase')).b, `Halle bei ${w}`).toBeLessThanOrEqual(spitze + 2);
    await page.evaluate(() => { window.__game.app.konrad.clear(); window.__game.app.room.launchBtn.click(); }); await schritte(page, 60); await expect(page.locator('.konrad')).toBeVisible(); await page.waitForTimeout(400); await schritte(page, 90);
    const f = await page.evaluate(() => { const R = window.__game.app.room, V = R.view, c = R.f.craft, d = devicePixelRatio, H = (c.box.y1 - c.box.y0) * 0.5, r = R.scene.getBoundingClientRect(); return { x: r.left + V.view.ax / (V.view.w / r.width), oben: r.top + (V.view.ay - V.fo.h * V.view.z / 2) / (V.view.h / r.height), unten: r.top + (V.view.ay + V.fo.h * V.view.z / 2) / (V.view.h / r.height), d, H }; }), b = await kasten(page, '.konrad .blase'); expect(b.r < f.x || b.b <= f.oben + 4, `Rampe bei ${w}: ${JSON.stringify([b, f])}`).toBe(true); if (w < 700) expect(f.unten).toBeLessThanOrEqual((await kasten(page, '.bordrechner')).t + 4);
    await page.evaluate(() => { const A = window.__game.app; A.konrad.clear(); A.room.toggleMap(true); }); await schritte(page, 30); const k = await page.evaluate(() => { const M = window.__game.app.room.map, r = M.cv.getBoundingClientRect(); return { x: r.left + M.cx0() * r.width / M.w, y: r.top + M.cy0() * r.height / M.h, R: 6371e3 / 20 * M.z * r.width / M.w }; }), kb = await kasten(page, '.konrad .blase'); expect(kb).not.toBeNull(); expect(kb.r <= k.x - k.R || kb.b <= k.y - k.R, `Karte bei ${w}: ${JSON.stringify([kb, k])}`).toBe(true);
  }
});

test('P60: Fachwörter sind in der Montagehalle erklärt', async ({ seite: page }) => {
  await neu(page); await halle(page); await expect(page.locator('.werte')).toContainText('Tempovorrat Δv'); await page.locator('.gruppen button').filter({ hasText: 'Antrieb' }).click(); await expect(page.locator('.kachelhilfe')).toContainText('Sparsamkeit');
  await knopf(page, 'Was heißt Δv').click(); const d = page.getByRole('dialog'); for (const t of ['Δv', 'kN', 'Isp', 'Schub 1,7×', 'Goldener Pfeil']) await expect(d).toContainText(t); await page.keyboard.press('Escape'); await rampe(page); await page.evaluate(() => window.__game.app.room.menu()); await knopf(page, 'Begriffe und Zeichen').click(); await expect(page.getByRole('dialog').last()).toContainText('Grün mit Kreuz');
});

test('P59: Im Cockpit steht dabei, dass A hier nicht dreht', async ({ seite: page }) => { await neu(page); await rampe(page); await page.evaluate(() => window.__game.app.konrad.clear()); await knopf(page, 'Cockpit').click(); await expect(page.locator('.egohilfe')).toContainText('A schaltet hier den Autopiloten', { timeout: 60000 }); });

test('P61, P66: Flugdauer steht vor der Reise da; Grün passt auch für Schiffe, die am Ziel bleiben', async ({ seite: page }) => {
  test.setTimeout(240000); await neu(page); await reich(page); await schritte(page, 5); const ziel = async (preset) => { await rampe(page, preset); if (!(await page.locator('.ziel').count())) await page.evaluate(() => window.__game.app.room.travel()); await schritte(page, 3); };
  await ziel('packesel'); await expect(page.getByRole('dialog')).toContainText('Dieses Schiff bleibt am Ziel'); await page.keyboard.press('Escape'); await ziel('mondfalke'); await expect(page.getByRole('dialog')).toContainText('Hin- und Rückweg'); await page.locator('.ziel').filter({ hasText: 'Mond der Erde' }).first().click(); await page.getByRole('button', { name: 'KONRAD sucht aus' }).click();
  await expect(async () => { await schritte(page, 5); await expect(page.getByRole('dialog')).toContainText(/Der Flug dauert rund \d+ (Stunden|Tage), Ankunft an Tag \d+; der Rückweg/, { timeout: 200 }); }).toPass({ timeout: 90000 });
});

test('P62: Die Etappe nennt den Preis und bietet KONRADs Entwurf daneben an', async ({ seite: page }) => {
  await neu(page); await page.evaluate(() => { const A = window.__game.app, S = A.g.S; for (const k of ['alt1', 'space', 'orbit']) S.done[k] = 1; S.tech = ['stufen', 'sonden']; A.go('zentrum'); }); await schritte(page, 5); await expect(knopf(page, '„Postbote“ bauen, 7,1 Mio. €')).toBeVisible(); await page.getByRole('button', { name: 'KONRAD baut' }).click(); const d = page.getByRole('dialog'); await expect(d).toContainText('Nennen Sie mir Ziel');
  for (const t of ['Erdumlaufbahn', 'Unbemannt', 'Satellit']) await expect(d.getByRole('button', { name: t, exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('P63: Das Labor sagt vor dem Kauf, wo Eis liegt', async ({ seite: page }) => {
  await neu(page); await reich(page); await page.evaluate(() => { const A = window.__game.app; A.go('labor', { show: 'eisabbau' }); }); await expect(page.locator('.akte')).toContainText('auf dem Mond etwa am Südpol'); await expect(page.locator('.akte')).toContainText(/Kein Eis gibt es bei „Heimweh“/);
});

test('P64: Die Nachtseite des Mondes hebt sich vom Himmel ab', async ({ seite: page }) => {
  await neu(page); await reich(page); await schritte(page, 5); await page.evaluate(async () => { const { sunAngle } = await import('/js/render/scene.js'), A = window.__game.app; A.go('flug', { ship: A.g.S.ships.find((s) => s.name === 'Mondfalke 3') }); const c = A.room.f.craft, r = c.body.R + 10500, v = Math.sqrt(c.body.mu / r), a = [...Array(72).keys()].map((i) => i / 72 * 6.283).sort((x, y) => Math.sin(sunAngle(c.body, x, A.room.f.ut)) - Math.sin(sunAngle(c.body, y, A.room.f.ut)))[0]; window.__game.teleport(r * Math.cos(a), r * Math.sin(a), { koerper: 'mond', vx: -v * Math.sin(a), vy: v * Math.cos(a) }); }); await schritte(page, 60);
  const b = await page.screenshot(), hell = await page.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const m = (px, py) => { const d = x.getImageData(px, py, 60, 14).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += (d[k] + d[k + 1] + d[k + 2]) / 3; return s / (d.length / 4); }; return { mond: m(600, 508), himmel: m(600, 150) }; }, 'data:image/png;base64,' + b.toString('base64')); expect(hell.mond, JSON.stringify(hell)).toBeGreaterThan(hell.himmel + 20);
});

test.describe('Telefon', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('P65: Nach dem Anbauen bleibt die Karte offen, der nächste Tipp baut weiter', async ({ seite: page }) => {
    await neu(page, { sandbox: true }); await halle(page, { preset: 'kiebitz' }); const n = () => page.evaluate(() => window.__game.app.room.rows.length), a = await n(); await page.locator('.gruppen button').filter({ hasText: 'Tanks' }).click(); await page.locator('.teil').filter({ hasText: 'Tank M-2' }).click(); const b = knopf(page, 'An die empfohlene Stelle'); await b.click(); await schritte(page, 3); expect(await n()).toBe(a + 1); await expect(b).toBeVisible(); await b.click(); await schritte(page, 3); expect(await n()).toBe(a + 2);
  });
});

test('P65, P66: Leerer Tisch und Beschriftungen', async ({ seite: page }) => {
  await neu(page); await expect(page.locator('.schild').filter({ hasText: 'Startrampe' })).toContainText('Rakete prüfen, starten'); await halle(page); await page.evaluate(() => { const R = window.__game.app.room; R.clear(); }); await page.getByRole('button', { name: 'Entwurf sichern' }).click(); await expect(page.locator('.meldungen')).toContainText('zu sichern gibt es nichts');
  await reich(page); await schritte(page, 5); await page.evaluate(() => { const A = window.__game.app; A.go('flug', { ship: A.g.S.ships.find((s) => s.name === 'Mondfalke 3') }); A.room.m.measure(); }); await expect(page.locator('.meldungen')).toContainText(/Forschungspunkte \(.*Bordbericht \d/); await page.evaluate(() => { const m = window.__game.app.room.m, w = m.exit(m.f.craft.crew[0]); w.pack.push('mond.kreep'); }); await schritte(page, 10); await expect(knopf(page, 'Proben verstauen')).toBeVisible();
});
