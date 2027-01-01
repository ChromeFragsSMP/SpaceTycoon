// Messstand. main.js lädt diese Datei nur auf Zuruf, im normalen Spiel kostet sie nichts:
//   ?messung        Anzeige im Bild: Bildrate, Bildzeit, Rechenzeit, Grafikkarte, Zeichenaufrufe, Speicher
//   ?messung=zahl   dazu zählen, was auf die 2D-Leinwände geht (das Zählen selbst kostet Zeit, Zeitwerte dann nicht vergleichen)
// In der Konsole: messung.bericht() zeigt die Tabelle, messung.daten() liefert die Zahlen, messung.neu() beginnt von vorn.
// Gemessen wird von außen, an requestAnimationFrame und den Zeichenbefehlen des Browsers. Das Spiel weiß davon nichts.

/** Budget je Bild in Millisekunden: 60 Bilder je Sekunde, davon höchstens 5 ms Rechenzeit, dazu Zeichenaufrufe im Cockpit */
export const BUDGET = { bild: 1000 / 60, rechnen: 5, aufrufe: 100 };
const RING = 3600, q = (l, p) => (l.length ? l[Math.min(l.length - 1, Math.floor(l.length * p))] : 0);

/** Ringspeicher fester Größe, damit das Messen keinen Abfall erzeugt */
class Ring {
  constructor() { this.a = new Float32Array(RING); this.n = 0; }
  add(x) { this.a[this.n++ % RING] = x; }
  get sorted() { return this.a.slice(0, Math.min(this.n, RING)).sort(); }
  clear() { this.n = 0; }
}

export function einrichten(app, { zaehlen = false } = {}) {
  const R = { bild: new Ring(), rechnen: new Ring(), gpu: new Ring(), aufrufe: new Ring(), dreiecke: new Ring() }, jetzt = { aufrufe: 0, dreiecke: 0, zwei: {}, bindungen: 0 }, summe = { zwei: {}, bilder: 0, bindungen: 0 }, speicher = { erst: 0, letzt: 0, hoch: 0, abfall: 0, groesste: 0 };
  let drin = false, vor = 0, lang = 0; const offen = new Map(), fertig = [], ms = () => performance.now();

  // ---------- Grafikkarte ----------
  // Zeitabfragen gibt es nur, wo der Treiber sie freigibt (EXT_disjoint_timer_query_webgl2). Je Kontext läuft höchstens eine.
  const uhr = (gl) => { let u = offen.get(gl); if (u) return u; const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); u = { ext, frei: [], laeuft: null, wartet: [] }; offen.set(gl, u); return u; };
  const beginne = (gl) => { const u = uhr(gl); if (!u.ext || u.laeuft || u.wartet.length > 8 || gl.isContextLost()) return; const a = u.frei.pop() ?? gl.createQuery(); if (!a) return; gl.beginQuery(u.ext.TIME_ELAPSED_EXT, a); u.laeuft = a; };
  const beende = (nr) => { for (const [gl, u] of offen) { if (gl.isContextLost()) { offen.delete(gl); continue; } if (u.laeuft) { gl.endQuery(u.ext.TIME_ELAPSED_EXT); u.wartet.push([u.laeuft, nr]); u.laeuft = null; } while (u.wartet.length && gl.getQueryParameter(u.wartet[0][0], gl.QUERY_RESULT_AVAILABLE)) { const [a, n] = u.wartet.shift(); if (!gl.getParameter(u.ext.GPU_DISJOINT_EXT)) { const i = n % 64; if (fertig[i]?.n !== n) { if (fertig[i]) R.gpu.add(fertig[i].t); fertig[i] = { n, t: 0 }; } fertig[i].t += gl.getQueryParameter(a, gl.QUERY_RESULT) / 1e6; } u.frei.push(a); } } };
  for (const K of [globalThis.WebGLRenderingContext, globalThis.WebGL2RenderingContext]) { if (!K) continue; const p = K.prototype;
    for (const [name, zahl, je] of [['drawArrays', 2], ['drawElements', 1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) { const alt = p[name]; if (!alt) continue; p[name] = function (...a) { if (drin) { beginne(this); jetzt.aufrufe++; if (a[0] === 4) jetzt.dreiecke += a[zahl] / 3 * (je ? a[je] : 1); else if (a[0] === 5 || a[0] === 6) jetzt.dreiecke += Math.max(0, a[zahl] - 2) * (je ? a[je] : 1); } return alt.apply(this, a); }; }
    const bt = p.bindTexture; p.bindTexture = function (...a) { jetzt.bindungen++; return bt.apply(this, a); }; }

  // ---------- 2D-Leinwand ----------
  if (zaehlen) {
    const p = CanvasRenderingContext2D.prototype, z = (n, k = 1) => { jetzt.zwei[n] = (jetzt.zwei[n] ?? 0) + k; }, zone = new WeakMap(), lage = (c) => { let l = zone.get(c); if (!l) zone.set(c, l = { weg: null, schnitt: null, stapel: [] }); return l; };
    // Übermalte Fläche: Rechteck des Befehls im Bild, beschnitten auf Leinwand und (rechteckigen) Ausschnitt. 1 heißt: einmal das ganze Fenster in Gerätepixeln.
    const ecken = (c, x, y, w, h) => { const t = c.getTransform(), X = [x, x + w], Y = [y, y + h]; let a = 1e9, b = 1e9, e = -1e9, f = -1e9; for (const u of X) for (const v of Y) { const q0 = t.a * u + t.c * v + t.e, q1 = t.b * u + t.d * v + t.f; a = Math.min(a, q0); e = Math.max(e, q0); b = Math.min(b, q1); f = Math.max(f, q1); } return [a, b, e, f]; }, mal = (r, s) => (s ? [Math.max(r[0], s[0]), Math.max(r[1], s[1]), Math.min(r[2], s[2]), Math.min(r[3], s[3])] : r), voll = () => innerWidth * innerHeight * devicePixelRatio ** 2;
    const flaeche = (c, n, r) => { const s = mal(mal(r, [0, 0, c.canvas.width, c.canvas.height]), lage(c).schnitt), f = Math.max(0, s[2] - s[0]) * Math.max(0, s[3] - s[1]) / voll(); z('Fläche', f); if (f > 0.5) z('Vollbild ' + n); };
    for (const n of ['fill', 'stroke', 'fillRect', 'strokeRect', 'drawImage', 'fillText', 'strokeText', 'clip', 'save', 'createLinearGradient', 'createRadialGradient', 'createPattern', 'getImageData', 'putImageData', 'measureText', 'clearRect']) { const alt = p[n]; p[n] = function (...a) { if (drin) { z(n); if (this.shadowBlur && /fill|stroke|draw/.test(n)) z('mitSchatten'); if (this.filter && this.filter !== 'none' && /fill|stroke|draw/.test(n)) z('mitFilter'); if (n === 'fillRect') flaeche(this, n, ecken(this, ...a)); else if (n === 'drawImage') { const i = a.length > 5 ? 5 : 1, b = a[0]; flaeche(this, n, ecken(this, a[i], a[i + 1], a[i + 2] ?? b.width, a[i + 3] ?? b.height)); } else if (n === 'clip') { const l = lage(this); if (l.weg) l.schnitt = mal(l.weg, l.schnitt); } else if (n === 'save') { const l = lage(this); l.stapel.push(l.schnitt); } } return alt.apply(this, a); }; }
    { const b = p.beginPath, r = p.rect, o = p.restore; p.beginPath = function () { lage(this).weg = null; return b.call(this); }; p.rect = function (...a) { const l = lage(this), e = ecken(this, ...a); l.weg = l.weg ? [Math.min(l.weg[0], e[0]), Math.min(l.weg[1], e[1]), Math.max(l.weg[2], e[2]), Math.max(l.weg[3], e[3])] : e; return r.apply(this, a); }; p.restore = function () { const l = lage(this); if (l.stapel.length) l.schnitt = l.stapel.pop(); return o.call(this); }; }
    for (const n of ['fillStyle', 'strokeStyle', 'font', 'filter', 'shadowBlur', 'globalCompositeOperation']) { const d = Object.getOwnPropertyDescriptor(p, n); Object.defineProperty(p, n, { ...d, set(v) { if (drin) z('setze ' + n); d.set.call(this, v); } }); }
  }

  // ---------- Takt ----------
  const echt = window.requestAnimationFrame.bind(window); let bildnr = -1, ende = 0, an = 0;
  const schliesse = () => { if (bildnr < 0) return; R.rechnen.add(ende - an); R.aufrufe.add(jetzt.aufrufe); R.dreiecke.add(jetzt.dreiecke); summe.bilder++; summe.bindungen += jetzt.bindungen; for (const k in jetzt.zwei) { summe.zwei[k] = (summe.zwei[k] ?? 0) + jetzt.zwei[k]; jetzt.zwei[k] = 0; } jetzt.aufrufe = jetzt.dreiecke = jetzt.bindungen = 0; };
  window.requestAnimationFrame = (fn) => echt((t) => {
    if (t !== vor) { schliesse(); bildnr = summe.bilder; if (vor) R.bild.add(t - vor); vor = t; an = ms(); heap(); }
    drin = true; try { fn(t); } finally { drin = false; ende = ms(); beende(bildnr); }
  });
  /** Chrome nennt den Speicher nur grob, außer es läuft mit --enable-precise-memory-info. Ein Rückgang heißt: Der Browser hat aufgeräumt. */
  const heap = () => { const m = performance.memory; if (!m) return; const x = m.usedJSHeapSize; if (!speicher.erst) speicher.erst = x; if (x < speicher.letzt - 2e5) { speicher.abfall++; speicher.groesste = Math.max(speicher.groesste, speicher.letzt - x); } speicher.letzt = x; speicher.hoch = Math.max(speicher.hoch, x); };
  try { new PerformanceObserver((l) => { lang += l.getEntries().length; }).observe({ type: 'longtask' }); } catch { /* kennt nicht jeder Browser */ }

  // ---------- Auswertung ----------
  const ansicht = () => { const r = app.room, n = app.name; return n !== 'flug' ? n : r?.ego?.on ? 'cockpit' : r?.onMap ? 'karte' : 'flug'; };
  const daten = () => {
    const s = (r) => { const l = r.sorted, t = l.reduce((a, b) => a + b, 0); return { p50: q(l, 0.5), p95: q(l, 0.95), max: l.at(-1) ?? 0, mittel: l.length ? t / l.length : 0, n: l.length }; }, b = s(R.bild), C = app.room?.ego?.cockpit?.renderer, n = summe.bilder || 1;
    return { ansicht: ansicht(), fps: b.mittel ? 1000 / b.mittel : 0, bild: b, rechnen: s(R.rechnen), gpu: R.gpu.n ? s(R.gpu) : null, aufrufe: s(R.aufrufe), dreiecke: s(R.dreiecke), bindungen: summe.bindungen / n, cockpit: C ? { ...C.info.memory, aufrufe: C.info.render.calls, dreiecke: C.info.render.triangles, programme: C.info.programs?.length ?? 0 } : null, zwei: Object.fromEntries(Object.entries(summe.zwei).map(([k, v]) => [k, +(v / n).toFixed(k === 'Fläche' ? 2 : 1)]).sort((x, y) => y[1] - x[1])), speicherMB: speicher.letzt / 1048576, speicherHoechstMB: speicher.hoch / 1048576, aufgeraeumt: speicher.abfall, lange: lang };
  };
  const neu = () => { for (const r of Object.values(R)) r.clear(); summe.zwei = {}; summe.bilder = summe.bindungen = 0; bildnr = -1; jetzt.aufrufe = jetzt.dreiecke = jetzt.bindungen = 0; jetzt.zwei = {}; speicher.erst = speicher.letzt; speicher.hoch = speicher.letzt; speicher.abfall = speicher.groesste = lang = 0; fertig.length = 0; };
  const bericht = () => { const d = daten(), f = (x) => +x.toFixed(2), z = (r, b) => ({ p50: f(r.p50), p95: f(r.p95), max: f(r.max), Budget: b ?? '', gut: b ? (r.p95 <= b ? 'ja' : 'NEIN') : '' }); console.table({ 'Bildzeit ms': z(d.bild, +BUDGET.bild.toFixed(1)), 'Rechenzeit ms': z(d.rechnen, BUDGET.rechnen), ...(d.gpu ? { 'Grafikkarte ms': z(d.gpu) } : {}), Zeichenaufrufe: z(d.aufrufe, d.ansicht === 'cockpit' ? BUDGET.aufrufe : undefined), Dreiecke: z(d.dreiecke) }); return d; };
  window.messung = { daten, neu, bericht, BUDGET };

  // ---------- Anzeige ----------
  const el = document.createElement('pre'); el.className = 'messanzeige'; el.title = 'Antippen kopiert die Zahlen und beginnt von vorn'; el.onclick = async () => { const d = bericht(); try { await navigator.clipboard.writeText(JSON.stringify(d)); } catch { /* ohne Erlaubnis bleibt die Konsole */ } neu(); }; document.body.append(el);
  let wo = ''; setInterval(() => { if (ansicht() !== wo) { wo = ansicht(); neu(); return; } const d = daten(), f = (x, n = 1) => x.toFixed(n).padStart(6), z = (x, b) => (x <= b ? ' ' : '!'); el.textContent = [`${wo}   ${d.fps.toFixed(0)} Bilder/s`, `         p50    p95`, `Bild   ${f(d.bild.p50)} ${f(d.bild.p95)} ms ${z(d.bild.p95, BUDGET.bild + 0.5)}`, `CPU    ${f(d.rechnen.p50)} ${f(d.rechnen.p95)} ms ${z(d.rechnen.p95, BUDGET.rechnen)}`, d.gpu ? `GPU    ${f(d.gpu.p50)} ${f(d.gpu.p95)} ms` : 'GPU    gibt der Browser nicht preis', `Aufrufe${f(d.aufrufe.p50, 0)}  Dreiecke ${(d.dreiecke.p50 / 1000).toFixed(0)}k`, d.cockpit ? `Netze  ${d.cockpit.geometries}  Texturen ${d.cockpit.textures}` : null, d.speicherMB ? `Heap   ${d.speicherMB.toFixed(0)} MB, ${d.aufgeraeumt}× aufgeräumt` : null].filter(Boolean).join('\n'); }, 500);
  el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;margin:0;padding:6px 8px;background:var(--petrol1);color:var(--creme);opacity:.9;font-family:monospace;font-size:var(--g-klein);line-height:1.3;white-space:pre;cursor:pointer';
}
