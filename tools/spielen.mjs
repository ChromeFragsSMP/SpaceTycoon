// Spielen über die Befehlszeile, für Tester ohne eigene Hände: Jeder Befehl ist eine Eingabe, die Antwort ist ein Bild vom Schirm.
// Zwischen zwei Befehlen steht die Zeit im Spiel. Ein Tester sieht und tut nur, was ein Mensch vor dem Bildschirm sehen und tun könnte.
// Anleitung: docs/playtest-briefing.md. Aufruf: node tools/spielen.mjs <Name> <Befehl> [Werte]
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [name, befehl, ...werte] = process.argv.slice(2), ORT = join(tmpdir(), 'playtest', name ?? '_'), AKTE = join(ORT, 'sitzung.json');
const HILFE = `Befehle:
  start [seed] [--handy]     Browser öffnen, Spiel laden (--handy: Telefon 390 × 844 mit Finger)
  blick                      nur schauen
  klick x y | doppelklick x y | zeigen x y
  ziehen x1 y1 x2 y2         Maus oder Finger gedrückt von … nach … ziehen
  rad x y schritte           Mausrad, positiv = nach unten
  taste Name                 einmal drücken: a, Enter, Escape, Tab, Space, ArrowLeft …
  halten Name sekunden       Taste gedrückt halten
  tippen "Text"              in das aktive Feld schreiben
  warten sekunden            Zeit im Spiel vergehen lassen, höchstens 60 je Befehl
  texte                      sichtbare Beschriftungen mit ihrem Ort auf dem Schirm
  neuladen                   Seite neu laden
  ende                       Browser schließen`;
if (!/^[a-z0-9-]{2,24}$/.test(name ?? '') || !befehl) { console.log('Aufruf: node tools/spielen.mjs <Name> <Befehl> [Werte]\n' + HILFE); process.exit(1); }

if (befehl === '_browser') await browser(); else await sende();

async function sende() {
  if (befehl === 'start') {
    try { const s = JSON.parse(readFileSync(AKTE, 'utf8')); await fetch(`http://127.0.0.1:${s.port}/`, { method: 'POST', body: JSON.stringify(['ende']) }); } catch { /* es lief keiner */ }
    rmSync(AKTE, { force: true }); mkdirSync(ORT, { recursive: true }); // Bilder und Protokoll früherer Durchgänge bleiben liegen
    const aus = openSync(join(ORT, 'browser.log'), 'a');
    spawn(process.execPath, [fileURLToPath(import.meta.url), name, '_browser', ...werte], { detached: true, stdio: ['ignore', aus, aus] }).unref();
  }
  for (let i = 0; i < (befehl === 'start' ? 120 : 1); i++) {
    let s; try { s = JSON.parse(readFileSync(AKTE, 'utf8')); } catch { await new Promise((r) => setTimeout(r, 500)); continue; }
    const a = await fetch(`http://127.0.0.1:${s.port}/`, { method: 'POST', body: JSON.stringify([befehl, ...werte]) }); console.log(await a.text()); process.exit(a.ok ? 0 : 1);
  }
  console.log('Kein Browser offen. Zuerst: node tools/spielen.mjs ' + name + ' start 101'); process.exit(1);
}

async function browser() {
  const { chromium } = await import('playwright'), handy = werte.includes('--handy'), seed = Number(werte.find((w) => /^\d+$/.test(w)) ?? 101), url = `${process.env.SPIEL_URL ?? 'http://localhost:8080'}/?seed=${seed}`;
  const b = await chromium.launch(), page = await b.newPage(handy ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'de-DE' } : { viewport: { width: 1280, height: 720 }, locale: 'de-DE' });
  let n = Math.max(0, ...readdirSync(ORT).map((f) => parseInt(f, 10) || 0)), zeit = 0, neu = [], langsam = false; const T0 = Date.parse('2026-01-05T10:00:00Z'), protokoll = join(ORT, 'protokoll.txt'), pause = (ms) => new Promise((r) => setTimeout(r, ms));
  page.on('pageerror', (e) => neu.push('Fehler der Seite: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' && !/ReadPixels/.test(m.text())) neu.push(`Konsole (${m.type()}): ${m.text()}`); });
  // Die Uhr der Seite gehört diesem Werkzeug. 20 Bilder je Sekunde genügen, gesehen wird ohnehin nur das letzte. Kommt der Rechner nicht mit, sind es 10.
  await page.clock.install({ time: T0 }); await page.addInitScript(() => { window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), window.__takt ?? 50); window.cancelAnimationFrame = (i) => clearTimeout(i); });
  const laufe = async (sek) => { const ende = Date.now() + 90000; let ms = Math.round(sek * 1000), war = 0; while (ms > 0 && Date.now() < ende) { const k = Math.min(250, ms), t0 = Date.now(); await page.clock.runFor(k); const zaeh = Date.now() - t0 > k * 3; if (zaeh !== langsam) { langsam = zaeh; await page.evaluate((x) => { window.__takt = x; }, zaeh ? 100 : 50); } ms -= k; war += k; await pause(4); } zeit += war; return war / 1000; };
  const lade = async (tu) => { await tu(); await pause(1500); await laufe(3); await pause(500); await laufe(0.5); };
  const zahl = (x) => { const v = Number(x); if (!Number.isFinite(v)) throw new Error(`„${x ?? ''}“ ist keine Zahl`); return v; }, taste = (t) => (t === undefined ? (() => { throw new Error('Welche Taste?'); })() : t.length === 1 ? t : t);
  const tupf = async (x, y) => { if (handy) await page.touchscreen.tap(x, y); else { await page.mouse.move(x, y); await laufe(0.05); await page.mouse.down(); await laufe(0.1); await page.mouse.up(); } };
  const tun = {
    blick: async () => {}, klick: async (x, y) => tupf(zahl(x), zahl(y)), doppelklick: async (x, y) => { if (handy) { await tupf(+x, +y); await laufe(0.1); await tupf(+x, +y); } else await page.mouse.dblclick(zahl(x), zahl(y)); }, zeigen: async (x, y) => { await page.mouse.move(zahl(x), zahl(y)); await laufe(0.8); },
    ziehen: async (...p) => {
      const [x, y, X, Y] = p.map(zahl), S = 12, an = (i) => [x + (X - x) * i / S, y + (Y - y) * i / S]; zahl(Y);
      if (!handy) { await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= S; i++) { await page.mouse.move(...an(i)); await laufe(0.05); } await page.mouse.up(); return; }
      const c = await page.context().newCDPSession(page), t = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] }); await t('touchStart', [x, y]); for (let i = 1; i <= S; i++) { await t('touchMove', an(i)); await laufe(0.05); } await t('touchEnd'); await c.detach();
    },
    rad: async (x, y, k) => { await page.mouse.move(zahl(x), zahl(y)); for (let i = 0; i < Math.min(40, Math.abs(zahl(k))); i++) { await page.mouse.wheel(0, k > 0 ? 100 : -100); await laufe(0.05); } },
    taste: async (t) => { await page.keyboard.down(taste(t)); await laufe(0.08); await page.keyboard.up(t); }, halten: async (t, s) => { const d = Math.min(60, zahl(s)); await page.keyboard.down(taste(t)); await laufe(d); await page.keyboard.up(t); }, tippen: async (...t) => page.keyboard.type(t.join(' ')),
    warten: async (s) => { const soll = Math.min(60, Math.max(0, zahl(s))), war = await laufe(soll); return war < soll - 0.01 ? `Nur ${war.toFixed(1)} s vergangen, der Rechner ist langsam. Bei Bedarf noch einmal warten.` : ''; }, neuladen: async () => lade(() => page.reload({ waitUntil: 'load' })),
    texte: async () => page.evaluate(() => {
      // Nur was wirklich zu sehen ist: im Fenster, nicht durchsichtig, nicht verdeckt
      const z = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode, e = t.parentElement, s = t.textContent.trim(); if (!s || !e?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const r = document.createRange(); r.selectNodeContents(t); const q = r.getBoundingClientRect(), x = Math.round(q.left + q.width / 2), y = Math.round(q.top + q.height / 2); if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; const o = document.elementFromPoint(x, y), durch = getComputedStyle(e).pointerEvents === 'none'; if (o && (durch || o === e || e.contains(o) || o.contains(e))) z.push(`${x} ${y}  ${s}`); }
      return z.join('\n');
    }),
  };
  const bild = async () => { await pause(120); const p = join(ORT, String(++n).padStart(3, '0') + '.png'); await page.screenshot({ path: p }); return p; };
  try { await lade(() => page.goto(url, { waitUntil: 'load', timeout: 60000 })); } catch (e) { neu.push('Das Spiel lädt nicht: ' + e.message.split('\n')[0]); }
  let kette = Promise.resolve(), letzte = Date.now();
  appendFileSync(protokoll, `# Durchgang: Seed ${seed}${handy ? ', Handy' : ''}, Bilder ab ${n + 1}\n`);
  const antwort = async (roh) => {
    const [was, ...w] = JSON.parse(roh); letzte = Date.now(); appendFileSync(protokoll, [was, ...w].join(' ') + '\n'); if (was === 'ende') { setTimeout(async () => { await b.close(); process.exit(0); }, 100); return [200, 'Browser geschlossen. Gespielt: ' + (zeit / 60000).toFixed(1) + ' min. Protokoll: ' + protokoll]; }
    let extra = ''; if (was !== 'start') { if (!Object.hasOwn(tun, was)) return [400, `Unbekannter Befehl „${was}“\n` + HILFE]; try { extra = await tun[was](...w) ?? ''; if (!['blick', 'texte'].includes(was)) await laufe(0.3); } catch (e) { return [400, 'Ging nicht: ' + e.message.split('\n')[0]]; } }
    const p = await bild(), m = neu; neu = []; return [200, [`Bild: ${p}`, `Gespielt: ${(zeit / 60000).toFixed(1)} min, Seed ${seed}, Eingabe ${n}`, extra, ...m].filter(Boolean).join('\n')];
  };
  const s = createServer((q, a) => { let t = ''; q.on('data', (d) => { t += d; }); q.on('end', () => { kette = kette.then(async () => { let r; try { r = await antwort(t); } catch (e) { r = [500, 'Ging nicht: ' + e.message.split('\n')[0]]; } a.writeHead(r[0], { 'content-type': 'text/plain; charset=utf-8' }).end(r[1]); }); }); });
  s.listen(0, '127.0.0.1', () => writeFileSync(AKTE, JSON.stringify({ port: s.address().port, pid: process.pid }))); setInterval(() => { if (Date.now() - letzte > 45 * 60000) process.exit(0); }, 60000);
}
