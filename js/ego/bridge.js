// Datenbrücke zwischen dem 2D-Spiel und dem Cockpit.
//
// Nur diese Datei kennt beide Seiten. Sie liest den Flug in ein festes Zustandsobjekt (`state`) und reicht Befehle an
// dieselben Methoden weiter, die auch die 2D-Konsole benutzt. Das Cockpit rechnet nichts Eigenes aus, darum können die
// beiden Ansichten nicht auseinanderlaufen. Three.js wird erst beim ersten Umschalten geladen.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P as FARBE } from '../core/tokens.js';
import { h, btn, toast } from '../ui/dom.js';
import { MapView } from '../render/mapview.js';
import { airGlow } from '../render/scene.js';
import { BODIES, bodyAbs } from '../data/bodies.js';
import { clamp } from '../core/util.js';
import { fallTime } from '../sim/orbit.js';

const { hypot, atan2, max } = Math;
export const MAX_WAYPOINTS = 6;
/** Zeichenfläche der Karte im Armaturenbrett: Punkte und Auflösung, dazu die Statuszeilen oben und unten, die über der Karte liegen */
export const CHART = { w: 320, h: 200, px: 1024, kopf: 17, fuss: 18 };

// ---------- Voraussetzungen ----------
let gl2 = null;
/** Einmalige Prüfung, ob der Browser WebGL 2 hergibt. Der Probekontext wird sofort wieder freigegeben. */
export function hasWebGL() {
  if (gl2 !== null) return gl2;
  try { const gl = document.createElement('canvas').getContext('webgl2'); gl2 = !!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { gl2 = false; }
  return gl2;
}
/** Kleinstes Fenster fürs Cockpit. Hochkant passt damit das kleinste iPad, ein Telefon in keiner Lage. */
export const ROOM = { width: 700, height: 540 };
export const cramped = ({ coarse, width, height }) => width < ROOM.width || !!coarse && Math.min(width, height) < ROOM.height;
/** Warum lässt sich das Cockpit gerade nicht betreten? null = es geht. */
export function obstacle({ webgl, coarse, width, height, walking, over, crew }) {
  if (cramped({ coarse, width, height })) return 'Für das Cockpit ist hier zu wenig Platz, es braucht ein Tablet oder einen Computer';
  if (!webgl) return 'Dieser Browser stellt kein WebGL 2 bereit, das Cockpit bleibt geschlossen';
  if (over) return 'Von diesem Cockpit ist nichts mehr übrig';
  if (walking) return 'Bitte erst wieder einsteigen';
  if (!crew) return 'Es ist niemand an Bord, durch dessen Augen man schauen könnte';
  return null;
}

// ---------- Zustand ----------
export const STATUS = { frei: 'STANDBY', auto: 'ENGAGED', dock: 'DOCKING' };
export function autopilotStatus({ auto, station, sameBody, landed }) { return !auto ? STATUS.frei : station && sameBody && !landed ? STATUS.dock : STATUS.auto; }

export function makeState() {
  return {
    ut: 0, warp: 1, body: BODIES.erde, pos: { x: 0, y: 0 }, abs: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, dir: 0, r: 1, alt: 0, agl: 0, speed: 0, vv: 0, landed: false, onPad: false,
    air: 0, hot: 0, gee: 0, throttle: 0, thrust: 0, turn: 0, sas: '', fuel: 0, dv: null, ion: false,
    auto: { on: false, name: '', step: '', status: STATUS.frei },
    target: { body: null, name: '', angle: 0, dist: 0, eta: NaN },
    /** Wegpunkte in der Reihenfolge, in der sie erreicht werden. Feste Plätze, count sagt, wie viele gelten. */
    route: { count: 0, points: Array.from({ length: MAX_WAYPOINTS }, () => ({ name: '', kind: '', t: NaN, x: 0, y: 0 })) },
    crew: [], crewKey: '', next: '', note: '',
  };
}
const SUN_POS = { x: 0, y: 0 };

export class Bridge {
  constructor(room) {
    this.room = room; this.state = makeState(); this.touch = false; // true, sobald jemand mit dem Finger bedient
    // Die Bahnkarte des Spiels zeichnet in eine Leinwand, die nie in der Seite hängt. So zeigt das Armaturenbrett dieselbe Karte.
    const frame = { clientWidth: CHART.w, clientHeight: CHART.h, appendChild: (c) => c }; this.chart = new MapView(frame, room.g, room.m); this.chart.edit = false; this.chart.pad.t = CHART.kopf; this.chart.pad.b = CHART.fuss; this.chart.masks = [{ id: null, x0: 0, y0: 0, x1: CHART.w, y1: CHART.kopf }, { id: null, x0: 0, y0: CHART.h - CHART.fuss, x1: CHART.w, y1: CHART.h }]; // unter den Statuszeilen steht kein Schild
    this.chart.always = true; // das Armaturenbrett zeichnet auf dieselbe Leinwand weiter
    this.chart.scaleTo(CHART.px / CHART.w); this.read(); this.plot(0); this.chart.z = this.chart.zt;
  }

  /** Flugzustand abschreiben. Läuft jedes Bild und legt keine Objekte an. */
  read() {
    const s = this.state, r = this.room, f = r.f, c = f.craft, m = r.m; if (!c) return s; const b = c.body;
    s.ut = f.ut; s.warp = f.auto || f.warpEnd ? f.lastWarpTotal : f.warp; s.body = b; s.pos.x = c.x; s.pos.y = c.y; s.vel.x = c.vx; s.vel.y = c.vy; s.dir = c.dir; s.r = hypot(c.x, c.y); s.alt = max(0, c.alt); s.landed = !!c.landed; s.onPad = !!m.onPad; s.agl = b.terr ? (s.landed ? 0 : max(0, c.agl)) : s.alt;
    s.speed = s.landed ? 0 : c.speed; s.vv = s.landed ? 0 : c.vv; s.air = airGlow(b, s.alt); s.hot = s.landed ? 0 : c.hot ?? 0; s.gee = c.gee ?? 0; s.throttle = f.ctl.throttle; s.sas = f.ctl.sas; s.thrust = f.thrusting ? clamp((c.tF ?? 0) / max(1, c.mass) / 30, 0.15, 1) : 0; s.turn = f.ctl.turn || clamp(c.w ?? 0, -1, 1);
    let have = 0, cap = 0; for (const p of c.live) { have += p.fuel; cap += p.d.fuel ?? 0; } s.fuel = cap ? have / cap : 0; s.dv = r.dv?.dv ?? null;
    bodyAbs(b, f.ut, s.abs); s.abs.x += c.x; s.abs.y += c.y;
    const trip = m.meta.trip, goal = trip ? BODIES[trip.to] : null, st = trip?.station; s.auto.on = !!f.auto; s.auto.name = f.auto?.name ?? ''; s.auto.step = f.auto?.step ?? ''; s.auto.status = autopilotStatus({ auto: s.auto.on, station: st, sameBody: goal === b, landed: s.landed });
    s.target.body = goal; if (goal) { bodyAbs(goal, f.ut, SUN_POS); const dx = SUN_POS.x - s.abs.x, dy = SUN_POS.y - s.abs.y; s.target.angle = atan2(dy, dx); s.target.dist = goal === b ? s.alt : max(0, hypot(dx, dy) - goal.R); }
    this.readCrew(c); return s;
  }
  readCrew(c) {
    const s = this.state; let same = s.crew.length === c.crew.length; for (let i = 0; same && i < c.crew.length; i++) same = s.crew[i].id === c.crew[i]; if (same) return;
    s.crew = c.crew.map((id) => { const p = this.room.g.person(id); return { id, name: p?.name ?? 'Gast', guest: !p, face: p?.face ?? { hair: FARBE.sand2, skin: FARBE.rost5, cut: 1, brow: 0, glasses: false, beard: 0 } }; }); s.crewKey = c.crew.join();
  }

  /** Karte zeichnen und Wegpunkte ablesen. Gedrosselt aufrufen, etwa zehnmal je Sekunde. */
  plot(dt) {
    const k = this.chart, s = this.state, r = this.room, f = r.f; if (!k.craft) return; k.frameAll(); k.frame(dt);
    const way = s.route; way.count = 0; const put = (name, kind, t, x, y) => { if (way.count >= MAX_WAYPOINTS || t < f.ut - 1) return; const p = way.points[way.count++]; p.name = name; p.kind = kind; p.t = t; p.x = k.sx(x); p.y = k.sy(y); };
    const node = f.node && f.node.t > f.ut && !s.landed ? f.node : null; if (node && k.path[0]) { const at = k.pos(k.path[0].body), q = k.path[0].orb.at(node.t); put('Manöver', 'knoten', node.t, at.x + q.x, at.y + q.y); }
    const list = k.plan ?? k.path; for (let i = 0; i < list.length; i++) { const p = list[i]; if (p.end === 'nix' || !(p.t1 < Infinity)) continue; if (p.end === 'boden' && !i && f.phys) { const t = fallTime(f.craft); if (t >= 0) put('Boden', 'boden', f.ut + t, s.abs.x, s.abs.y); continue; } const at = k.pos(p.body, i || k.plan ? p.t0 : f.ut), q = p.orb.at(p.t1); put(p.end === 'ein' ? `Ankunft ${p.next?.name ?? ''}` : p.end === 'aus' ? `Verlässt ${p.body.name}` : 'Bodennähe', p.end, p.t1, at.x + q.x, at.y + q.y); }
    // Ohne Manöver und Begegnung bleiben die beiden Wendepunkte der Bahn als nächste Marken
    if (!way.count && list[0] && !s.landed) { const o = list[0].orb, at = k.pos(list[0].body); if (o.a > 0 && o.e > 0.002) { const ap = o.nextAp(f.ut), pe = o.nextPe(f.ut), A = o.at(ap); const go = [['Scheitel', ap, A.x, A.y]]; const P = o.at(pe); go.push(['Tiefpunkt', pe, P.x, P.y]); go.sort((a, b) => a[1] - b[1]); for (const g of go) put(g[0], 'bahn', g[1], at.x + g[2], at.y + g[3]); } }
    const t = s.target, trip = r.m.meta.trip; if (t.body) { const S = r.g.S, x = trip.base ? S.bases.find((q) => q.id === trip.base) : trip.station ? S.stations.find((q) => q.id === trip.station) : null; t.name = x ? `${x.name}, ${t.body.name}` : t.body.name; } else t.name = '';
    t.eta = NaN; for (let i = 0; i < list.length; i++) if (list[i].end === 'ein' && list[i].next === t.body) t.eta = list[i].t1; s.next = { zuenden: 'Zünden', trennen: 'Trennen', schirme: 'Schirm' }[f.craft?.plan()?.type] ?? 'Fertig'; s.note = f.auto ? f.auto.step || f.auto.name : r.kText?.textContent ?? '';
  }
  /** Lage des Zielkörpers auf der Karte, in Punkten der Zeichenfläche */
  goalOnChart(out) { const k = this.chart, b = this.state.target.body; if (!b) return false; const p = k.pos(b); out.x = k.sx(p.x); out.y = k.sy(p.y); out.r = max(b.R * k.z, 5); return true; }
  shipOnChart(out) { const k = this.chart, s = this.state; out.x = k.sx(s.abs.x); out.y = k.sy(s.abs.y); return true; }

  // ---------- Befehle: dieselben Wege wie in der 2D-Konsole ----------
  toggleAutopilot() {
    const r = this.room, f = r.f; if (r.done || f.over) return; if (f.auto) { r.handOver(); return; }
    const l = r.programs(), p = l.find((x) => x.main) ?? l.find((x) => !x.off); if (p) p.fn(); else r.say('Dafür fehlt mir gerade ein sinnvolles Programm.', 'sorge');
  }
  stage() { this.room.stage(); }
  turn(v) { this.room.touch.turn = v; }
  thrust(v) { this.room.throttle(v); }
  sas(id) { this.room.sas(id); }
  destroy() { this.chart.destroy(); }
}

// ---------- Umschalter ----------
/** Sitzt im Flugraum, zeigt den Knopf und tauscht die Ansicht. `on` heißt: Das Cockpit zeichnet dieses Bild. */
export class EgoMode {
  constructor(room) {
    this.room = room; this.on = false; this.busy = false; this.cockpit = null; this.layer = null; this.bridge = null; this.ticket = 0;
    this.button = btn('Cockpit', () => this.toggle(), { ic: 'helm', cls: 'glas egoknopf', tip: 'Zwischen Außenansicht und Cockpit wechseln (Tabulator)' });
    this.check();
  }
  why() { const r = this.room, c = r.f.craft; return obstacle({ webgl: hasWebGL(), ...this.size(), walking: !!r.m.walk, over: r.f.over || !!r.done || !c, crew: c?.crew.length ?? 0 }); }
  size() { return { coarse: matchMedia('(pointer: coarse)').matches, width: innerWidth, height: innerHeight }; }
  /** Knopf ausgrauen, solange etwas im Weg steht. Der Grund steht im Tipp. */
  check() { const w = this.why(); if (w === this.last) return; this.last = w; this.button.classList.toggle('blass', !!w); this.button.setAttribute('aria-disabled', String(!!w)); this.button.dataset.tip = w ?? 'Zwischen Außenansicht und Cockpit wechseln (Tabulator)'; }
  toggle() { if (this.on || this.busy) this.leave(); else this.enter(); }

  async enter() {
    const why = this.why(); if (why) { toast(why + '.', 'info', 'helm'); return; } if (this.on || this.busy) return; const r = this.room, my = ++this.ticket; this.busy = true; this.button.classList.add('laedt');
    // Aufgebaut wird hinter der laufenden 2D-Ansicht, erst das fertige Cockpit wird eingeblendet
    this.layer = h('div.ego', { hidden: true }); r.scene.after(this.layer);
    let cockpit = null; try {
      const { Cockpit } = await import('./cockpit-scene.js'); if (my !== this.ticket) return; this.bridge = new Bridge(r); cockpit = new Cockpit(this.layer, this.bridge, { quality: r.g.S.set.grafik, calm: !!r.g.S.set.ruhig, touch: this.size().coarse, onLost: () => { this.leave(); toast('Die Grafikkarte hat das Cockpit abgegeben. Zurück zur Außenansicht.', 'warn'); }, leave: () => this.leave() }); this.cockpit = cockpit;
      await cockpit.build(); if (my !== this.ticket) return; if (this.why()) { this.leave(); return; }
      if (r.onMap) r.toggleMap(false); this.on = true; this.layer.hidden = false; r.scene.hidden = true; r.el.classList.add('ego-an'); this.button.classList.add('an'); this.button.querySelector('span').textContent = 'Außen'; cockpit.resize(); cockpit.frame(0);
    } catch (e) { console.error(e); if (my === this.ticket) { this.leave(); toast('Das Cockpit ließ sich nicht öffnen. Die Außenansicht läuft weiter.', 'warn'); } } finally { if (my === this.ticket) { this.busy = false; this.button.classList.remove('laedt'); } }
  }
  /** Zurück zur Außenansicht. Gibt alles frei, was die Grafikkarte für das Cockpit hält. */
  leave() {
    this.ticket++; const r = this.room, was = this.on; this.on = false; this.busy = false; this.button.classList.remove('laedt', 'an'); this.button.querySelector('span').textContent = 'Cockpit'; this.cockpit?.dispose(); this.cockpit = null; this.bridge?.destroy(); this.bridge = null; this.layer?.remove(); this.layer = null; r.el.classList.remove('ego-an', 'ego-finger'); if (was) { r.scene.hidden = r.onMap; r.view?.resize(); r.place(); }
  }
  frame(dt) { const r = this.room, c = r.f.craft; if (r.f.over || r.done || r.m.walk || !c?.crew.length) { this.leave(); return; } this.bridge.read(); if (r.view) r.view.air = this.bridge.state.air; // das Windrauschen richtet sich danach
    this.cockpit.frame(dt); }
  resize() { if (this.on && cramped(this.size())) this.leave(); this.cockpit?.resize(); }
  /** Tasten im Cockpit. true heißt: erledigt, die 2D-Konsole soll sie nicht mehr sehen. */
  key(e, down) {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); if (down && !e.repeat) this.toggle(); return true; } if (!this.on) return false;
    if (e.code === 'KeyA') { if (down && !e.repeat) this.bridge.toggleAutopilot(); return true; } if (e.code === 'KeyD') return true; // A und D gehören hier nicht zur Drehung, dafür sind die Pfeile da
    if (e.key === 'F2') { e.preventDefault(); if (down) this.cockpit.hud.toggleMeter(); return true; } return false;
  }
  destroy() { this.leave(); }
}
