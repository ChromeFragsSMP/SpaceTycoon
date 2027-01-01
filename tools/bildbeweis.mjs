// Beweist, dass zwei Stände dasselbe Bild malen: jede Ansicht, mehrere Zeitpunkte, Bildpunkt für Bildpunkt, ohne Toleranz.
//   node tools/bildbeweis.mjs --gegen <commit> [--stand .] [--nur zentrum,karte] [--grafik hoch] [--dpr 1] [--breite 1280 --hoehe 720] [--ablage ordner]
// Saat, Uhr und Bildzahl sind fest. Zuerst wird jede Ansicht einmal besucht, damit alle Modelle da sind, dann beginnt sie von vorn.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { ANSICHTEN, CHROM, gehe, oeffne, ruhig, stand } from './ansichten.mjs';

const arg = process.argv.slice(2), nimm = (n, v) => { const i = arg.indexOf('--' + n); return i < 0 ? v : arg[i + 1]; }, nur = nimm('nur', '').split(',').filter(Boolean), ablage = nimm('ablage', ''), port = +nimm('port', 8170), BILDER = [40, 23, 77];
const namen = Object.keys(ANSICHTEN).filter((n) => !nur.length || nur.includes(n)), seiten = [nimm('gegen', 'main'), nimm('stand', '.')]; if (ablage) mkdirSync(ablage, { recursive: true });
/** Nichts darf vom Warten abhängen: der Zufall steht vor der Aufnahme wieder auf Anfang. */
const anfang = (page) => page.evaluate(async () => { const { rng } = await import('/js/core/util.js'); Math.random = rng(4242); const C = window.__game.app.room?.ego?.cockpit; for (const m of C?.crew.members ?? []) m.mind = new m.mind.constructor(); });
async function aufnehmen(ref, p) {
  const S = await stand(ref, p), browser = await chromium.launch({ args: CHROM }), bilder = {}, fehler = []; try {
    const page = await browser.newPage({ viewport: { width: +nimm('breite', 1280), height: +nimm('hoehe', 720) }, deviceScaleFactor: +nimm('dpr', 1), locale: 'de-DE', timezoneId: 'Europe/Berlin' }); page.on('pageerror', (e) => fehler.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    await page.addInitScript(() => { Date.now = () => 1.75e12; }); // beide Seiten beginnen im selben Augenblick, auch wenn eine langsamer lädt
    await oeffne(page, S.url, { hand: true, grafik: nimm('grafik', 'hoch') }); await page.addStyleTag({ content: '.meldungen, .konrad, .banner, .tipp, .plus, .feier { display: none !important; } *, *::before, *::after { animation: none !important; transition: none !important; }' });
    const schritt = (n) => page.evaluate((k) => window.__game.stepFrames(k), n);
    for (const n of namen) {
      const kabine = n.startsWith('cockpit'); await anfang(page); await gehe(page, n); if (kabine) await anfang(page); else { await schritt(20); await ruhig(page, true); await anfang(page); await gehe(page, n); }
      bilder[n] = []; for (const k of BILDER.slice(0, kabine ? 2 : 3)) { await schritt(kabine ? 6 : k); await page.waitForTimeout(150); bilder[n].push((await page.screenshot({ caret: 'hide' })).toString('base64')); }
      if (ablage) bilder[n].forEach((b, i) => writeFileSync(`${ablage}/${n}-${i}-${ref === seiten[0] ? 'vorher' : 'nachher'}.png`, Buffer.from(b, 'base64')));
    }
  } finally { await browser.close(); S.zu(); } return { bilder, fehler };
}
const [A, B] = await Promise.all(seiten.map((r, i) => aufnehmen(r, port + i))), browser = await chromium.launch(), page = await browser.newPage(); let schlecht = 0;
for (const n of namen) {
  const l = []; for (let i = 0; i < A.bilder[n].length; i++) l.push(await page.evaluate(async ([p, q]) => { const lies = async (t) => { const b = await createImageBitmap(await (await fetch('data:image/png;base64,' + t)).blob()), c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); return x.getImageData(0, 0, b.width, b.height); }, a = await lies(p), b = await lies(q); let z = 0, m = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; if (a.width !== b.width || a.height !== b.height) return { z: -1, m: 255 }; for (let k = 0; k < a.data.length; k += 4) { const d = Math.max(Math.abs(a.data[k] - b.data[k]), Math.abs(a.data[k + 1] - b.data[k + 1]), Math.abs(a.data[k + 2] - b.data[k + 2])); if (d) { z++; m = Math.max(m, d); const X = k / 4 % a.width, Y = Math.floor(k / 4 / a.width); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } } return { z, m, ort: z ? [x0, y0, x1, y1] : null, anteil: z / (a.data.length / 4) }; }, [A.bilder[n][i], B.bilder[n][i]]));
  const gut = l.every((x) => !x.z); if (!gut) schlecht++; console.log(n.padEnd(16), gut ? 'identisch' : 'ANDERS   ', l.map((x) => (x.z ? `${x.z} Punkte (${(x.anteil * 100).toFixed(3)} %), höchstens ${x.m}/255, Bereich ${x.ort}` : '0')).join(' | '));
}
if (A.fehler.length + B.fehler.length) console.log('Fehler der Seite:', [...new Set([...A.fehler, ...B.fehler])]); await browser.close(); console.log(schlecht ? `${schlecht} von ${namen.length} Ansichten weichen ab` : `Alle ${namen.length} Ansichten Punkt für Punkt gleich`); process.exitCode = schlecht ? 1 : 0;
