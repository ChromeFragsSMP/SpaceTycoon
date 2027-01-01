// Bilder der Blender-Modelle für die Seitenansicht. Wer zeichnet, fragt hier nach einem Motiv. Ist es da, kommt ein fertig beleuchtetes Bild,
// sonst null, und die Zeichnung des Spiels springt ein, bis das Modell geladen ist. Ohne WebGL 2, ohne Netz und mit Grafik „sparsam“ bleibt es bei ihr.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { mapped, materials, relight, studio, vergriffen } from './material.js';

/** Bildpunkte je Meter. Das ist zugleich die Entfernungsstufe: Ein fernes Raumschiff ist ein kleines Bild. */
const STUFEN = [10, 20, 40, 80, 160, 240], GROSS = 4.2e6, SPEICHER = 30e6, ZUSAMMEN = 1200, PECH = 4, PAUSE = 60000;
const speicher = new Map(), wunsch = new Map(), gesperrt = new Map(), offen = new Set(), zuschauer = new Set();
let an = false, foto = null, laeuft = false, kante = 0, belegt = 0, uhr = 0, frei = Infinity, notiz = null, stand = 0, pech = 0, ruhe = 0, luecke = false;

/** grafik: Stufe aus den Einstellungen. klein: Tablet, dort genügt die halbe Kartengröße. */
export function einrichten(grafik, klein = false) {
  const vorher = an, k = klein || grafik === 'mittel' ? 1024 : 0; an = grafik !== 'niedrig' && typeof document !== 'undefined' && !/[?&]modelle=0\b/.test(location.search); if (vorher && (!an || k !== kante)) leere(); kante = k;
}
function leere() { stand++; speicher.clear(); wunsch.clear(); zuschauer.clear(); offen.clear(); belegt = 0; foto?.dispose(); foto = null; }
export const aktiv = () => an;
/** Ist die Grafikkarte gerade weg? Dann bleibt stehen, was da ist, und Bestellungen warten. */
const fort = () => vergriffen() || !!foto?.kaputt;
/** Wie viele Bilder dürfen in diesem Bild neu entstehen? Der Rest zeigt so lange die vorige Beleuchtung. */
export const vorrat = (n) => { frei = n; };
/** Bildpunkte je Einheit im gerade gesetzten Maßstab */
export const masstab = (c) => { const t = c.getTransform(); return Math.hypot(t.a, t.b); };
/** Drehung des Zeichenkontexts, für Licht, das am Bild und nicht am Bauteil hängt */
export const neigung = (c) => { const t = c.getTransform(); return Math.atan2(t.b, t.a); };

const groesse = (r, q) => [Math.ceil((r[2] - r[0]) * q), Math.ceil((r[3] - r[1]) * q)];
/** Beleuchtet ein Motiv. Karten kommen von der Grafikkarte oder frisch vom Fotografen. */
function beleuchte(e, L) {
  frei--; let alt = null; if (e.m.size >= 4) { const k = e.m.keys().next().value; alt = e.m.get(k); e.m.delete(k); } else belegt += e.w * e.h;
  const img = relight(e.key, () => foto.karten(e.motiv, e.w, e.h, e.q), { w: e.w, h: e.h, q: e.q / 2, real: true }, L, alt); if (!img) return false; e.m.set(L.key, img); e.last = img; return true;
}
function eintrag(m, key, q) {
  const r = foto.rahmen(m); let [w, h] = groesse(r, q); if (w * h > GROSS) { q *= Math.sqrt(GROSS / w / h); [w, h] = groesse(r, q); }
  const e = { key, motiv: m, q, w, h, x: r[0], y: r[3], b: w / q, t: h / q, m: new Map(), last: null, da: false, zeit: uhr }; speicher.set(key, e); return e;
}
/** Zu viel im Speicher: Was am längsten niemand sehen wollte, geht. */
function raeume() { if (belegt < SPEICHER) return; for (const e of [...speicher.values()].filter((q) => q.da).sort((a, b) => a.zeit - b.zeit)) { if (belegt < SPEICHER * 0.7) return; belegt -= e.w * e.h * e.m.size; speicher.delete(e.key); } }

/** Bild eines Motivs bei s Bildpunkten je Meter im Licht L oder null */
export function bild(m, s, L = studio(false)) {
  if (!an) return null; if (gesperrt.has(m.obj)) { luecke = true; return null; } let q = STUFEN[STUFEN.length - 1]; for (const k of STUFEN) if (k >= s * 0.95) { q = k; break; } const key = m.key + '|' + q; let e = speicher.get(key);
  if (e?.da) { e.zeit = ++uhr; const i = e.m.get(L.key); if (i) { e.last = i; return e; } }
  if (frei > 0 && foto && !fort() && (e?.da ? mapped(key) || foto.hat(m) : !e && offen.has(m.obj) && foto.hat(m))) try { e ??= eintrag(m, key, q); e.zeit = ++uhr; if (beleuchte(e, L)) { e.da = true; raeume(); return e; } } catch (x) { sperre(m, x); return null; }
  luecke = true; if (!e?.da || !mapped(key) && !foto?.hat(m)) { const darf = performance.now() >= ruhe; if (darf && !wunsch.has(key)) wunsch.set(key, { m, q, key, L }); notiz?.add(key); if (darf && !laeuft) { laeuft = true; setTimeout(arbeite, 0); } }
  if (e?.da) return e; for (const k of STUFEN) { const o = speicher.get(m.key + '|' + k); if (o?.da) { o.zeit = ++uhr; return o; } } return null;
}
/** Zeichnet ein Motiv. Der Kontext steht auf Metern, y nach unten, der Ursprung des Modells im Nullpunkt. */
export function male(c, m, L, s = masstab(c)) { const e = bild(m, s, L); if (!e) return false; c.drawImage(e.last, e.x, -e.y, e.b, e.t); return true; }

/** Fehlen vier Modelle nacheinander, liegt es am Netz: Dann fragt das Atelier eine Minute lang gar nicht mehr. */
function sperre(m, x) { if (++pech === PECH) { ruhe = performance.now() + PAUSE; pech = 0; wunsch.clear(); }
  if (!gesperrt.has(m.obj)) console.warn(`Modell ${m.obj} fehlt, es bleibt bei der Zeichnung: ${x.message}`); gesperrt.set(m.obj, 1); setTimeout(() => gesperrt.delete(m.obj), PAUSE); }
const pause = () => new Promise((r) => setTimeout(r, 0));
/** Arbeitet die Wünsche ab. Was zusammen bestellt wurde, erscheint zusammen, damit keine Rakete halb gezeichnet, halb gebaut dasteht. */
async function arbeite() {
  const meiner = stand; try {
    if (fort()) return; if (!materials()) { an = false; return; } if (!foto) { const { Fotograf } = await import('./fotograf.js'); if (meiner !== stand) return; foto = new Fotograf(kante); }
    while (wunsch.size && an) {
      const schub = [...wunsch.values()], fertig = []; let seit = performance.now(); const zeige = () => { for (const e of fertig.splice(0)) { e.da = true; offen.add(e.motiv.obj); } seit = performance.now(); raeume(); melde(); };
      for (let i = 0; i < schub.length; i++) {
        const { m, q, key, L } = schub[i]; if (!wunsch.has(key)) continue; for (const w of schub.slice(i + 1, i + 4)) foto.vorab(w.m);
        try { await foto.baue(m); if (meiner !== stand) return; pech = 0; let e = speicher.get(key); if (!e?.da || !e.m.has(L.key)) { e ??= eintrag(m, key, q); const war = frei; const ok = beleuchte(e, L); frei = war; if (ok) fertig.push(e); } } catch (x) { if (meiner !== stand || fort()) return; sperre(m, x); }
        wunsch.delete(key); if (performance.now() - seit > ZUSAMMEN) zeige(); await pause(); if (meiner !== stand) return;
      } zeige();
    }
  } catch (x) { console.warn('Modelle bleiben aus: ' + x.message); an = false; } finally { laeuft = false; if (an && wunsch.size) { laeuft = true; setTimeout(arbeite, fort() ? 500 : 0); } }
}
/** Zeichnet und meldet, ob jedes Bild dabei schon das endgültige war. Nur dann darf jemand das Ergebnis aufheben, statt beim nächsten Bild neu zu zeichnen. */
export function endgueltig(zeichne) { const war = luecke; luecke = false; try { zeichne(); return !luecke && !vergriffen(); } finally { luecke ||= war; } }
/** Bereit, sobald nichts mehr offen ist. Für Prüfungen. */
export const ruhig = () => !laeuft && !wunsch.size;

/** Wer auf ein Modell wartet, wird nur lose gehalten. Sonst bliebe ein längst verlassener Raum samt Knöpfen im Speicher, bis sein letztes Vorschaubild fertig ist. */
const zeichner = new WeakMap();
/** Für Bilder, die nur einmal gezeichnet werden, etwa Vorschaubilder: zeichnet jetzt und noch einmal, wenn die fehlenden Modelle da sind. */
export function dauerhaft(cv, zeichne) {
  const alt = notiz, war = frei; notiz = new Set(); frei = Infinity; const c = cv.getContext('2d'); c.save(); try { zeichne(c); } finally { c.restore(); const fehlt = notiz; notiz = alt; frei = war; if (fehlt.size) { zeichner.set(cv, zeichne); zuschauer.add({ cv: new WeakRef(cv), fehlt }); } } return cv;
}
function melde() { for (const z of [...zuschauer]) { const cv = z.cv.deref(); if (!cv) { zuschauer.delete(z); continue; } for (const k of z.fehlt) if (speicher.get(k)?.da || !wunsch.has(k)) z.fehlt.delete(k); if (z.fehlt.size) continue; zuschauer.delete(z); const c = cv.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.restore(); dauerhaft(cv, zeichner.get(cv)); } }
