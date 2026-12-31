// Bildrate je Ansicht messen: node tools/bildrate.mjs [Sekunden je Ansicht] [--breite 1280] [--hoehe 720]
// Läuft in Echtzeit mit sichtbarem Zeichnen. Die Zahlen gelten nur für den Rechner, auf dem gemessen wird. Ohne Grafikkarte
// (Renderer „SwiftShader“) rechnet der Prozessor jedes Bild selbst, dann sagt nur die Spalte „Spiel“ etwas über das Programm aus.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const arg = process.argv.slice(2), zahl = (n, v) => { const i = arg.indexOf('--' + n); return i < 0 ? v : +arg[i + 1]; }, dauer = +(arg.find((a, i) => /^\d+$/.test(a) && !arg[i - 1]?.startsWith('--')) ?? 30), port = 8139;
const server = spawn(process.execPath, ['tests/server.mjs', String(port)], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 600));
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: zahl('breite', 1280), height: zahl('hoehe', 720) } });
const q = (l, p) => l[Math.min(l.length - 1, Math.floor(l.length * p))], f = (x, n = 1) => x.toFixed(n).padStart(8);
const miss = (name, was, sek = dauer) => page.evaluate(async ([n, code, ms]) => {
  const a = window.__game.app, bild = [], spiel = []; await new Function('return (' + code + ')')()(a); await new Promise((r) => setTimeout(r, 1500));
  const alt = a.room.frame, r = a.room; r.frame = function (...x) { const t = performance.now(); const v = alt.apply(this, x); spiel.push(performance.now() - t); return v; };
  await new Promise((fertig) => { const ab = performance.now(); let vor = ab; const b = (t) => { bild.push(performance.now() - vor); vor = performance.now(); if (vor - ab < ms) requestAnimationFrame(b); else fertig(); }; requestAnimationFrame(b); }); delete r.frame;
  const s = (l) => l.slice(l.length > 9 ? 2 : 0).sort((x, y) => x - y); return { name: n, bild: s(bild), spiel: s(spiel), roh: [bild.length, spiel.length], ansicht: window.__game.state.ansicht };
}, [name, was.toString(), sek * 1000]);
try {
  await page.goto(`http://127.0.0.1:${port}/index.html?seed=1`); await page.waitForFunction(() => window.__game?.app.room);
  const karte = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'keiner'; }); console.log('Renderer:', karte); let zaeh = [];
  const { reich } = await import('../tests/browser/staende.js'); await page.evaluate(() => { window.__game.app.fresh(); }); await reich(page);
  console.log('Ansicht'.padEnd(22), 'Bilder/s', '   p95 ms', '  max ms', 'Spiel p95', 'Spiel max', 'Bilder/gerechnet');
  for (const [n, was] of [
    ['Raumfahrtzentrum', (a) => a.go('zentrum')], ['Montagehalle', (a) => a.go('halle', { preset: 'mondfalke' })], ['Flug, Umlaufbahn', (a) => a.go('flug', { ship: a.g.S.ships[0] })],
    ['Karte im Flug', () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', code: 'KeyM' }))], ['Reiseplanung Mars', () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', code: 'KeyM' })); return window.__game.setAutopilot('mars', { land: true }); }],
    ['Cockpit', async (a) => { a.go('flug', { ship: a.g.S.ships[0] }); const wo = await window.__game.toggleMode(); if (wo !== 'cockpit') throw new Error('Das Cockpit ging nicht auf'); }],
  ]) { const r = await miss(n, was), s = r.bild.reduce((x, y) => x + y, 0); console.log(n.padEnd(22), f(1000 * r.bild.length / s), f(q(r.bild, 0.95)), f(r.bild.at(-1)), f(q(r.spiel, 0.95) ?? 0, 2), f(r.spiel.at(-1) ?? 0, 2), r.roh.join('/'), r.ansicht ?? ''); if (q(r.bild, 0.95) > 1000 / 45) zaeh.push(n); }
  // Ziel: 95 von 100 Bildern in höchstens 1/45 Sekunde. Ohne Grafikkarte wäre ein Scheitern keine Aussage über das Spiel.
  if (zaeh.length) { const weich = /SwiftShader|llvmpipe/i.test(karte); console.log(`Unter 45 Bildern je Sekunde (p95): ${zaeh.join(', ')}${weich ? '. Hier zeichnet der Prozessor, bitte auf einem Rechner mit Grafikkarte nachmessen.' : ''}`); if (!weich) process.exitCode = 1; }
} finally { await browser.close(); server.kill(); }
