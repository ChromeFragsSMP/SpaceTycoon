// Leistung je Ansicht messen und als JSON ablegen, damit sich zwei Stände vergleichen lassen.
//   node tools/messen.mjs [--stand .|<commit>] [--sek 10] [--nur zentrum,karte] [--aus datei.json] [--profil] [--zaehlen] [--grafik hoch] [--dpr 1]
// Ohne Grafikkarte zeichnet der Prozessor (SwiftShader): Dann sagen Bildrate und GPU-Zeit nichts über das Spiel, wohl aber Rechenzeit, Zeichenaufrufe, Aufräumpausen und Speicher.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { ANSICHTEN, CHROM, WURZEL, gehe, oeffne, ruhig, stand } from './ansichten.mjs';

const arg = process.argv.slice(2), nimm = (n, v) => { const i = arg.indexOf('--' + n); return i < 0 ? v : arg[i + 1]; }, hat = (n) => arg.includes('--' + n), sek = +nimm('sek', 10), port = +nimm('port', 8160), nur = nimm('nur', '').split(',').filter(Boolean), q = (l, p) => (l.length ? l[Math.min(l.length - 1, Math.floor(l.length * p))] : 0);
// Der Messstand kommt von außen dazu, damit auch ältere Stände mit demselben Maß gemessen werden.
const mess = readFileSync(WURZEL + '/js/messung.js', 'utf8').replace(/^export /gm, '');
const S = await stand(nimm('stand', '.'), port), browser = await chromium.launch({ args: CHROM }), ergebnis = { stand: nimm('stand', '.'), sek, ansichten: {} };
try {
  const page = await browser.newPage({ viewport: { width: +nimm('breite', 1280), height: +nimm('hoehe', 720) }, deviceScaleFactor: +nimm('dpr', 1) }), fehler = []; page.on('pageerror', (e) => fehler.push(e.message));
  await page.addInitScript(`{ const fertig = () => { ${mess}\n einrichten({ get room() { return window.spacetycoon?.room; }, get name() { return window.spacetycoon?.name; } }, { zaehlen: ${hat('zaehlen')} }); }; document.body ? fertig() : document.addEventListener('DOMContentLoaded', fertig); }`);
  await oeffne(page, S.url, { grafik: nimm('grafik', 'hoch') }); const cdp = await page.context().newCDPSession(page); ergebnis.renderer = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'keiner'; });
  for (const n of Object.keys(ANSICHTEN)) {
    if (nur.length && !nur.includes(n)) continue; const t0 = Date.now();
    await gehe(page, n); await ruhig(page); await page.waitForTimeout(1500); if (hat('laut')) console.log(n, 'bereit nach', ((Date.now() - t0) / 1000).toFixed(1), 's'); await page.evaluate(() => { globalThis.gc?.(); });
    // Aufräumpausen aus der Ablaufspur des Browsers, dieselbe Quelle wie im Reiter „Leistung“ der Entwicklerwerkzeuge
    const spur = []; const sammle = ({ value }) => spur.push(...value); cdp.on('Tracing.dataCollected', sammle); await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'v8', 'disabled-by-default-v8.gc'] } });
    if (hat('profil')) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); }
    const h0 = await page.evaluate(() => { window.messung.neu(); return performance.memory.usedJSHeapSize; }); await page.waitForTimeout(sek * 1000); const d = await page.evaluate(() => window.messung.daten());
    const profil = hat('profil') ? (await cdp.send('Profiler.stop')).profile : null, aus = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await aus; cdp.off('Tracing.dataCollected', sammle);
    const gc = spur.filter((e) => e.ph === 'X' && /^(MinorGC|MajorGC)$/.test(e.name)); d.gc = { anzahl: gc.length, gross: gc.filter((e) => e.name === 'MajorGC').length, laengste: Math.max(0, ...gc.map((e) => e.dur / 1000)), summe: gc.reduce((s, e) => s + e.dur / 1000, 0), jeMinute: gc.length / sek * 60 };
    d.abfallKBjeBild = Math.max(0, gc.reduce((s, e) => s + Math.max(0, (e.args?.usedHeapSizeBefore ?? 0) - (e.args?.usedHeapSizeAfter ?? 0)), 0) + (await page.evaluate(() => performance.memory.usedJSHeapSize)) - h0) / 1024 / Math.max(1, d.bild.n);
    if (profil) { const dt = profil.timeDeltas, je = new Map(), k = new Map(profil.nodes.map((x) => [x.id, x])); profil.samples.forEach((id, i) => { const c = k.get(id).callFrame, name = `${c.functionName || '(anonym)'} ${c.url.split('/js/')[1] ?? c.url.split('/').pop()}:${c.lineNumber + 1}`; je.set(name, (je.get(name) ?? 0) + dt[i] / 1000); }); d.oben = [...je].filter(([x]) => !/^\((idle|program|root)\)/.test(x)).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([x, t]) => [x, +(t / d.bild.n).toFixed(3)]); }
    ergebnis.ansichten[n] = d; const f = (x, m = 1) => x.toFixed(m).padStart(7);
    console.log(n.padEnd(15), 'fps', f(d.fps), '| Bild p95', f(d.bild.p95), '| CPU p50/p95', f(d.rechnen.p50, 2), f(d.rechnen.p95, 2), '| GPU', d.gpu ? f(d.gpu.p50) : '  n.v.', '| Aufrufe', f(d.aufrufe.p50, 0), '| Dreiecke', f(d.dreiecke.p50, 0), '| KB/Bild', f(d.abfallKBjeBild, 0), '| GC', d.gc.anzahl, f(d.gc.laengste), 'ms', d.cockpit ? `| Netze ${d.cockpit.geometries} Texturen ${d.cockpit.textures} ${d.cockpit.aufrufe} Aufrufe` : '');
    if (d.oben) for (const [x, t] of d.oben) console.log('      ', String(t).padStart(8), 'ms', x); if (hat('zaehlen')) console.log(`        Übermalt ${(d.zwei['Fläche'] ?? 0).toFixed(1)}× Bildfläche,`, JSON.stringify(d.zwei));
  }
  ergebnis.fehler = fehler; if (fehler.length) console.log('Fehler der Seite:', fehler);
} finally { await browser.close(); S.zu(); }
const aus = nimm('aus', ''); if (aus) writeFileSync(aus, JSON.stringify(ergebnis, null, 1));
