// Vergleichsbilder je Ansicht und Zoomstufe. Sie liegen in tests/__screenshots__, die Umgebung steht in tests/README.md.
// Saat, Uhr und Bildzahl sind fest, darum ist jede Abweichung eine Änderung am Bild und kein Zufall. Neu aufnehmen: npm run bilder
import { test, expect, neu, schritte } from './spiel.js';
import { reich } from './staende.js';

const gehe = (page, name, arg) => page.evaluate(([n, a]) => { const A = window.__game.app, S = A.g.S; A.g.S.set.grafik = 'mittel'; A.go(n, a === 'basis' ? { id: S.bases[0].id } : typeof a === 'number' ? { ship: S.ships[a] } : a); }, [name, arg]);
/** Meldungen und Blasen hängen an der echten Uhr und gehören nicht zur Ansicht */
const ruhe = (page) => page.addStyleTag({ content: '.meldungen, .konrad, .banner, .tipp { display: none !important; }' });
const foto = async (page, name) => { await page.mouse.move(0, 0); await schritte(page, 1); await expect(page).toHaveScreenshot(name + '.png'); };
const bereit = async (page, name, arg, n = 60) => { await neu(page, { extra: '&modelle=0' }); await reich(page); await ruhe(page); await gehe(page, name, arg); await schritte(page, n); await page.waitForTimeout(250); };
/** Die Außenansicht wählt ihren Abstand selbst, je nach Höhe. Darum sind Höhen hier die Zoomstufen. */
const hoehe = async (page, h, k = 'mond') => { expect(await page.evaluate(([m, b]) => { const c = window.__game.app.room.f.craft, r = c.body.R + m, th = c.th; return window.__game.teleport(r * Math.cos(th), r * Math.sin(th), { koerper: b, vx: -0.1, vy: 0.1 }); }, [h, k])).toBe(true); await schritte(page, 150); };
const zoom = async (page, k) => { await page.mouse.move(520, 260); for (let i = 0; i < Math.abs(k); i++) await page.mouse.wheel(0, k > 0 ? -240 : 240); await schritte(page, 70); };

test('Titelbild', async ({ seite: page }) => { await neu(page, { extra: '&modelle=0' }); await ruhe(page); await page.evaluate(() => window.__game.app.leave()); await schritte(page, 40); await foto(page, 'titel'); });
for (const [name, arg] of [['zentrum'], ['halle', { preset: 'mondfalke' }], ['labor'], ['auftraege'], ['museum'], ['crew'], ['basis', 'basis']]) test(`Raum ${name}`, async ({ seite: page }) => { await bereit(page, name, arg); await foto(page, 'raum-' + name); });

test('Flug, Außenansicht am Boden, in 4 km und in 60 km Höhe', async ({ seite: page }) => { await bereit(page, 'flug', 1); await foto(page, 'flug-mond'); await hoehe(page, 4e3); await foto(page, 'flug-mond-4km'); await hoehe(page, 60e3); await foto(page, 'flug-mond-60km'); });
test('Flug, Außenansicht in der Umlaufbahn', async ({ seite: page }) => { await bereit(page, 'flug', 0); await foto(page, 'flug-umlauf'); });
test('Flug, Rakete auf der Startrampe', async ({ seite: page }) => { await bereit(page, 'halle', { preset: 'kiebitz' }); await page.evaluate(() => { window.__game.app.g.S.offers = []; window.__game.app.room.launch(); }); await page.waitForTimeout(100); await page.keyboard.press('Escape'); await schritte(page, 60); await page.waitForTimeout(250); await foto(page, 'flug-rampe'); });
test('Karte im Flug in drei Zoomstufen', async ({ seite: page }) => { await bereit(page, 'flug', 0); await page.keyboard.press('m'); await schritte(page, 60); await foto(page, 'karte'); await zoom(page, 4); await foto(page, 'karte-nah'); await zoom(page, -14); await foto(page, 'karte-fern'); });
// Die Bilder oben prüfen die Zeichnungen. Mit den Modellen aus Blender, wie sie ab Werk eingeschaltet sind, sieht manches anders aus.
const mitModellen = async (page, name, arg) => {
  await neu(page); await reich(page); await ruhe(page); await gehe(page, name, arg); await schritte(page, 60);
  await expect.poll(async () => { await schritte(page, 1); return page.evaluate(async () => { const a = await import('/js/render/atelier.js'); return a.aktiv() && a.ruhig(); }); }, { timeout: 25000 }).toBe(true); await schritte(page, 60);
};
for (const [bild, name, arg] of [['modelle-halle', 'halle', { preset: 'mondfalke' }], ['modelle-flug', 'flug', 1], ['modelle-basis', 'basis', 'basis']]) test(`Mit Blender-Modellen: ${bild}`, async ({ seite: page }) => { await mitModellen(page, name, arg); await foto(page, bild); });
test('Kontrollzentrum: Erde und Sonnensystem', async ({ seite: page }) => { await bereit(page, 'kontrolle'); await foto(page, 'kontrolle-erde'); await page.getByRole('button', { name: 'Sonnensystem' }).click(); await schritte(page, 90); await foto(page, 'kontrolle-sonne'); });
test('Einstellungen, alle fünf Seiten', async ({ seite: page }) => {
  await bereit(page, 'zentrum'); await page.evaluate(() => window.__game.app.settings()); await page.waitForTimeout(250);
  for (const t of ['Spiel', 'Tasten', 'Begriffe', 'Über']) { await page.getByRole('tab', { name: t, exact: true }).click(); await expect(page.locator('.fenster')).toHaveScreenshot(`einstellungen-${t.toLowerCase().replace('ü', 'ue')}.png`); }
  await page.getByRole('tab', { name: 'Spielstand' }).click(); await expect(page.locator('.fenster')).toHaveScreenshot('einstellungen-spielstand.png', { mask: [page.locator('textarea')] });
});
test('Cockpit in der Umlaufbahn, weit und nah', async ({ seite: page }) => {
  test.setTimeout(200000); await bereit(page, 'flug', 0); expect(await page.evaluate(() => window.__game.toggleMode())).toBe('cockpit'); await schritte(page, 12); await foto(page, 'cockpit-umlauf');
  await page.evaluate(() => { const L = window.__game.app.room.ego.cockpit.look; L.wantFov = L.fov = 30; L.wantYaw = L.yaw = 0; L.wantPitch = L.pitch = -0.35; L.idle = 0; }); await schritte(page, 6); await foto(page, 'cockpit-armaturen');
});
test('Cockpit auf dem Mond', async ({ seite: page }) => {
  test.setTimeout(200000); await bereit(page, 'flug', 1); expect(await page.evaluate(() => window.__game.toggleMode())).toBe('cockpit'); await schritte(page, 12); await foto(page, 'cockpit-mond');
});
