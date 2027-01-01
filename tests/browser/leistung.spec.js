// Leistung ohne Preis: Aufgehobene Bilder müssen Punkt für Punkt den frisch gemalten gleichen, und das Cockpit bleibt unter seinem Budget an Zeichenaufrufen.
// Warum und mit welchen Zahlen, steht in PERFORMANCE.md.
import { test, expect, neu, schritte, lage } from './spiel.js';
import { reich } from './staende.js';

const fertig = async (page) => { for (let i = 0; i < 100; i++) { await schritte(page, 2); if (await page.evaluate(async () => { const a = await import('/js/render/atelier.js'); return !a.aktiv() || a.ruhig(); })) return; await page.waitForTimeout(100); } throw new Error('Das Fotostudio wird nicht fertig'); };
/** Malt dieselben Augenblicke einmal aus dem Speicher und einmal von Grund auf. Liefert, wie oft der Speicher half und wie viele Werte abweichen. */
const vergleiche = (page, { zeiten = 10, hover = null } = {}) => page.evaluate(async ([N, h]) => {
  const at = await import('/js/render/atelier.js'), R = window.__game.app.room, V = R.view, c = V.c, W = c.canvas.width, H = c.canvas.height, zeit = (i) => (i * 7919 % 997) * 0.37 + i * 0.13, kopie = document.createElement('canvas'), k2 = kopie.getContext('2d', { willReadFrequently: true }); kopie.width = W; kopie.height = H; k2.globalCompositeOperation = 'copy'; V.hover = h;
  const bild = (t, frisch) => { V.t = t; if (frisch) { V.bild = ''; V.gemalt = null; V.fest = false; } V.frame(0, R.rows); k2.drawImage(c.canvas, 0, 0); return k2.getImageData(0, 0, W, H).data; };
  for (let r = 0; r < 3; r++) { for (let i = 0; i < N; i++) { V.t = zeit(i); V.frame(0, R.rows); } for (let i = 0; i < 400 && at.aktiv() && !at.ruhig(); i++) await new Promise((q) => setTimeout(q, 50)); }
  let anders = 0, weit = 0, auf = 0; bild(1); bild(1); bild(2);
  for (let i = 0; i < N; i++) {
    const t = zeit(i), a = bild(t); if (V.gemalt || V.fest || (V.fertig?.[0] && V.fertig[1])) auf++; const q = bild(t, true); bild(t); bild(t);
    for (let k = 0; k < a.length; k++) if (a[k] !== q[k]) { const A = k | 3, e = k === A ? Math.abs(a[k] - q[k]) : Math.abs(a[k] * a[A] - q[k] * q[A]) / 255; if (e >= 0.5) { anders++; weit = Math.max(weit, Math.round(e)); } }
  } return { anders, weit, auf };
}, [zeiten, hover]);

const HIN = {
  zentrum: (page) => page.evaluate(() => window.__game.app.go('zentrum')),
  basis: (page) => page.evaluate(() => window.__game.app.go('basis', { id: window.__game.app.g.S.bases[0].id })),
  titel: (page) => page.evaluate(() => window.__game.app.leave()),
};
for (const [name, hin] of Object.entries(HIN)) test(`Aufgehobenes Bild gleicht dem frisch gemalten: ${name}`, async ({ seite: page }) => {
  test.setTimeout(180000); await neu(page); await reich(page); await page.evaluate(() => { const a = window.__game.app; a.g.S.set.grafik = 'hoch'; a.modelle('hoch'); }); await hin(page); await fertig(page);
  const r = await vergleiche(page); expect(r).toEqual({ anders: 0, weit: 0, auf: 10 });
  if (name === 'zentrum') for (const haus of ['halle', 'flug', 'kontrolle']) expect(await vergleiche(page, { zeiten: 3, hover: haus }), haus).toEqual({ anders: 0, weit: 0, auf: 3 }); // Unter dem Zeiger leuchtet das Haus
  expect((await lage(page)).fehler).toBe(0);
});

test('Cockpit: unter 100 Zeichenaufrufe, auch wenn der Schatten neu entsteht', async ({ seite: page }) => {
  test.setTimeout(180000); await neu(page); await reich(page); await page.evaluate(() => { const a = window.__game.app; a.g.S.set.grafik = 'hoch'; a.modelle('hoch'); a.go('flug', { ship: a.g.S.ships[0] }); }); await schritte(page, 5); expect(await page.evaluate(() => window.__game.toggleMode())).toBe('cockpit');
  const r = await page.evaluate(() => { const C = window.__game.app.room.ego.cockpit; C.pace.step = () => C.tier; const l = []; for (let i = 0; i < 4; i++) { C.shadowT = i % 2 ? 9 : 0; window.__game.stepFrames(1); l.push(C.renderer.info.render.calls); } return { ohne: l[2], mit: l[3], netz: !!C.umriss, doppelt: (() => { let n = 0; C.scene.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; })() }; });
  expect(r.netz).toBe(true); expect(r.doppelt).toBeLessThan(20); expect(r.mit).toBeGreaterThan(r.ohne); expect(r.mit, JSON.stringify(r)).toBeLessThan(100);
});

test('Schattennetz wirft denselben Schatten wie die einzelnen Teile', async ({ seite: page }) => {
  test.setTimeout(180000); await neu(page); await reich(page); await page.evaluate(() => { const a = window.__game.app; a.g.S.set.grafik = 'hoch'; a.modelle('hoch'); a.go('flug', { ship: a.g.S.ships[1] }); }); await schritte(page, 5); expect(await page.evaluate(() => window.__game.toggleMode())).toBe('cockpit');
  const n = await page.evaluate(() => {
    const C = window.__game.app.room.ego.cockpit, R = C.renderer, gl = R.getContext(), teile = []; C.pace.step = () => C.tier; window.__game.stepFrames(2); C.room.traverse((o) => { if (o.isMesh && !o.castShadow && o.material !== C.mats.glass && o !== C.room.userData.lampen && o.matrixWorld.elements.every((v, i) => v === (i % 5 === 0 ? 1 : 0))) teile.push(o); });
    const bild = () => { R.shadowMap.needsUpdate = true; R.setRenderTarget(null); R.render(C.scene, C.camera); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, p = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; };
    const vergleich = (a, b) => { let k = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) k++; return k; };
    const netz = bild(); C.umriss.castShadow = false; const ohne = bild(); for (const o of teile) o.castShadow = true; const einzeln = bild(); return { teile: teile.length, anders: vergleich(netz, einzeln), schatten: vergleich(netz, ohne) };
  });
  expect(n.teile).toBeGreaterThan(20); expect(n.schatten, 'Ohne das Netz müssten Schatten fehlen').toBeGreaterThan(500); expect(n.anders).toBe(0);
});
