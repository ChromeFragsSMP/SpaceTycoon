// Dauerlauf: wandert durch alle Räume und misst dabei den Speicher. Zeigt Lecks, die eine kurze Messung nicht sieht.
//   node tools/dauerlauf.mjs [--stand .|<commit>] [--min 5] [--wechsel 50] [--aus datei.json]
// Speicher wird jede halbe Minute nach erzwungenem Aufräumen gelesen. Danach folgen die Moduswechsel zwischen Außensicht und Cockpit mit einer Zählung der Grafikobjekte.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { CHROM, gehe, oeffne, stand } from './ansichten.mjs';

const arg = process.argv.slice(2), nimm = (n, v) => { const i = arg.indexOf('--' + n); return i < 0 ? v : arg[i + 1]; }, S = await stand(nimm('stand', '.'), +nimm('port', 8190)), browser = await chromium.launch({ args: CHROM }), MB = (x) => +(x / 1048576).toFixed(2), erg = { speicher: [], wechsel: [] };
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, locale: 'de-DE' }), cdp = await page.context().newCDPSession(page), fehler = []; page.on('pageerror', (e) => fehler.push(e.message)); await cdp.send('HeapProfiler.enable'); await cdp.send('Performance.enable');
  const lies = async () => { await cdp.send('HeapProfiler.collectGarbage'); const { metrics } = await cdp.send('Performance.getMetrics'), m = Object.fromEntries(metrics.map((x) => [x.name, x.value])); return { mb: MB(m.JSHeapUsedSize), knoten: m.Nodes, horcher: m.JSEventListeners }; };
  await oeffne(page, S.url, { grafik: nimm('grafik', 'mittel') }); const runde = ['zentrum', 'halle', 'basis', 'kontrolle', 'rampe', 'karte', 'flug-mond', 'museum', 'labor', 'auftraege', 'crew', 'sonnensystem', 'flug-umlauf']; for (const n of runde) { await gehe(page, n); await page.waitForTimeout(400); }
  const t0 = Date.now(), ende = t0 + nimm('min', 5) * 60000; let naechste = 0, i = 0; while (Date.now() < ende) { await gehe(page, runde[i++ % runde.length]); await page.waitForTimeout(2000); if (Date.now() - t0 >= naechste) { const r = { s: Math.round((Date.now() - t0) / 1000), raeume: i, ...(await lies()) }; erg.speicher.push(r); console.log(`${String(r.s).padStart(4)} s  ${r.mb} MB  ${r.knoten} Knoten  ${r.horcher} Horcher  ${i} Raumwechsel`); naechste += 30000; } }
  const a = erg.speicher[0], b = erg.speicher.at(-1); console.log(`Wachstum über ${b.s - a.s} s: ${((b.mb / a.mb - 1) * 100).toFixed(1)} %`);
  const N = +nimm('wechsel', 50); if (N) { await gehe(page, 'cockpit-umlauf'); const zahl = () => page.evaluate(async () => { const C = window.__game.app.room.ego.cockpit, i = C.renderer.info; return { netze: i.memory.geometries, texturen: i.memory.textures, programme: i.programs.length }; });
    for (let k = 0; k <= N; k++) { if (k) { await page.evaluate(() => window.__game.toggleMode()); await page.waitForTimeout(60); await page.evaluate(() => window.__game.toggleMode()); await page.waitForTimeout(250); } if (k % 10 === 0) { const r = { k, ...(await zahl().catch(() => ({}))), ...(await lies()) }; erg.wechsel.push(r); console.log(`Wechsel ${k}:`, JSON.stringify(r)); } } }
  if (fehler.length) console.log('Fehler:', [...new Set(fehler)]);
} finally { await browser.close(); S.zu(); if (nimm('aus')) writeFileSync(nimm('aus'), JSON.stringify(erg, null, 1)); }
