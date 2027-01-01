// Prüfstand für automatische Tests. main.js lädt diese Datei nur auf dem eigenen Rechner und nur auf Zuruf:
//   ?seed=12345   fester Zufall, derselbe Ablauf bei jedem Durchgang
//   ?takt=hand    das Bild läuft nicht von selbst, nur stepFrames() bewegt das Spiel (zusammen mit ?seed oder ?debug)
//   ?debug        nur der Zugang window.__game, sonst alles wie im Spiel
// Hier stehen keine Spielregeln. Der Prüfstand ruft dieselben Wege, die auch die Oberfläche benutzt.
import { rng } from './core/util.js';
import { stelle } from './core/takt.js';
import { BODIES } from './data/bodies.js';
import { shipNow } from './game/state.js';

const TAKT = 1000 / 60;
const frost = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) frost(v); } return o; };
/** Alle Zahlen, die keine sind. JSON macht aus NaN stillschweigend null, darum wird das lebende Objekt durchsucht. */
export function kaputteZahlen(o, weg = 'S', out = [], seen = new Set()) {
  if (typeof o === 'number') { if (!Number.isFinite(o)) out.push(`${weg} = ${o}`); return out; }
  if (!o || typeof o !== 'object' || seen.has(o)) return out; seen.add(o);
  for (const [k, v] of Object.entries(o)) kaputteZahlen(v, `${weg}.${k}`, out, seen); return out;
}

export function einrichten(app) {
  const wahl = new URLSearchParams(location.search), saat = wahl.has('seed') ? Number(wahl.get('seed')) >>> 0 : null, hand = wahl.get('takt') === 'hand';
  let uhr = 0, wartet = null, vor = 0; const quellen = { datum: () => Date.now() + vor }, start = Date.now();
  if (saat !== null) {
    quellen.zufall = rng(saat);
    // Funken, Rauch und Wolken würfeln im Browser. Sie bekommen eine eigene Reihe, damit das Zeichnen den Spielverlauf nicht verschiebt.
    Math.random = rng(saat ^ 0x5bd1e995);
  }
  if (hand) { quellen.datum = () => start + uhr + vor; quellen.uhr = () => uhr; quellen.bild = (fn) => { wartet = fn; }; }
  stelle(quellen);

  const flug = () => (app.name === 'flug' ? app.room : null);
  /** Für viele Schritte am Stück: rechnen ja, malen nein */
  const blind = (r) => { const l = [r?.view, r?.map, r?.ego?.cockpit].filter((v) => v?.frame); for (const v of l) v.frame = () => {}; return () => { for (const v of l) delete v.frame; }; };

  window.__game = {
    saat,
    /** Eingefrorene Kopie des Spielstands. Wer hineinschreiben will, bekommt einen Fehler. */
    get state() {
      const S = app.g?.S ? JSON.parse(JSON.stringify(app.g.S)) : null, r = flug(), f = r?.f, c = f?.craft;
      return frost({
        raum: app.name, S, uhr: app.clock, fehler: app.faults,
        flug: c ? { ut: f.ut, koerper: c.body.id, x: c.x, y: c.y, vx: c.vx, vy: c.vy, hoehe: c.alt, gelandet: !!c.landed, aufRampe: r.m.onPad, auto: f.auto?.name ?? null, schritt: f.auto?.step ?? null, raffer: f.lastWarpTotal, vorbei: f.over, ende: r.m.ended, crew: [...c.crew], proben: [...c.samples], treibstoff: c.fuel, bohrungen: r.m.drills, zuFuss: !!r.m.walk } : null,
        ansicht: !r ? null : r.ego.on ? 'cockpit' : r.onMap ? 'karte' : 'aussen',
      });
    },
    /** Die Uhr an der Wand vorstellen, als wäre das Spiel so viele Sekunden zu gewesen. Negativ: jemand hat sie zurückgedreht. */
    vorstellen(s) { vor += s * 1000; },
    /** n Bilder weiter. nurRechnen: ohne zu malen, dann geht es viel schneller. Nur mit ?takt=hand. */
    stepFrames(n = 1, { nurRechnen = false } = {}) {
      if (!hand) throw new Error('stepFrames braucht ?takt=hand');
      let hell = null, r = null;
      try {
        for (let i = 0; i < n; i++) {
          if (nurRechnen && (app.room !== r || r?.ego?.cockpit && !Object.hasOwn(r.ego.cockpit, 'frame'))) { hell?.(); r = app.room; hell = blind(r); }
          uhr += TAKT; const fn = wartet; wartet = null; fn?.(uhr);
        }
      } finally { hell?.(); }
      return uhr;
    },
    /** Schiff in der Umgebung seines Himmelskörpers versetzen, Meter ab dessen Mitte. Im All mit Kreisbahntempo, am Boden abgestellt. */
    teleport(x, y, { koerper, vx, vy } = {}) {
      const r = flug(), f = r?.f, c = f?.craft; if (!c || f.over) return false;
      f.abortAuto(); f.stopWarp(); f.node = null; if (koerper) c.body = BODIES[koerper]; const b = c.body, d = Math.hypot(x, y), th = Math.atan2(y, x);
      if (!Number.isFinite(d) || !d) return false;
      if (d < b.R + 2e3 && vx === undefined && b.landable) { c.placeOn(b, th); r.m.left ??= b.id; f.emit('gelandet', { c, body: b, th: c.th, biome: 0, wasser: false, kippt: false }); } else {
        const v = Math.sqrt(b.mu / d); Object.assign(c, { landed: null, x, y, vx: vx ?? -v * Math.sin(th), vy: vy ?? v * Math.cos(th), w: 0, dir: th + Math.PI / 2, rail: null, inAtmo: undefined }); r.m.left ??= 'erde';
      }
      c.syncCom?.(); r.refresh(true); return true;
    },
    /** Kalender auf Sekunde t stellen. Vorwärts vergeht die Zeit wirklich, rückwärts wird nur die Uhr verstellt. */
    setTime(t) { const g = app.g, f = flug()?.f; if (!g) return false; if (t > g.S.ut) { if (f) { f.ut = t; if (f.craft) f.craft.rail = null; } g.advance(t - g.S.ut); } else { g.S.ut = g.S.tick = t; if (f) f.ut = t; } return true; },
    /** Kontostand verändern, in Mio. €. Auch negativ. */
    giveMoney(n) { const S = app.g?.S; if (!S) return false; S.money += n; app.g.emit('geld', { eur: n, why: 'Prüfstand' }); return S.money; },
    /** Bordrechner: true = das empfohlene Programm, Text = Reise zu diesem Himmelskörper, false = aus */
    setAutopilot(an = true, wahl = { down: true }) {
      const r = flug(); if (!r || r.done || r.f.over) return false; if (an === false) { r.f.abortAuto(); return true; }
      if (typeof an === 'string') { if (!BODIES[an]) return false; r.trip({ b: BODIES[an] }, wahl); return true; }
      const l = r.programs(), p = l.find((x) => x.main) ?? l.find((x) => !x.off); p?.fn(); return p?.t ?? false;
    },
    /** Zwischen Außenansicht und Cockpit wechseln. Erfüllt sich, sobald die neue Ansicht steht. */
    async toggleMode() {
      const e = flug()?.ego; if (!e) return null; if (e.on) e.leave(); else await e.enter(); return e.on ? 'cockpit' : 'aussen';
    },
    /** Alles auf einmal, für Fehlerberichte: Stand, kaputte Zahlen, Grafikspeicher */
    dumpState() {
      const r = flug(), c = r?.f.craft, R = r?.ego.cockpit?.renderer, zahlen = kaputteZahlen(app.g?.S ?? null);
      if (c) kaputteZahlen({ x: c.x, y: c.y, vx: c.vx, vy: c.vy, dir: c.dir, w: c.w, ut: r.f.ut, masse: c.mass, treibstoff: c.live.map((p) => p.fuel), hitze: c.live.map((p) => p.T) }, 'schiff', zahlen);
      return { ...this.state, zahlen, schiffe: (app.g?.S.ships ?? []).map((s) => { const n = shipNow(s, app.g.S.ut); return { name: s.name, koerper: n.body.id, ende: n.end ?? null }; }), grafik: R ? { ...R.info.memory, programme: R.info.programs?.length ?? 0 } : null };
    },
    /** Das Spiel selbst, für Prüfungen, die an die Regeln heranmüssen */
    app,
  };
}
