// Flugraum: Bild oder Karte, davor die Konsole. Die Simulation steckt in Flight, die Regeln in Mission; hier wird nur bedient.
import { hold, h, btn, icon, fill, confirmBox, dialog, dialogOpen, toast } from './dom.js';
import { face } from './konrad.js';
import { FlightView } from '../render/scene.js';
import { MapView } from '../render/mapview.js';
import { Rose } from '../render/rose.js';
import { begriffe } from './settings.js';
import { itemCanvas } from '../render/itemart.js';
import { portrait } from '../render/people.js';
import { Mission, INSTRUMENTS, WHERE, salvage } from '../game/mission.js';
import { expedition, homeward, landeBei } from '../game/reise.js';
import { landingSpot } from '../game/base.js';
import { gebiete } from '../game/gebiete.js';
import { ascend, circularize, capture, land, landChute, goHome, burnNode, hop, routeHop } from '../sim/autopilot.js';
import { analyze } from '../sim/vessel.js';
import { BODIES, biomeAt, isWater, thOf } from '../data/bodies.js';
import { fallTime } from '../sim/orbit.js';
import { SAMPLES, RARITY, FINDS } from '../data/samples.js';
import { am, auf, des, um } from '../data/sprache.js';
import { climb, needs } from '../game/reach.js';
import { recovered, lostShip, crewSwap, askName, travelPick, tripCheck, placeName, ownPlaces, gebietWahl } from './endings.js';
import { clamp, wrapPi, menge, fmt0, fmt1, fmtMoney, fmtDist, fmtSpeed, fmtDur, fmtClock } from '../core/util.js';
import { sfx, ambience } from '../core/audio.js';
import { EgoMode } from '../ego/bridge.js';

const { abs, min, max, hypot, atan2, sqrt } = Math;
const warpText = (w) => '×' + fmt0(w < 10 ? Math.round(w * 10) / 10 : w);
/** Taste, die wirkt, solange sie gedrückt ist */

/** Zählknopf: ein Druck ein Schritt, beim Halten immer zügiger */
const count = (b, room, fn) => {
  let t = 0, n = 0; const stop = () => { clearTimeout(t); t = 0; room.counting = false; }, go = () => { n++; fn(n < 9 ? 1 : n < 24 ? 5 : 20); t = setTimeout(go, n === 1 ? 360 : 75); };
  b.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* egal */ } stop(); room.counting = true; n = 0; go(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, stop); b.addEventListener('click', (e) => { if (!e.detail) fn(1); }); return b;
};

/** Was jedes Messgerät hier bringt, in Worten */
const messwerte = (l) => l.filter((i) => i.fp).map((i) => `${INSTRUMENTS[i.id].name} ${fmt0(i.fp)}`).join(', ');
export class FlightRoom {
  constructor(app, arg = {}) {
    const g = app.g; this.app = app; this.g = g; this.again = !!arg.again; this.m = arg.mission ?? Mission.resume(g, arg.ship); g.live = this.m; this.f = this.m.f; this.fresh = !!arg.fresh;
    this.held = new Set(); this.touch = { turn: 0, x: 0, jet: false }; this.map = null; this.onMap = false; this.t = 0; this.hud = 0; this.sig = {}; this.paused = false; this.count = null; this.lead = false; this.off = []; this.target = null; this.note = null; this.jump = false;
    const c = this.f.craft; if (this.m.onPad && this.fresh) this.f.ctl.throttle = 1; this.dv = null; if (c.fell) setTimeout(() => this.f.destroy('Unbemannt in die Atmosphäre gefallen'), 400);
    this.build();
  }

  // ---------- Aufbau ----------
  build() {
    const B = (ic, tip, fn, o = {}) => btn('', fn, { ic, tip, label: tip, cls: 'glas ' + (o.cls ?? ''), size: o.size ?? 20 });
    this.scene = h('div.buehne'); this.chart = h('div.buehne', { hidden: true });
    this.eName = h('b', this.f.craft.name); this.ePlace = h('small', ''); this.eClock = h('span.mono', '00:00:00'); this.eWarp = h('b', '×1');
    this.bSlow = btn('', () => this.warpStep(-1), { ic: 'minus', cls: 'glas', tip: 'Zeit langsamer (,)', label: 'Zeit langsamer' }); this.bFast = btn('', () => this.warpStep(1), { ic: 'plus', cls: 'glas', tip: 'Zeit schneller (.)', label: 'Zeit schneller' });
    this.bMap = btn('Karte', () => this.toggleMap(), { ic: 'karte', cls: 'glas karteknopf', tip: 'Zwischen Fenster und Karte wechseln (M)' });
    this.top = h('header.fleiste', B('menue', 'Menü (Esc)', () => this.menu()), h('div.fort', this.eName, this.ePlace), h('div.fuhr', { data: { tip: 'Flugdauer' } }, icon('uhr', 16), this.eClock), h('div.fwarp', { role: 'group', 'aria-label': 'Zeitraffer' }, this.bSlow, this.eWarp, this.bFast), h('div.luft'), (this.ego = new EgoMode(this)).button, this.bMap);
    // Konsole
    const R = (id, label, tip) => { const v = h('b', '–'); this['r' + id] = v; return h('div', { data: { tip }, onclick: () => { sfx('tipp'); this.say(`${label}: ${tip}`, 'normal', 10); } }, h('small', label), v); };
    this.meters = h('div.messwerte', R('Alt', 'Höhe', 'Abstand zum Boden, weiter oben zum mittleren Bodenniveau.'), R('Speed', 'Tempo', 'Wie schnell wir auf unserer Bahn sind.'), R('Vv', 'Steigt', 'Wie schnell wir steigen oder sinken. Heil landet, wer langsam sinkt.'), R('Ap', 'Scheitel', 'Höchster Punkt der Bahn'), R('Pe', 'Tiefpunkt', 'Niedrigster Punkt der Bahn. Liegt er in der Luft oder im Boden, bleibt es kein Umlauf.'), R('Dv', 'Reserve Δv', 'Sprich „Delta v“. Um so viel können wir mit dem Rest im Tank noch schneller oder langsamer werden. Das ist unsere Reichweite.'));
    this.thrBar = h('i'); this.thrTxt = h('b', '0'); this.lever = h('div.hebel', { role: 'slider', tabindex: '0', 'aria-label': 'Schub', 'aria-valuemin': '0', 'aria-valuemax': '100', data: { tip: 'Schub: ziehen, oder W und S. E = voll, Q = aus' } }, this.thrBar, h('span.griff', this.thrTxt));
    const setThr = (e) => { const r = this.lever.getBoundingClientRect(); this.throttle(clamp(1 - (e.clientY - r.top - 12) / (r.height - 24), 0, 1)); }; this.lever.addEventListener('pointerdown', (e) => { e.preventDefault(); try { this.lever.setPointerCapture(e.pointerId); } catch { /* egal */ } this.pull = true; setThr(e); }); this.lever.addEventListener('pointermove', (e) => { if (this.pull) setThr(e); }); for (const t of ['pointerup', 'pointercancel']) this.lever.addEventListener(t, () => { this.pull = false; }); this.lever.addEventListener('keydown', (e) => { const d = { ArrowUp: 0.05, ArrowDown: -0.05, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); this.throttle(this.f.ctl.throttle + d); } });
    this.dial = h('canvas.rose', { data: { tip: 'Ziehen dreht die Nase dorthin. Goldener Pfeil: Nase. Grüner Kreis: Flugrichtung. Grün mit Kreuz: Gegenrichtung, zum Bremsen.' } }); this.rose = new Rose(this.dial); const aim = (e) => { const a = this.rose.angleAt(e); if (a !== null) this.point(a); }; this.dial.addEventListener('pointerdown', (e) => { e.preventDefault(); try { this.dial.setPointerCapture(e.pointerId); } catch { /* egal */ } this.aiming = true; aim(e); }); this.dial.addEventListener('pointermove', (e) => { if (this.aiming) aim(e); }); for (const t of ['pointerup', 'pointercancel']) this.dial.addEventListener(t, () => { this.aiming = false; });
    const mode = (id, text, tip) => { const b = h('button.lage', { type: 'button', 'aria-label': tip, data: { tip, sas: id }, onclick: () => { sfx('tipp'); this.sas(id); } }, text); return b; };
    this.modes = [mode('pro', icon('hoch', 18), 'In Flugrichtung (1)'), mode('retro', icon('runter', 18), 'Gegen die Flugrichtung (2)'), mode('halten', icon('schloss', 18), 'Lage halten (3)'), mode('oben', icon('hoehe', 18), 'Senkrecht nach oben (4)')];
    this.tL = hold(h('button.dreh', { type: 'button', 'aria-label': 'Nach links drehen' }, icon('links', 22)), () => { this.touch.turn = -1; }, () => { this.touch.turn = 0; }); this.tR = hold(h('button.dreh', { type: 'button', 'aria-label': 'Nach rechts drehen' }, icon('rechts', 22)), () => { this.touch.turn = 1; }, () => { this.touch.turn = 0; });
    this.tanks = h('div.tanks'); this.stageTxt = h('b', 'Zünden'); this.stageBtn = h('button.stufe', { type: 'button', onclick: () => this.stage(), data: { tip: 'Nächster Schritt der Rakete (Leertaste)' } }, this.stageTxt, h('kbd', 'Leertaste'));
    this.desk = h('section.konsole', { 'aria-label': 'Flugkonsole' }, this.meters, this.lever, h('div.lagen', this.modes[0], this.modes[1], this.tL), this.dial, h('div.lagen', this.modes[2], this.modes[3], this.tR), h('div.stufung', this.tanks, this.stageBtn));
    // Zu Fuß
    this.eAir = h('i'); this.eJet = h('i'); this.eGap = h('span', ''); this.eBag = h('div.beutel'); this.eHint = h('p.fundspur', { hidden: true }); this.evaMain = h('div.evataten');
    this.feet = h('section.konsole.zufuss', { hidden: true, 'aria-label': 'Außeneinsatz' }, h('div.laufen', hold(h('button.dreh', { type: 'button', 'aria-label': 'Nach links gehen' }, icon('zurueck', 26)), () => { this.touch.x = -1; }, () => { this.touch.x = 0; }), hold(h('button.dreh', { type: 'button', 'aria-label': 'Nach rechts gehen' }, icon('vor', 26)), () => { this.touch.x = 1; }, () => { this.touch.x = 0; })),
      h('div.anzug', h('label', icon('gas', 16), 'Luft', h('div.balken', this.eAir)), h('label', icon('jet', 16), 'Düsen', h('div.balken', this.eJet)), this.eBag, h('div.weg', icon('rakete', 16), this.eGap), this.eHint), hold(h('button.dreh.sprung', { type: 'button', 'aria-label': 'Springen, gehalten: Düsen' }, icon('sprung', 26), h('small', 'Springen')), () => { this.jump = true; this.touch.jet = true; }, () => { this.touch.jet = false; }));
    this.acts = h('div.taten'); this.kBody = h('div.kinhalt'); this.kFace = h('span.kbild', face(40)); this.kText = h('p', ''); this.kHead = h('button.kleiste', { type: 'button', 'aria-expanded': 'true', onclick: () => this.fold() }, this.kFace, this.kText, icon('runter', 18, 'pfeil'));
    this.comp = h('aside.bordrechner', { 'aria-label': 'Bordrechner KONRAD' }, this.kHead, this.kBody); this.card = h('div.probenkarte', { hidden: true }); this.big = h('div.zaehler', { hidden: true, 'aria-live': 'assertive' }); this.lamps = h('div.lampen'); this.chartCard = h('div.kartenblatt', { hidden: true });
    this.chartNav = h('div.kartennavi', { hidden: true }, [['schiff', 'Schiff', 'rakete'], ['hier', 'Bahn', 'umlauf'], ['sonne', 'Sonnensystem', 'karte']].map(([id, t, ic]) => btn(t, () => { if (!this.map) return; if (id === 'hier') this.map.frameAll(); else if (id === 'schiff') { this.map.setFocus('schiff'); this.map.zt = 0.004; } else this.map.setFocus('sonne'); }, { ic, cls: 'glas klein' })));
    this.el = h('main.raum.flug', this.scene, this.chart, this.top, this.lamps, this.chartNav, this.chartCard, this.card, this.big, h('div.funten', h('div.links', this.acts, this.desk, this.feet), this.comp));
    this.el.addEventListener('click', (e) => { if (e.detail) document.activeElement?.blur?.(); }); // sonst drückt die Leertaste den zuletzt geklickten Knopf noch einmal
    if (matchMedia('(max-width: 900px) and (orientation: portrait)').matches) this.fold(!this.m.onPad); // auf der Rampe offen, dort wählt man das Reiseziel
  }
  fold(on) { const v = this.comp.classList.toggle('zu', on); this.kHead.setAttribute('aria-expanded', String(!v)); if (on === undefined) sfx('klick'); if (this.phone) this.place(); }

  shown() {
    this.el.addEventListener('click', (e) => { if (e.detail) e.target.closest('button')?.blur(); }, true); // sonst drückt die Leertaste den zuletzt geklickten Knopf statt zu zünden
    this.view = new FlightView(this.scene, this.g, this.m); this.wire(); this.resize(); this.refresh(true); this.app.konrad.place = 'imflug'; if (this.m.onPad && this.fresh && this.canTravel()) this.travel(); else this.guide('rampe'); if (this.m.walk) this.mode(); if (this.again && !this.f.craft.fell && !this.m.safe()) this.whoFlies();
  }
  /** Nach Titelbild oder Neuladen mitten im Manöver: Das Triebwerk ist aus, also steht die Uhr, bis geklärt ist, wer fliegt. */
  whoFlies() {
    const c = this.f.craft, p = this.programs().find((x) => x.main), v = abs(c.vv) < 1 ? '' : `, wir ${c.vv > 0 ? 'steigen' : 'sinken'} mit ${fmtSpeed(abs(c.vv))}`;
    dialog({ title: 'Wieder an Bord', ic: 'pause', body: h('div.sprech', face(64, 'normal', true), h('p', `Ich habe die Uhr angehalten, das Triebwerk ist aus. Höhe ${this.rAlt.textContent}${v}.${p ? ' Soll ich übernehmen?' : ''}`)), actions: p ? [{ t: p.t, ic: p.ic, cls: 'haupt', fn: p.fn }, { t: 'Selbst fliegen', ic: 'hand', cls: 'hell' }] : [{ t: 'Weiterfliegen', ic: 'play', cls: 'haupt' }] });
  }
  destroy() { this.dead = true; this.g.save(); this.g.live = null; for (const o of this.off) o(); this.ego.destroy(); this.view?.destroy(); this.map?.destroy(); ambience({}); }
  resize() { this.view?.resize(); this.map?.resize(); this.ego.resize(); this.phone = matchMedia('(max-width: 900px) and (orientation: portrait)').matches; this.place(); }
  /** Bildmitte und Kartenrand an die Konsole anpassen */
  /** KONRADs Sprechblase kommt oder geht: Rakete und Karte weichen ihr aus, damit man sieht, wovon er spricht */
  blase() { this.place(); if (this.onMap && this.map && !this.map.sel) this.map.frameAll(); }
  place() { const b = this.app.konrad.place === 'imflug' && this.app.konrad.el?.getBoundingClientRect(), oben = b && this.phone ? b.bottom + 6 : 54, links = b && !this.phone ? b.right : 0; const H = this.el.clientHeight || 1, W = this.el.clientWidth || 1, low = (this.m.walk ? this.feet : this.desk).offsetHeight + 22 + (this.phone ? 60 + (this.comp.classList.contains('zu') ? 0 : this.kBody.offsetHeight) : 0) + (b && this.phone ? this.acts.offsetHeight : 0), side = this.phone ? 0 : W > 900 ? 300 : 230; if (this.view) { this.eye = clamp((oben + H - low) / 2 / H, 0.17, 0.5); this.view.frei = this.phone ? max(0.12, (H - low - oben) / H) : 1; if (!this.placed) this.view.anchor.y = this.eye; this.placed = true; this.view.anchor.x = side ? 0.5 - side / W * 0.32 : 0.5; } if (this.map) Object.assign(this.map.pad, { l: links, r: side, t: oben, b: low }); }

  // ---------- Ereignisse ----------
  say(text, mood = 'normal', s = 7) { this.note = { text, mood, until: this.t + s }; this.sig.k = null; }
  wire() {
    const f = this.f, m = this.m, on = (o, e, fn) => this.off.push(o.on(e, fn)), home = () => f.craft.body.id === 'erde';
    on(f, 'auto-start', () => { this.sig = {}; }); on(f, 'auto-schritt', () => { this.sig.k = null; }); on(f, 'gleich', () => { this.count = 3.2; this.lead = true; });
    on(f, 'auto-ende', ({ error, abort, keep, lit }) => { this.sig = {}; if (this.lead) { this.count = null; this.lead = false; this.big.hidden = true; } if (!abort) m.meta.trip = null; if (/^Ich bleibe in der Umlaufbahn/.test(error ?? '')) m.meta.trap = f.craft.body.id; if (!f.over && this.phone && f.craft.landed && !home()) this.fold(false); if (error) { sfx('nein'); this.say(error + '.', 'sorge', 14); if (this.phone) toast(error + '.', 'warn'); } else if (abort) this.say(keep && lit ? `Sie haben das Steuer, das Triebwerk läuft mit ${fmt0(f.ctl.throttle * 100)} Prozent weiter.` : lit ? 'Sie haben das Steuer, das Triebwerk ist aus.' : 'Sie haben das Steuer. Ich sehe solange aus dem Fenster.'); else { sfx('piep'); if (!f.craft.landed) { const cargo = m.stable() && (m.hasLoad('station') ? 'Station' : m.hasLoad('satellit') ? 'Satellit' : null); if (cargo) this.say(`Wir sind am Ziel. Mit „${cargo} aussetzen“ wird unsere Fracht entladen.`, 'froh', 14); else if (!m.docked || m.docked !== m.stationHere()) this.say('Programm beendet. Was darf es als Nächstes sein?', 'froh'); this.fold(false); } } });
    on(f, 'zuendung', () => { sfx('zuendung'); this.sig = {}; }); on(f, 'trennung', ({ lit }) => { sfx('stufe'); if (lit.length) sfx('zuendung', 0.2); this.sig = {}; if (!f.auto) this.say(lit.length ? 'Stufe getrennt, die nächste brennt.' : 'Stufe getrennt.'); });
    on(f, 'schirme-scharf', () => { sfx('bein'); this.say('Der Fallschirm ist scharf. Er öffnet sich, sobald die Luft ihn trägt.'); this.sig = {}; }); on(f, 'schirm', ({ voll }) => { sfx('schirm'); this.say(voll ? 'Fallschirm voll geöffnet. Ab hier wird es gemütlich.' : 'Der Fallschirm ist halb offen, bis die Luft dichter wird. Bitte festhalten.'); });
    on(f, 'abheben', () => { this.sig = {}; this.say(home() ? 'Wir haben abgehoben.' : 'Abgehoben. Auf Wiedersehen.', 'froh', 5); if (!this.g.S.hints.schub && home() && !f.auto) this.guide('flug'); });
    on(f, 'weltraum', ({ body }) => { this.say(body.id === 'erde' ? 'Weltraum. Die Luft ist hier amtlich zu Ende.' : 'Wir haben die Atmosphäre verlassen.', 'froh'); }); on(f, 'atmosphaere', ({ body }) => { this.say(`Wir tauchen in die Atmosphäre ${des(body.id)} ein.`); });
    on(f, 'soi', ({ body }) => { this.sig = {}; sfx('quindar'); this.say(body.star ? 'Wir kreisen nun um die Sonne, wie alle anderen auch.' : `Wir sind im Bereich ${des(body.id)} angekommen.`, 'froh', 9); if (this.map) { this.map.key = null; this.map.frameAll(); } });
    on(f, 'zerstoert', ({ why }) => { const v = /(\d+) m\/s/.exec(why)?.[1]; if (v) { this.crash = +v; this.rSpeed.textContent = fmtSpeed(+v); } }); // sonst bliebe das Tempo der letzten Ablesung stehen
    on(f, 'gelandet', () => { this.sig = {}; f.stopWarp(); }); on(f, 'stoss', ({ v }) => { if (v > 0.5) sfx('stoss'); }); on(f, 'explosion', ({ main }) => { if (main) sfx('knall'); }); on(f, 'schaden', ({ parts, why }) => { this.sig = {}; sfx('alarm'); this.say(`${why}. Verloren: ${[...new Set(parts)].slice(0, 3).join(', ')}.`, 'sorge', 10); toast(`${why}: ${[...new Set(parts)].slice(0, 2).join(', ')} verloren.`, 'warn'); });
    on(f, 'aufgerichtet', () => { this.sig = {}; sfx('bein'); this.say('Das Schiff steht wieder. Die Winde brauchte vier Stunden, der Stolz etwas länger.', 'froh', 9); });
    on(m, 'gelandet', ({ body, biome, wasser, kippt }) => { const b = body.biomes?.[biome]; this.say(kippt ? 'Gelandet, wenn auch in ungewohnter Lage. Mit der Winde lässt sich das beheben.' : wasser ? 'Gewassert. Die Bergungsmannschaft bringt Handtücher.' : `Gelandet: ${b?.name ?? body.name}${v(this.m.lastHit)}.`, kippt ? 'sorge' : 'froh', 12); this.guide(body.id === 'erde' ? 'daheim' : 'fremd'); });
    const v = (x) => (x ? `, aufgesetzt mit ${fmt1(x)} m/s` : '');
    on(m, 'erstlandung', ({ body, fp }) => toast(`Erste Landung ${auf(body.id)}: +${fmt0(fp)} Forschungspunkte`, 'fp'));
    on(m, 'orbit', (b) => { sfx('quindar2'); this.sig = {}; if (!m.docked) this.say(`Stabile Umlaufbahn ${um(b.id)}.`, 'froh', 9); if (!m.meta.trip) this.guide('orbit'); });
    on(m, 'messung', ({ sum, list, jobs }) => { sfx('messen'); this.sig.a = null; if (!sum && jobs) this.say('Den Ort kennen wir schon, der Auftrag brauchte die Messung trotzdem. Ich habe sie abgeschickt.', 'froh'); else if (!sum) this.say(list.length ? 'Das kennen wir hier schon. An einem neuen Ort lohnt es sich wieder.' : 'Es ist kein Messgerät an Bord.'); else { const t = INSTRUMENTS.bericht.text; toast(`Messung ${WHERE[list[0].where]}: +${fmt0(sum)} Forschungspunkte (${messwerte(list)})`, 'fp'); if (list.some((i) => i.id === 'bericht' && !i.done)) this.say(`Bordbericht: „${t[Math.floor(Math.random() * t.length)]}“`); } });
    on(m, 'probe', ({ s, n, max: mx }) => { sfx(s.rar > 1 ? 'selten' : 'probe'); this.showItem(s, RARITY[s.rar].name, `Beutel: ${n} von ${mx}, im Schiff: ${m.f.craft.samples.length} von ${m.f.craft.slots}`); this.sig = {}; }); on(m, 'fund', (x) => { sfx('selten'); this.showItem(x, 'Fundstück', 'Gehört offensichtlich nicht hierher'); this.sig = {}; });
    on(m, 'voll', ({ schiff, slots }) => { sfx('nein'); toast(schiff ? `Das Schiff fasst nur ${menge(slots, 'Probe', 'Proben')}, mehr passt nicht hinein. Der „Probentresor“ schafft Platz.` : 'Der Beutel ist voll. Im Schiff ist Platz.', 'info', 'stein'); }); on(m, 'verstaut', ({ n }) => { sfx('rasten'); toast(`${n} ${n === 1 ? 'Probe' : 'Proben'} im Schiff verstaut.`, 'gut', 'stein'); });
    on(m, 'aussteigen', () => { sfx('auf'); this.mode(); this.guide('eva'); }); on(m, 'einsteigen', ({ put, left }) => { sfx('rasten'); this.mode(); if (left && !put.length) this.say(`Im Schiff war kein Platz mehr. ${menge(left, 'Probe bleibt', 'Proben bleiben')} hier.`, 'sorge'); else if (put.length) this.say(`${put.length} ${put.length === 1 ? 'Probe' : 'Proben'} verstaut.${left ? ` Für ${left} war kein Platz mehr.` : ''}`, 'froh'); });
    on(m, 'flagge', ({ fl, first, fp }) => { sfx('schirm'); toast((fl.client ? `Die Flagge von „${fl.client}“ weht. Im übertragenen Sinn.` : first ? `Erste Flagge ${auf(fl.body)}.` : 'Flagge gehisst.') + (fp ? ` +${fmt0(fp)} Forschungspunkte` : ''), 'gut', 'flagge'); }); on(m, 'rover', () => { sfx('rasten'); this.sig = {}; this.mode(); }); on(m, 'luft-alle', () => { sfx('alarm'); this.mode(); toast('Die Luft war zu Ende. Der Rettungsdienst hat Sie zum Schiff getragen.', 'warn'); });
    on(m, 'ausgesetzt', ({ s }) => { sfx('selten'); this.sig = {}; this.say(`„${s.name}“ ist ausgesetzt und piepst.`, 'froh', 9); }); on(m, 'rover-da', () => { sfx('bauen'); this.sig = {}; this.say('Der Rover steht bereit. Bitte aussteigen und Platz nehmen.', 'froh'); }); on(m, 'basis', (b) => { sfx('bauen'); this.sig = {}; this.say(`Die Basis „${b.name}“ steht.`, 'froh', 12); this.app.konrad.say(`„${b.name}“ hat Strom, Luft und Kaffee. Material zum Ausbauen liegt bereit.`, { mood: 'froh', actions: [{ t: 'Basis öffnen', ic: 'basis', fn: () => this.toBase(b) }] }); });
    on(m, 'entladen', ({ n }) => { sfx('rasten'); this.sig = {}; toast(`${n} ${n === 1 ? 'Frachtmodul' : 'Frachtmodule'} entladen.`, 'gut', 'kiste'); }); on(m, 'getankt', (t) => { sfx('rasten'); this.sig = {}; this.say(`${fmt1(t)} t getankt.`, 'froh'); }); on(m, 'angedockt', (st) => { sfx('rasten'); this.sig = {}; this.say(`Angedockt an „${st.name}“. Schuhe bitte ausziehen.`, 'froh'); });
    on(m, 'ende', (r) => this.finish(r));
  }
  finish(r) {
    ambience({}); if (this.done) return; this.done = true; this.app.konrad.clear(); const g = this.g; g.live = null;
    if (!r) { this.app.go(this.m.ended === 'abgesagt' ? 'halle' : 'zentrum'); return; }
    if (r.lost) { sfx('fehl', 0.6); setTimeout(() => { if (!this.dead) lostShip(this.app, r, this.m); }, 2300); return; }
    recovered(this.app, r, this.m);
  }
  toBase(b) { if (!this.m.safe()) return; this.done = true; this.m.leave(); this.g.live = null; this.app.go('basis', { id: b.id }); }

  // ---------- Anleitung für die ersten Flüge ----------
  guide(step) {
    const k = this.app.konrad, S = this.g.S, f = this.f, small = this.phone; if (!S.set.hilfe) return;
    if (step === 'rampe' && this.m.onPad) {
      if (this.canTravel()) k.say('Auf Wunsch übernehme ich die ganze Reise: Sie nennen Planet, Basis oder Station, auf Wunsch auch das Landegebiet, ich suche den Starttag und fliege hin. Vorher rechne ich nach, ob der Treibstoff auch für den Rückweg reicht.', { key: 'g-reise', actions: [{ t: 'Reiseziel wählen', ic: 'karte', fn: () => this.travel() }] });
      else if (!S.stats.starts) k.say([...(small ? ['Alles bereit. Der rote Knopf zündet, die Nase halte ich gerade. Oder ich übernehme den ganzen Flug.'] : ['Wir stehen auf der Rampe, der Schub steht auf 100 Prozent. Der rote Knopf oder die Leertaste zündet.', 'Die Nase halte ich gerade. Wer lieber zusieht, überlässt mir den ganzen Flug.'])], { key: 'g-rampe', actions: [{ t: 'Zünden', ic: 'flamme', fn: () => this.stage() }, { t: 'KONRAD fliegt', ic: 'karte', cls: '', fn: () => this.run('Hüpfer', hop) }] });
      else if (S.done.space && !S.done.orbit && f.craft.segs.length > 1) k.say(['Für eine Umlaufbahn muss man vor allem seitwärts schnell werden. In rund 40 km Höhe sind 1.700 m/s gefragt.', 'Das Programm „In die Umlaufbahn“ kippt die Rakete im richtigen Moment und trennt leere Stufen ab.'], { key: 'g-orbit', actions: [{ t: 'Umlaufbahn, bitte', ic: 'umlauf', fn: () => this.run('Umlaufbahn', ascend) }] });
    }
    if (step === 'flug' && f.craft.chutes.length) { S.hints.schub = 1; k.say(`Sobald der Tank leer ist, steigen wir noch eine Weile weiter. Danach macht der rote Knopf${small ? '' : ' oder die Leertaste'} den Fallschirm scharf. Er öffnet sich von selbst, wenn es Zeit ist.`, { key: 'g-flug', ms: 11000 }); }
    if (step === 'daheim') k.say('Willkommen zurück. „Messen“ bringt hier noch Forschungspunkte, „Bergen“ holt Besatzung, Fracht und den größten Teil des Materials heim.', { key: 'g-daheim', mood: 'froh' });
    if (step === 'orbit' && f.craft.body.id === 'erde') k.say('Von hier aus steht das Sonnensystem offen, sofern der Treibstoff reicht. Messen lohnt sich an jedem neuen Ort. Für den Heimweg genügt „Zur Erde zurück“.', { key: 'g-imorbit', mood: 'froh' });
    if (step === 'fremd') k.say([`Wir stehen ${auf(f.craft.body.id)}. Ich gratuliere, in aller Form.`, 'Aussteigen, Steine sammeln, Flagge hissen. Bunte Steine sind seltener. Den Heimweg trete ich erst an, wenn Sie „Zurückfliegen“ drücken.'], { key: 'g-fremd', mood: 'froh' });
    if (step === 'eva') k.say(small ? 'Links laufen, rechts springen. Wer den Sprungknopf hält, fliegt mit den Düsen. Steine liegen überall, der Beutel fasst sechs.' : 'A und D laufen, die Leertaste springt, gehalten zünden die Düsen. E hebt auf, was vor den Füßen liegt. Der Beutel fasst sechs Proben.', { key: 'g-eva' });
  }

  // ---------- Bedienung ----------
  throttle(v) { const f = this.f; if (f.auto) { this.busy(); return; } f.ctl.throttle = clamp(v, 0, 1); if (f.warp > 4) f.stopWarp(); }
  busy() { if (this.t - (this.scold ?? -9) < 4) return; this.scold = this.t; this.say('Ich fliege gerade. „Selbst fliegen“ gibt Ihnen das Steuer.'); }
  sas(id) { const f = this.f; if (f.auto) { this.busy(); return; } f.ctl.sas = f.ctl.sas === id && id !== 'halten' ? 'halten' : id; f.ctl.hold = null; }
  point(a) { const f = this.f, c = f.craft; if (f.auto) { this.busy(); return; } f.ctl.sas = 'ziel'; f.ctl.dir = wrapPi(c.th + a); f.ctl.hold = null; }
  stage() {
    const f = this.f; if (this.done || f.over) return; if (f.auto) { this.busy(); return; }
    if (this.m.onPad && f.craft.plan()?.type === 'zuenden' && this.count === null) { if (f.ctl.throttle < 0.02) f.ctl.throttle = 1; this.count = 3.2; this.app.konrad.hide(); return; }
    if (this.count !== null) { this.count = 0; return; }
    // Volle Stufen verabschiedet man nicht aus Versehen: erst fragen, beim zweiten Druck trennen
    const left = this.wasted(), d = this.t - (this.asked ?? -9); if (left > 0.08 && !(d > 0.35 && d < 4)) { if (d > 0.35) { this.asked = this.t; sfx('nein'); this.say(`Dort sind noch ${fmt0(left * 100)} % Treibstoff im Tank. Ein zweiter Druck trennt trotzdem.`, 'sorge', 4); if (this.phone) toast(`Noch ${fmt0(left * 100)} % Treibstoff. Zum Trennen erneut drücken.`, 'warn'); } return; }
    this.asked = -9; if (!f.stage()) { sfx('nein'); this.say('Da ist nichts mehr, was man auslösen könnte.'); }
  }
  /** Füllstand der Stufe, die der nächste Druck abwerfen würde */
  wasted() { const c = this.f.craft, pl = c.plan(); return pl?.type !== 'trennen' ? 0 : max(0, ...pl.segs.filter((s) => s.parts.some((p) => p.d.fuel)).map((s) => c.segFuel(s))); }
  begin() { const f = this.f; this.m.meta.trip = null; if (f.auto) f.abortAuto(); this.count = null; this.lead = false; this.app.konrad.hide(); this.note = null; sfx('konrad'); if (this.phone) this.fold(true); }
  run(name, gen, ...arg) { const f = this.f; if (this.done || f.over) return; this.begin(); if (this.m.onPad) { this.pending = [name, gen, arg]; this.count = 3.2; return; } f.run(name, gen(f, ...arg)); }
  /** Das Steuer übernehmen. In Bodennähe brennt das Triebwerk weiter, im All schaltet es ab. */
  handOver() { const f = this.f; f.abortAuto(f.phys && f.thrusting && !f.craft.landed); }
  /** Fallschirme von Hand scharf machen. Die Taste gilt immer, auch wenn der rote Knopf gerade dasselbe täte. */
  chute() {
    const f = this.f, c = f.craft, no = (t) => { sfx('nein'); this.say(t); }; if (this.done || f.over) return; if (f.auto) { this.busy(); return; }
    if (!c.chutes.length) no('Es ist kein Fallschirm an Bord.'); else if (!c.chutes.some((p) => p.chute === 0)) no('Der Fallschirm ist schon scharf.'); else if (c.landed) no('Am Boden bleibt der Fallschirm besser in der Dose.'); else if (!c.body.atmo) no(`${auf(c.body.id)[0].toUpperCase() + auf(c.body.id).slice(1)} gibt es keine Luft, die ihn tragen könnte.`);
    else { for (const p of c.chutes) if (p.chute === 0) p.chute = 1; f.emit('schirme-scharf', {}); }
  }
  legs() { const c = this.f.craft; c.legsOut = !c.legsOut; sfx('bein'); this.sig.a = null; }
  warpStep(d) { const f = this.f; if (f.auto) { this.busy(); return; } const l = f.warps(), cur = l.reduce((b, w, i) => (abs(w - f.warp) < abs(l[b] - f.warp) ? i : b), 0), n = clamp(cur + d, 0, l.length - 1); if (l[n] > 4 && f.thrusting) return; sfx('tipp'); f.setWarp(l[n]); if (l[n] > f.maxWarp() * 1.01 && !f.phys) f.setWarp(l.filter((w) => w <= f.maxWarp()).at(-1) ?? 1); }
  toggleMap(on = !this.onMap) {
    if (this.done && on) return; if (on) this.ego.leave(); if (on && !this.map) { this.chart.hidden = false; this.map = new MapView(this.chart, this.g, this.m, { onPick: (p) => this.picked(p), onNode: () => { this.sig.k = null; if (this.phone && this.f.node) this.fold(false); } }); this.map.panels = [...this.top.children, ...this.chartNav.children, this.chartCard, this.card, this.acts, this.desk, this.comp]; this.place(); this.map.frameAll(); this.map.z = this.map.zt; }
    this.onMap = on; this.chart.hidden = !on; this.scene.hidden = on; this.chartNav.hidden = !on; this.chartCard.hidden = true; this.bMap.querySelector('span').textContent = on ? 'Fenster' : 'Karte'; this.bMap.classList.toggle('an', on); this.el.classList.toggle('karte-an', on); if (this.phone) { if (on) this.wasOpen = !this.comp.classList.contains('zu'); this.fold(on ? !this.f.node : !this.wasOpen); } if (on) this.map.resize(); else this.view.resize(); sfx('auf'); if (on) this.app.konrad.say('Ein Tipp auf die eigene Bahn setzt dort ein Manöver. Die Griffe daran machen die Bahn größer, kleiner oder schiefer. Ein Tipp auf einen Himmelskörper zeigt, was dort los ist.', { key: 'g-karte' }); else this.app.konrad.drop('g-karte');
  }
  mode() { const w = !!this.m.walk; this.desk.hidden = w; this.feet.hidden = !w; this.el.classList.toggle('eva', w); this.sig = {}; this.touch.x = 0; this.touch.jet = false; if (w && this.onMap) this.toggleMap(false); if (w) this.fold(true); else if (!this.phone) this.fold(false); if (this.view) this.view.zoom = 1; this.place(); }

  // ---------- Programme des Bordrechners ----------
  /** Vom Boden der Erde aus: reicht es wenigstens bis zum Mond? */
  farReach() { return (this.dv?.dv ?? 0) > needs('mond').orbit * 0.98; }
  /** Lohnt sich die Frage nach dem Reiseziel? Zur eigenen Station über der Erde genügt schon die Umlaufbahn. */
  canTravel() { return this.farReach() || (this.dv?.dv ?? 0) > climb(BODIES.erde) * 0.95 && ownPlaces(this.app, this.m).some((z) => z.b.id === 'erde'); }
  travel() { if (this.done || this.f.over) return; this.app.konrad.hide(); const c = this.f.craft; travelPick(this.app, this.m, (z, o) => this.trip(z, o), { orbit: c.landed && c.body.id === 'erde' ? () => this.run('Umlaufbahn', ascend) : null }); }
  /** Ganze Reise, vom jetzigen Ort bis zur Landung. Das Ziel steht im Logbuch, damit sie sich nach einer Pause fortsetzen lässt. */
  trip(z, o) {
    const { at = null, ...keep } = o, st = z.station, th = z.base ? landingSpot(this.g.S, z.base) : z.gebiet?.th ?? null, name = `Reise ${placeName(z)}`; this.target = z.b.id; const gen = (f) => expedition(f, z.b, { ...keep, at, th, base: !!z.base, dock: st ? () => this.m.dock(st) : null });
    this.pending = null; if (this.m.onPad) { this.begin(); this.f.run(name, gen(this.f)); } else this.run(name, gen); // auf der Rampe zählt die Reise selbst herunter, sobald der Starttag da ist
    this.m.meta.trip = { to: z.b.id, base: z.base?.id, station: st?.id, gebiet: z.gebiet ?? undefined, ...keep }; this.m.meta.trap = o.trap ? z.b.id : null;
  }
  /** Ziel aus dem Logbuch wiederfinden. Basis oder Station könnten inzwischen fehlen. */
  logged(t) { const S = this.g.S; return t && BODIES[t.to] ? { b: BODIES[t.to], base: S.bases.find((x) => x.id === t.base), station: S.stations.find((x) => x.id === t.station), gebiet: t.gebiet ?? null } : null; }
  /** Kommt das Schiff aus eigener Kraft nicht mehr heim? Dann hilft nur noch der Rettungsdienst. */
  stranded() {
    const m = this.m, c = this.f.craft, b = c.body; if (this.f.phys || m.onPad || !m.safe() || m.baseHere() || m.docked && m.stationHere() === m.docked) return false; // an der Basis und an der Station gibt es Treibstoff
    const fuel = c.live.some((p) => p.d.eng && c.hasFuel(p)); if (c.landed) return b.id !== 'erde' && !fuel; if (b.id !== 'erde' || !fuel) return !fuel;
    const o = c.orbit(this.f.ut), low = b.R + b.atmo.h * 0.7; if (!(o.a > 0) || o.rp < low) return false; // von hier fällt es ohnehin in die Luft
    return (this.dv?.dv ?? 0) < sqrt(b.mu * (2 / o.ra - 1 / o.a)) - sqrt(2 * b.mu * low / (o.ra * (o.ra + low)));
  }
  callRescue() {
    const g = this.g, m = this.m, c = this.f.craft, cost = g.rescueCost({ crew: c.crew, body: c.body.id }); if (!g.S.sandbox && g.S.money < cost) { sfx('nein'); this.say(`Der Rettungsdienst verlangt ${fmtMoney(cost)}, so viel ist nicht in der Kasse. Das Schiff kann hier warten, bis wir es uns leisten können.`, 'sorge', 12); return; }
    const men = c.crew.length > 0; confirmBox(men ? 'Rettungsdienst rufen?' : 'Fahrzeug aufgeben?', men ? `Er holt Besatzung und Proben heim und verlangt dafür ${cost ? fmtMoney(cost) : 'nichts'}. Das Schiff bleibt zurück und ist verloren.` : 'Es kostet nichts, aber das Schiff ist mit allem an Bord verloren.', men ? 'Abholen lassen' : 'Aufgeben', () => { m.leave(); const s = g.S.ships.find((x) => x.id === m.meta.id); const e = s ? g.rescue(s) : null; if (e) toast(e + '.', 'warn'); g.save(); }, { ic: 'helm' });
  }
  programs() {
    if (this.f.craft.controlled && this.stranded()) { const men = this.f.craft.crew.length > 0, cost = this.g.rescueCost({ crew: this.f.craft.crew, body: this.f.craft.body.id }); return [{ t: men ? 'Rettungsdienst rufen' : 'Fahrzeug aufgeben', sub: `${men && cost ? fmtMoney(cost) + ', denn der' : 'Der'} Treibstoff reicht nicht mehr nach Hause`, ic: men ? 'helm' : 'zu', fn: () => this.callRescue(), main: men }, ...this.offers().filter((x) => !/^(Zur Erde zurück|Zurückfliegen|Weiterreisen)$/.test(x.t)).map((x) => ({ ...x, main: false }))]; }
    const l = this.offers(), t = this.m.meta.trip, z = this.logged(t), c = this.f.craft; if (!z || !c.controlled || this.m.onPad || c.landed && c.body === z.b && !z.station || z.station && this.m.docked === z.station || !c.live.some((p) => p.d.eng && c.hasFuel(p))) return l;
    for (const x of l) x.main = false; return [{ t: `Weiter ${placeName(z)}`, sub: 'Unterbrochene Reise fortsetzen', ic: 'karte', main: true, fn: () => this.trip(z, { down: t.down, guard: t.guard, trap: t.trap }) }, ...l];
  }
  offers() {
    const m = this.m, f = this.f, c = f.craft, b = c.body, S = this.g.S, out = [], add = (t, sub, ic, fn, o) => out.push({ t, sub, ic, fn, ...o }), R = (name, gen, ...a) => () => this.run(name, gen, ...a); if (!c.controlled) return out;
    const eng = c.live.some((p) => p.d.eng && c.hasFuel(p)), dv = this.dv?.dv ?? 0, thick = b.atmo && b.atmo.rho0 > 0.6, n = b.landable ? needs(b.id) : null, scarce = (need, sub) => (dv < need * 0.97 ? 'Der Treibstoff reicht dafür wohl nicht' : sub);
    // Was schon an Tempo und Höhe da ist, muss der Tank nicht mehr liefern
    const done = c.landed ? 0 : c.speed * 0.95 + sqrt(2 * b.g * max(0, c.alt)) * 0.35, orbitable = dv + done > climb(b) * 0.95, ohne = 'Achtung, es ist kein Fallschirm an Bord', homeSub = c.chutes.length ? 'Kurs Erde und Landung' : ohne;
    // Ohne Schirm verspricht KONRAD keine Landung am Schirm: Mit Beinen und Triebwerk geht es noch, sonst gar nicht
    const schirm = (o2) => { if (c.chutes.length) add('Am Schirm landen', f.phys ? 'Bremsen, Hitzeschild voran, Schirm' : 'Wiedereintritt, Hitzeschild voran, Schirm', 'schirm', R('Landung', landChute), o2); else if (c.legs.length && eng) add('Mit Triebwerk landen', 'Kein Fallschirm an Bord, der Treibstoff muss zum Bremsen reichen', 'landen', R('Landung', landChute), o2); else add('Keine Landung möglich', 'Es ist kein Fallschirm an Bord', 'schirm', () => { sfx('nein'); this.say('Ohne Fallschirm kann ich nicht heil landen. Beim nächsten Mal gehört einer auf die Kapsel.', 'sorge', 10); }, { off: true }); };
    if (c.landed) {
      if (!eng) return out; if (b.id === 'erde') { const far = this.canTravel(); if (far) add('Reiseziel wählen', 'Planet, Basis oder Station, KONRAD fliegt hin', 'karte', () => this.travel(), { main: true }); if (orbitable) add('In die Umlaufbahn', 'Start, Kurve, Stufen, alles inklusive', 'umlauf', R('Umlaufbahn', ascend), { main: !far }); add('Senkrecht hinauf', c.chutes.length ? 'Bis in den Weltraum und am Schirm zurück' : ohne, 'hoehe', R('Hüpfer', hop), { main: !orbitable && c.chutes.length > 0 }); }
      else { add('Zurückfliegen', m.loads().length ? 'Bitte zuerst die Fracht ausladen, sie kostet Treibstoff' : scarce(n.back - n.land, '') || (c.chutes.length ? 'Abheben, Kurs Erde, Landung' : homeSub), 'haus', R('Nach Hause', homeward), { main: (c.crew.length > 0 || c.chutes.length > 0) && !m.loads().length }); add('In die Umlaufbahn', scarce(climb(b), `Abheben und ${um(b.id)} kreisen`), 'umlauf', R('Umlaufbahn', ascend)); } return out;
    }
    if (f.node && f.node.t > f.ut && eng && !f.phys) { const set = hypot(f.node.pro, f.node.rad) > 0.05; add('Manöver ausführen', set ? 'Wie auf der Karte geplant' : 'Erst oben Werte einstellen', 'knoten', set ? R('Manöver', burnNode) : () => { sfx('nein'); this.say('Das Manöver hat noch keine Werte. Mit Plus und Minus stellen Sie sie ein.'); }, { main: set, off: !set }); } // steht von Anfang an da, sonst rutschen die Knöpfe beim ersten Klick unter dem Finger weg
    const o = c.orbit(f.ut), stable = m.stable();
    if (f.phys) {
      const up = eng && orbitable; if (up) add('In die Umlaufbahn', 'Aufstieg übernehmen', 'umlauf', R('Umlaufbahn', ascend), { main: c.vv > 0 });
      if (thick) schirm({ main: !up || c.vv <= 0 }); else if (b.landable) add('Landen', 'Sucht eine ebene Stelle', 'landen', R('Landung', land), { main: !up || c.vv <= 0 }); return out;
    }
    if (!stable && eng) { if (o.a < 0 || o.ra > (b.soi || 1e18)) { if (!b.star) add('Hier einbremsen', `In eine Umlaufbahn ${um(b.id)}`, 'umlauf', R('Einbremsen', capture), { main: true }); } else if (orbitable) add('In die Umlaufbahn', 'Bahn anheben und runden', 'umlauf', R('Umlaufbahn', ascend), { main: c.vv > 0 }); }
    const far = eng && dv > needs('mond').orbit - climb(BODIES.erde); // reicht es wenigstens bis zum Mond?
    const carrier = m.spentCarrier(); if (carrier) add('Flug abschließen', b.id === 'erde' ? 'Der leere Träger verglüht planmäßig' : 'Der leere Träger bleibt zurück', 'haken', () => m.retire(), { main: true });
    if (b.id === 'erde' && !carrier) { const o2 = { main: stable ? !far && c.ev?.type !== 'ein' : c.vv <= 0 || !orbitable }; if (o.a > 0 && o.rp < b.R + b.atmo.h * 0.75) schirm(o2); else add('Zur Erde zurück', c.chutes.length ? 'Bremsschub, Wiedereintritt, Schirm' : ohne, 'landen', R('Landung', landChute), o2); }
    // Empfehlung am Ziel: hinunter, solange der Rückweg danach noch im Tank steckt, sonst heim
    const calm = !out.some((x) => x.main), trap = m.meta.trap === b.id, down = calm && stable && n && !trap && !(m.docked && m.docked === m.stationHere()) && !m.meta.landed.includes(b.id) && (c.legs.length || thick && c.chutes.length) && dv > (c.crew.length ? n.back : n.land) - n.orbit;
    if (b.landable && b.id !== 'erde' && (eng || thick)) {
      const base = S.bases.filter((x) => x.body === b.id); for (const [i, x] of base.slice(0, 2).entries()) add(`Bei „${x.name}“ landen`, thick ? (c.chutes.length ? 'Ungefähr, der Schirm treibt ab' : ohne) : 'Punktlandung neben der Basis', 'basis', () => this.run('Landung', landeBei, landingSpot(S, x)), { main: down && !i });
      add(`Landen ${auf(b.id)}`, trap ? 'Achtung, danach reicht es wohl nicht mehr nach Hause' : thick ? (c.chutes.length ? 'Dichte Luft, der Schirm genügt' : ohne) : scarce(n.land - n.orbit, 'Sucht eine ebene Stelle'), 'landen', R('Landung', thick ? landChute : land), { main: down && !base.length }); const gb = stable ? gebiete(b) : []; if (gb.length && (!thick || c.chutes.length)) add('Landegebiet wählen', `${gb.slice(0, 2).map((g) => g.name).join(', ')}${gb.length > 2 ? ' und andere' : ''}`, 'ziel', () => gebietWahl(this.app, b, (g) => (g ? this.run(`Landung, ${g.name}`, landeBei, g.th, true) : this.run('Landung', thick ? landChute : land)))); const fd = FINDS[b.id]; if (!thick && (S.scan[b.id] ?? 0) >= 1 && !S.finds[b.id]) add('Bei der Auffälligkeit landen', 'Der Satellit hat dort etwas gesehen', 'lupe', () => this.run('Landung', land, wrapPi(thOf(fd.deg) - 60 / b.R)));
    }
    if (b.id !== 'erde' && eng) add('Zurückfliegen', m.hasLoad('satellit') || m.hasLoad('station') ? 'Bitte zuerst die Fracht aussetzen, sie kostet Treibstoff' : n && scarce(n.back - n.land - climb(b), '') || homeSub, 'haus', R('Nach Hause', goHome), { main: calm && stable && !down && c.crew.length > 0 && !m.hasLoad('satellit') && !m.hasLoad('station') });
    if (eng && stable) { add('Weiterreisen', 'Reiseziel wählen, KONRAD fliegt hin', 'karte', () => this.travel(), { main: b.id === 'erde' && c.ev?.type !== 'ein' && !out.some((x) => x.main) }); if (o.e > 0.03) add('Bahn runden', 'Scheitel und Tiefpunkt angleichen', 'rund', R('Kreisbahn', circularize)); }
    return out;
  }
  /** Sinnvolle Sprünge in der Zeit */
  skips() {
    const f = this.f, c = f.craft, out = []; if (c.landed || f.phys || f.auto || !c.rail) return out; const o = c.rail, add = (t, at) => { if (at && at - f.ut > 25 && Number.isFinite(at)) out.push([t, at]); };
    if (f.node && f.node.t > f.ut) add('Manöver', f.node.t - 25); const ev = c.ev; if (ev && ev.type !== 'nix') add({ ein: `Ankunft ${ev.body?.name ?? ''}`, aus: 'Bereich verlassen', boden: 'Tiefflug' }[ev.type] ?? 'Ereignis', ev.t - 2);
    if (o.a > 0) { const lim = ev && ev.type !== 'nix' ? ev.t : Infinity, ap = o.nextAp(f.ut), pe = o.nextPe(f.ut); if (o.e > 0.01) { if (ap < lim) add('Scheitel', ap - 10); if (pe < lim) add('Tiefpunkt', pe - 10); } } else add('Tiefpunkt', o.tp - 30); return out.slice(0, 4);
  }
  drawComputer() {
    const f = this.f, a = f.auto, now = this.note && this.note.until > this.t ? this.note : null, mood = now?.mood ?? 'normal', list = a || this.done ? [] : this.programs(), sk = a ? [] : this.skips(), n = !a && f.node && !f.craft.landed && f.node.t > f.ut ? f.node : null;
    const sig = [a?.name, a?.step, now?.text, list.map((x) => x.t + (x.main ? '*' : '') + (x.off ? '-' : '')).join(), sk.map((x) => x[0]).join(), !!n, this.m.walk ? 1 : 0].join('|'); if (n && this.nodeEls) this.nodeText(n); if (sig === this.sig.k || this.counting) return; this.sig.k = sig; // nicht unter dem Finger umbauen
    fill(this.kFace, face(40, mood, !!now && now !== this.spoken)); if (now && now !== this.spoken) { this.spoken = now; setTimeout(() => this.kFace.querySelector('.kkopf')?.classList.remove('redet'), 1300); }
    this.kText.textContent = a ? a.step || a.name : now?.text ?? (f.over ? 'Das war so nicht vorgesehen.' : this.m.walk ? 'Ich passe hier auf das Schiff auf.' : list.length ? 'Womit kann ich dienen?' : f.craft.landed ? (isWater(f.craft.body, f.craft.th) ? 'Wir schwimmen.' : 'Wir stehen gut.') : 'Alle Systeme laufen normal.'); this.comp.classList.toggle('arbeitet', !!a);
    fill(this.kBody, a ? [h('div.programm', h('small', 'Programm'), h('b', a.name)), btn('Selbst fliegen', () => this.handOver(), { ic: 'hand', cls: 'klein' })] : [n ? this.nodeEditor(n) : null, h('div.programme', list.map((x) => h('button.prog', { type: 'button', class: x.main ? 'main' : x.off ? 'blass' : '', onclick: () => { sfx('klick'); x.fn(); } }, icon(x.ic, 22), h('span', h('b', x.t), h('small', x.sub))))), sk.length ? h('div.spruenge', h('small', 'Vorspulen bis'), sk.map(([t], i) => btn(t, () => { const s = this.skips()[i]; if (s) { sfx('tipp'); f.warpTo(s[1]); } }, { cls: t.startsWith('Ankunft') && !list.some((x) => x.main) ? 'klein haupt' : 'klein' }))) : null]);
  }
  nodeEditor(n) {
    const E = this.nodeEls = { dv: h('b'), t: h('b'), pro: h('b'), rad: h('b') }, step = (k, s) => { n[k] = Math.round((n[k] + s) * 10) / 10; this.nodeText(n); }, shift = (s) => { n.t = max(this.f.ut + 20, n.t + s * this.tStep()); this.nodeText(n); }, key = (ic, label, fn) => count(h('button.knopf.klein', { type: 'button', 'aria-label': label }, icon(ic, 17)), this, fn), row = (label, k) => h('div.knotenzeile', h('span', label), key('minus', label + ' weniger', (x) => step(k, -x)), E[k], key('plus', label + ' mehr', (x) => step(k, x)));
    const el = h('div.knoten', h('header', icon('knoten', 18), h('span', 'Manöver'), E.dv, h('button.zu', { type: 'button', 'aria-label': 'Manöver verwerfen', onclick: () => { this.f.node = null; this.sig.k = null; sfx('weg'); } }, icon('zu', 16))), row('Vorwärts', 'pro'), row('Seitlich', 'rad'), h('div.knotenzeile', h('span', 'Zeitpunkt'), key('minus', 'Früher', (x) => shift(-x)), E.t, key('plus', 'Später', (x) => shift(x)))); this.nodeText(n); return el;
  }
  tStep() { const o = this.f.craft.orbit(this.f.ut); return o.a > 0 ? o.T / 360 : 120; }
  nodeText(n) { const E = this.nodeEls, f = this.f; if (!E) return; E.dv.textContent = fmtSpeed(hypot(n.pro, n.rad)); E.t.textContent = 'in ' + fmtDur(n.t - f.ut); E.pro.textContent = fmt0(n.pro); E.rad.textContent = fmt0(n.rad); }

  // ---------- Aktionen am Ort ----------
  actions() {
    const m = this.m, f = this.f, c = f.craft, out = [], S = this.g.S, add = (t, ic, fn, o = {}) => out.push({ t, ic, fn, ...o }); if (this.done || f.over) return out; const L = (k) => !!m.hasLoad(k);
    if (m.walk) {
      const near = m.near(), atShip = abs(m.gap()) < m.reach(), r = m.rover; if (r) { add('Absteigen', 'rover', () => { if (!m.dismount()) { sfx('nein'); this.say('Bitte erst anhalten.'); } }, { key: 'R', main: true }); return out; }
      if (near) add(near.find ? 'Fundstück nehmen' : 'Aufheben', near.find ? 'lupe' : 'stein', () => m.pick(), { key: 'E', main: true }); if (atShip) { add('Einsteigen', 'rakete', () => m.enter(), { key: 'F', main: !near }); if (m.walk.pack.length) add('Proben verstauen', 'kiste', () => m.drop(), { key: 'B', tip: 'Legt die Proben aus dem Beutel ins Schiff. Weggeworfen wird nichts.' }); if (m.canUpright()) add('Schiff aufrichten', 'bein', () => m.upright(), { key: 'H' }); } if (m.roverHere()) add('Aufsteigen', 'rover', () => m.mount(), { key: 'R' });
      if (!S.flags.some((x) => x.body === m.walk.body.id && abs(wrapPi(x.th - m.walk.th)) * m.walk.body.R < 12) && (c.body.id !== 'erde')) add('Flagge hissen', 'flagge', () => m.flag(), { key: 'G' }); return out;
    }
    if (c.landed && c.body.id === 'erde' && !m.onPad) { const w = salvage(c); add(S.sandbox ? 'Bergen' : `Bergen, +${fmtMoney(w.val)}`, 'bergen', () => { sfx('stempel'); m.recover(); }, { main: true, key: 'Enter', tip: `Bringt ${fmt0(w.k * 100)} % des Materialwerts. Je näher am Startplatz, desto mehr, höchstens 90 %.` }); }
    if (m.canUpright()) add('Schiff aufrichten', 'bein', () => m.upright(), { key: 'H' });
    const ins = m.instruments(), neu = ins.reduce((s, i) => s + i.fp, 0), job = ins.some((i) => i.job); if (ins.length && !m.onPad) add(['Messen', job ? 'für den Auftrag' : null].filter(Boolean).join(' ') + (neu ? `, +${fmt0(neu)} FP` : ''), 'thermo', () => m.measure(), { tip: neu ? `${messwerte(ins)}. Jedes Gerät zählt an jedem Ort einmal, ferne Welten bringen mehr.` : 'Hier ist schon alles gemessen.', key: 'T', dim: !neu && !job, main: job || !!neu && c.landed && c.body.id !== 'erde' && !m.canExit() });
    if (m.canExit() && !m.onPad) add('Aussteigen', 'helm', () => this.exit(), { key: 'F', main: c.body.id !== 'erde' }); if (c.landed && c.live.some((p) => p.d.drill) && c.body.id !== 'erde') add('Bohren', 'erz', () => { if (!m.drill()) { sfx('nein'); this.say(m.drills >= 3 ? 'Dieses Loch ist ausgeschöpft. Ein neuer Landeplatz hätte neuen Boden.' : 'Es ist kein Platz für weitere Proben.'); } }, { dim: !m.canDrill() });
    const st = m.stable(); if (L('satellit')) add('Satellit aussetzen', 'satellit', () => (m.stable() ? m.deploySat() : this.need()), { dim: !st, main: st && c.body.id !== 'x' }); if (L('station')) add('Station aussetzen', 'station', () => (m.stable() ? askName('Neue Orbitalstation', `Nest ${S.stations.length + 1}`, (n) => m.deployStation(n)) : this.need()), { dim: !st, main: st });
    if (L('rover') && c.landed) add('Rover abladen', 'rover', () => m.deployRover(), { main: c.body.id !== 'erde' }); if (L('basis') && c.landed && c.body.id !== 'erde') add('Basis errichten', 'basis', () => { if (!m.canFound()) { sfx('nein'); this.say('Hier geht es nicht. Entweder ist es zu nass, oder nebenan steht schon eine Basis.', 'sorge'); return; } askName(`Neue Basis ${auf(c.body.id)}`, ['Heimweh', 'Tranquilitas', 'Neu-Bochum', 'Nordstern', 'Weitblick', 'Schrebergarten', 'Außenstelle'][S.bases.length % 7], (n) => m.deployBase(n)); }, { main: true, dim: !m.canFound() });
    const b = m.baseHere(); if (b) { if (L('material') || L('vorrat')) add('Entladen', 'kiste', () => m.unload(b), { main: true }); const pad = Object.values(b.grid).some((x) => x.m === 'rampe' && x.t <= 0); if (pad && c.fuel < c.fuelMax - 50) add('Betanken', 'zapfsaeule', () => { const n = m.refuel(b.res.treibstoff); b.res.treibstoff = max(0, b.res.treibstoff - n); if (n < 0.05) this.say('Der Tank der Basis ist leer.'); }, { dim: b.res.treibstoff < 0.1 }); add('Besatzung', 'leute', () => crewSwap(this.app, m, b, () => { this.sig = {}; })); if (b.samples.length) add(`${b.samples.length} Proben laden`, 'stein', () => { const n = m.loadSamples(b); sfx(n ? 'rasten' : 'nein'); toast(n ? `${n} Proben geladen.` : 'Der Laderaum für Proben ist voll.', n ? 'gut' : 'info', 'stein'); this.sig = {}; }); add('Zur Basis', 'haus', () => this.toBase(b)); }
    const s = m.stationHere(); if (s) { if (m.docked !== s) add('Andocken', 'station', () => { const e = m.dock(s); if (e) { sfx('nein'); this.say(e + '.', 'sorge'); } }); else { if (c.fuel < c.fuelMax - 50) add(`Betanken, ${fmt1(s.fuel)} t`, 'zapfsaeule', () => { const n = m.refuel(s.fuel); s.fuel = max(0, s.fuel - n); if (n < 0.05) this.say('Der Tank der Station ist leer.'); }, { dim: s.fuel < 0.1 }); add('Besatzung', 'leute', () => crewSwap(this.app, m, s, () => { this.sig = {}; })); } }
    if (this.gliding()) add('Vorspulen bis zum Boden', 'schnell', () => { sfx('tipp'); f.warpTo(f.ut + fallTime(c) + 90); }, { main: true });
    if (c.legs.length && !(c.landed && c.legsOut)) add(c.legsOut ? 'Beine einfahren' : 'Beine ausfahren', 'bein', () => this.legs(), { key: 'L' }); if (!c.landed && c.chutes.some((p) => p.chute === 0) && c.body.atmo && c.plan()?.type !== 'schirme') add('Schirm scharf machen', 'schirm', () => this.chute(), { key: 'P' }); if (m.onPad) add('Start absagen', 'zu', () => m.scrub());
    return out;
  }
  /** Hängen wir von Hand am Schirm, und ist es noch ein Stück bis zum Boden? Die 90 Sekunden Zugabe beim Vorspulen braucht der ganz geöffnete Schirm, die Landung hält die Uhr an. */
  gliding() { const f = this.f, c = f.craft; return !f.auto && !c.landed && !f.warpEnd && f.phys && c.vv < -1 && c.agl > 260 && c.speed < 260 && c.chutes.some((p) => (p.chute === 2 || p.chute === 3) && p.dep > 0.01); }
  need() { sfx('nein'); this.say('Dafür braucht es eine stabile Umlaufbahn außerhalb der Atmosphäre.'); }
  exit() {
    const m = this.m, l = m.f.craft.crew.filter((id) => !id.startsWith('gast:')).map((id) => this.g.person(id)).filter(Boolean); if (l.length < 2) { m.exit(l[0]?.id); return; }
    const d = dialog({ title: 'Wer steigt aus?', ic: 'helm', body: h('div.leute.hell', l.map((p) => h('button.mensch', { type: 'button', onclick: () => { d.close(); m.exit(p.id); } }, portrait(p, 46), h('span', h('b', p.name), h('small', `Forschung ${p.skill.forschung}, ${p.trips} Reisen`))))) });
  }
  drawActions() {
    const l = this.actions(), sig = l.map((a) => a.t + (a.dim ? '-' : '') + (a.main ? '*' : '')).join('|'); this.keys = Object.fromEntries(l.filter((a) => a.key).map((a) => [a.key.toLowerCase(), a.fn])); if (sig === this.sig.a) return; this.sig.a = sig;
    fill(this.acts, l.map((a) => btn(a.t, () => { a.fn(); this.sig.a = null; }, { ic: a.ic, tip: a.tip, key: this.phone ? null : a.key === 'Enter' ? '↵' : a.key, cls: (a.main ? 'haupt' : 'glas') + (a.dim ? ' blass' : '') })));
  }
  showItem(x, kind, foot) { const c = this.card; this.app.konrad.hide(); c.hidden = false; clearTimeout(this.cardT); fill(c, itemCanvas(x, 76, 2), h('div', h('small', { class: 'r' + (x.rar ?? 3) }, kind), h('b', x.name), h('p', x.text), h('small', foot))); c.classList.remove('neu'); void c.offsetWidth; c.classList.add('neu'); this.cardT = setTimeout(() => { c.hidden = true; }, 6500); }
  /** Himmelskörper oder Schiff auf der Karte angetippt */
  check(z) { tripCheck(this.app, this.m, z, (q, o) => this.trip(q, o)); }
  mayGo(p) { const x = p.base ?? p.station; return x && !this.f.auto && (this.m.stable() || this.m.onPad && this.canTravel()) ? ownPlaces(this.app, this.m).find((z) => (z.base ?? z.station) === x) : null; }
  picked(p) {
    const c = this.chartCard; if (!p || p.self) { c.hidden = true; return; } c.hidden = false; const S = this.g.S;
    if (p.body) { const b = p.body, here = this.f.craft.body, can = !this.f.auto && (this.m.stable() || this.m.onPad && this.canTravel()) && b !== here && !b.star && (routeHop(here, b) || here.par?.par); fill(c, h('header', h('b', b.name), h('button.zu', { type: 'button', 'aria-label': 'Schließen', onclick: () => { c.hidden = true; } }, icon('zu', 16))), h('p', b.info), h('p.matt', [`Schwerkraft ${fmt1(b.g / 9.81)} g`, b.atmo ? 'mit Luft' : b.star ? null : 'ohne Luft', S.visited[b.id] ? 'schon besucht' : null].filter(Boolean).join(', ')), h('div.zeile', btn('Zentrieren', () => this.map.setFocus(b.id), { cls: 'klein', ic: 'ziel' }), can ? btn('Hinfliegen', () => { c.hidden = true; this.check({ b }); }, { cls: 'klein haupt', ic: 'karte' }) : null)); return; }
    const o = p.ship ?? p.base ?? p.station ?? p.sat; fill(c, h('header', h('b', o?.name ?? ''), h('button.zu', { type: 'button', 'aria-label': 'Schließen', onclick: () => { c.hidden = true; } }, icon('zu', 16))), h('p', p.ship ? 'Eines unserer Schiffe.' : p.base ? `Basis mit ${o.crew.length} Bewohnern.` : p.station ? `Orbitalstation, Ausbaustufe ${o.lvl}.` : 'Satellit im Dienst.'), this.mayGo(p) ? h('div.zeile', btn('Hinfliegen', () => { c.hidden = true; this.check(this.mayGo(p)); }, { cls: 'klein haupt', ic: 'karte' })) : null);
  }

  // ---------- Menü ----------
  menu() {
    const m = this.m, f = this.f; if (this.done) return; const ok = m.safe() && !f.over, d = dialog({ title: 'Flugpause', ic: 'pause', body: [h('p', ok ? 'Das Schiff kann allein zurechtkommen. Sie finden es später im Kontrollzentrum.' : 'Das Schiff ist auf dem Weg zum Boden. Allein lassen kann man es in dieser Lage nicht.')], actions: [{ t: 'Weiterfliegen', ic: 'play', cls: 'haupt' }, m.onPad ? { t: 'Start absagen', ic: 'zu', fn: () => m.scrub() } : { t: 'Ins Raumfahrtzentrum', ic: 'haus', off: !ok, fn: () => m.leave() }, { t: 'Begriffe und Zeichen', ic: 'info', fn: () => begriffe() }, { t: 'Einstellungen', ic: 'regler', fn: () => this.app.settings() }, !m.onPad && !(f.craft.landed && f.craft.body.id === 'erde') ? { t: 'Fahrzeug aufgeben', ic: 'warn', fn: () => dialog({ title: 'Wirklich aufgeben?', ic: 'warn', body: h('p', 'Das Fahrzeug geht mit allem verloren, was darin liegt. Die Besatzung holt der Rettungsdienst, gegen Gebühr.'), actions: [{ t: 'Aufgeben', cls: 'haupt', fn: () => f.destroy('Aufgegeben') }, { t: 'Doch nicht', cls: 'hell' }] }) } : null].filter(Boolean) }); return d;
  }

  // ---------- Tasten ----------
  key(e, down) {
    if (this.ego.key(e, down)) return;
    const k = e.key.toLowerCase(), code = e.code; if ((k === ' ' || k === 'enter') && e.target.closest?.('button')) return; // per Tabulator angewählter Knopf
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault(); if (down) this.held.add(code); else this.held.delete(code); if (!down || e.repeat) return; const f = this.f;
    if (k === 'escape') { this.menu(); return; } if (k === 'm') { this.toggleMap(); return; } if (k === 'k') { this.fold(); return; } if (this.done) return; if (k === ',' || k === '-') { this.warpStep(-1); return; } if (k === '.' || k === '+') { this.warpStep(1); return; }
    if (k === '0') { f.stopWarp(); return; }
    if (this.keys?.[k]) { e.preventDefault(); this.keys[k](); this.sig.a = null; return; } const no = this.f.over ? null : this.whyNot(k); if (no) { sfx('nein'); this.say(no); return; } if (this.m.walk) { if (code === 'Space' || k === 'w' || k === 'arrowup') this.jump = true; return; }
    if (code === 'Space') { this.stage(); return; } if (k === 'e') this.throttle(1); if (k === 'q') this.throttle(0); if (k === 'p') this.chute(); if ('1234'.includes(k)) this.sas(['pro', 'retro', 'halten', 'oben'][+k - 1]);
  }
  /** Warum eine Taste gerade nichts bewirkt. Schweigen ließe offen, ob man etwas falsch macht. */
  whyNot(k) {
    const m = this.m, c = this.f.craft, w = m.walk; if (w && m.rover) return ['e', 'f', 'g', 'b'].includes(k) ? 'Vom Rover aus geht das nicht. Bitte erst absteigen, mit R.' : null;
    if (w) return { e: 'Hier liegt nichts, was sich aufheben ließe.', f: `Zum Einsteigen bitte näher heran, das Schiff steht ${fmtDist(abs(m.gap()))} weiter ${m.gap() > 0 ? 'links' : 'rechts'}.`, g: c.body.id === 'erde' ? 'Auf der Erde wehen schon genug Flaggen.' : 'Hier weht schon eine Flagge. Ein paar Schritte weiter ist Platz für die nächste.', b: w.pack.length ? 'Den Beutel leeren wir am Schiff.' : 'Der Beutel ist leer.', r: 'Hier steht kein Rover.', t: 'Gemessen wird vom Schiff aus.' }[k] ?? null;
    return { f: !c.crew.some((id) => !id.startsWith('gast:')) ? 'Es ist niemand an Bord, der aussteigen könnte.' : m.onPad ? 'Auf der Rampe bleibt die Luke zu.' : c.landed ? 'Aussteigen geht hier nicht.' : 'Aussteigen geht erst nach der Landung.', g: 'Flaggen hisst man zu Fuß. Nach der Landung bitte erst aussteigen, mit F.', t: m.onPad ? 'Auf der Rampe ist längst alles gemessen.' : 'Es ist kein Messgerät an Bord.', l: c.legs.length ? 'Am Boden bleiben die Landebeine draußen.' : 'Dieses Schiff hat keine Landebeine.', b: 'Der Beutel gehört zum Spaziergang.', r: 'Ein Rover fährt nur am Boden, und nur zu Fuß steigt man auf.' }[k] ?? null;
  }
  blur() { this.held.clear(); this.touch.turn = 0; this.touch.x = 0; this.touch.jet = false; }

  // ---------- Takt ----------
  frame(dt) {
    if (!this.view || this.dead) return; this.t += dt; const f = this.f, m = this.m, H = this.held, stop = dialogOpen() && !this.done;
    const x = (H.has('KeyD') || H.has('ArrowRight') ? 1 : 0) - (H.has('KeyA') || H.has('ArrowLeft') ? 1 : 0);
    if (!stop) {
      if (this.count !== null) this.countdown(dt);
      if (m.walk) { const up = H.has('Space') || H.has('KeyW') || H.has('ArrowUp') || this.touch.jet; m.stepOut(min(dt, 0.05), { x: clamp(x + this.touch.x, -1, 1), jump: this.jump, jet: up, brake: H.has('KeyS') || H.has('ArrowDown') }); this.jump = false; f.ctl.turn = 0; this.footsteps(); }
      else if (!f.over) { const turn = clamp(x + this.touch.turn, -1, 1); if (turn && f.auto) this.busy(); f.ctl.turn = f.auto ? 0 : turn; const t = (H.has('KeyW') || H.has('ArrowUp') || H.has('ShiftLeft') ? 1 : 0) - (H.has('KeyS') || H.has('ArrowDown') || H.has('ControlLeft') ? 1 : 0); if (t && !this.count) { if (f.auto) this.busy(); else this.throttle(f.ctl.throttle + t * dt * 0.75); } }
      f.update(dt);
    }
    if (this.dead) return; if (this.ego.on) this.ego.frame(dt); else if (this.onMap) this.map.frame(dt); else { this.view.anchor.y += (this.eye - this.view.anchor.y) * (1 - Math.exp(-dt * 7)); this.view.frame(dt); }
    this.instrument(); if ((this.hud += dt) > 0.09) { this.hud = 0; this.refresh(); } this.sound();
  }
  countdown(dt) {
    const a = Math.ceil(this.count); this.count -= dt; const n = Math.ceil(this.count); if (n !== a || this.big.hidden) { this.big.hidden = false; this.big.textContent = n > 0 ? String(min(3, n)) : 'Zündung'; if (n > 0) sfx('piep'); this.big.classList.remove('puls'); void this.big.offsetWidth; this.big.classList.add('puls'); }
    if (this.count <= 0) { this.count = null; sfx('start'); setTimeout(() => { this.big.hidden = true; }, 700); if (this.pending) { const [name, gen, arg] = this.pending; this.pending = null; this.f.run(name, gen(this.f, ...arg)); } else if (!this.lead) this.f.stage(); this.lead = false; }
  }
  footsteps() { const w = this.m.walk; if (!w || this.m.rover) return; const s = Math.floor(abs(w.step) / 0.8); if (w.ground && s !== this.lastStep) { this.lastStep = s; sfx('schritt'); } if (!w.ground && this.wasGround) sfx('sprung'); if (w.ground && !this.wasGround && w.land > 1.5) sfx('stoss'); this.wasGround = w.ground; }
  sound() {
    if ((this.sn = (this.sn ?? 0) + 1) % 4) return; const f = this.f, c = f.craft, w = this.m.walk; if (f.over || this.done || !c) { ambience({}); return; } const q = 0.5 * (c.rho ?? 0) * c.speed ** 2;
    ambience({ thrust: f.thrusting && !this.paused ? clamp(sqrt((c.tF ?? 0) / 9e5), 0.18, 1) : 0, air: this.view.air ?? 0, rush: c.landed ? 0 : clamp(q / 22e3, 0, 1) * (f.phys ? 1 : 0), jet: w?.jetOn ? 1 : 0 });
  }

  // ---------- Anzeigen ----------
  instrument() {
    const f = this.f, c = f.craft; if (this.m.walk || !c || this.desk.hidden) return; const th = c.th, col = biomeAt(c.body, th)?.col[1] ?? c.body.col[1], nv = f.node && f.node.t > f.ut && !c.landed ? f.nodeVec() : null, sas = f.ctl.sas;
    this.rose.draw({ nose: wrapPi(c.dir - th), vel: c.landed || c.speed < 0.6 ? null : wrapPi(atan2(c.vy, c.vx) - th), node: nv && hypot(nv.x, nv.y) > 0.05 ? wrapPi(atan2(nv.y, nv.x) - th) : null, want: sas === 'ziel' && f.ctl.dir !== undefined ? wrapPi(f.ctl.dir - th) : null, air: this.view.air ?? 0, ground: col });
    const t = Math.round(f.ctl.throttle * 100); if (t !== this.lastThr) { this.lastThr = t; this.thrTxt.textContent = t; this.lever.style.setProperty('--k', t / 100); this.lever.setAttribute('aria-valuenow', t); }
  }
  refresh(force) {
    const f = this.f, m = this.m, c = f.craft, set = (e, t) => { if (e.textContent !== t) { e.textContent = t; e.classList.toggle('lang', t.length > 10); e.classList.toggle('eng', t.length > 8); } }; if (!c) return; if (force) this.sig = {};
    const b = c.body, o = c.landed || f.over ? null : f.orbitInfo, agl = c.landed ? 0 : c.agl, low = b.terr && agl < 2e4; set(this.eClock, fmtClock(f.ut - m.meta.launch)); const w = f.auto || f.warpEnd ? f.lastWarpTotal : min(f.warp, f.phys ? f.warps().at(-1) : f.maxWarp()); set(this.eWarp, warpText(w)); this.eWarp.classList.toggle('schnell', w > 1.05);
    const wo = m.onPad ? 'Startrampe' : c.landed ? `${b.name}, ${biomeAt(b, c.th)?.name ?? 'am Boden'}` : f.phys && b.atmo && c.alt < b.atmo.h ? `${b.name}, Atmosphäre` : m.stable() ? `${this.phone ? 'Kreist' : 'Umlaufbahn'} ${um(b.id)}` : b.star ? 'Unterwegs im Sonnensystem' : `Freier Flug ${am(b.id)}`; set(this.ePlace, m.walk ? `${b.name}, ${biomeAt(b, m.walk.th)?.name ?? ''}` : wo);
    if (this.t - (this.dvT ?? -9) > (f.thrusting ? 0.6 : 2.5) || force) { this.dvT = this.t; try { this.dv = analyze(c); } catch { this.dv = null; } }
    set(this.rAlt, fmtDist(max(0, low ? agl : c.alt))); set(this.rSpeed, fmtSpeed(this.crash ?? (c.landed ? 0 : c.speed))); const vv = c.landed ? 0 : c.vv; set(this.rVv.previousSibling, vv < -0.5 ? 'Sinkt' : 'Steigt'); set(this.rVv, fmtSpeed(abs(vv))); this.rVv.classList.toggle('rot', vv < -13 && agl < 900 && !c.landed);
    const esc = o && (o.e >= 1 || o.ap > (b.soi || 1e18)); const off = low ? agl - c.alt : 0; set(this.rAp, o ? (esc ? 'offen' : fmtDist(max(low ? agl : -Infinity, o.ap + off))) : '–'); set(this.rPe, o ? (o.pe < 0 || o.pe + off < 0 ? 'im Boden' : fmtDist(o.pe + off)) : '–');
    // off: In Bodennähe zählen alle drei Höhen ab dem Gelände, sonst läge der Scheitel unter dem Tiefpunkt
    this.rPe.classList.toggle('gut', !!o && m.stable()); set(this.rDv, this.dv ? fmt0(this.dv.dv) + ' m/s' : '–');
    for (const x of this.modes) x.classList.toggle('an', f.ctl.sas === x.dataset.sas); this.el.classList.toggle('auto', !!f.auto);
    this.drawTanks(); this.drawActions(); this.drawComputer(); this.drawLamps(c, b, agl); this.ego.check(); if (m.walk) this.drawFeet();
  }
  drawTanks() {
    const c = this.f.craft, pl = c.plan(), fuel = c.segs.filter((s) => s.parts.some((p) => p.d.fuel)).sort((a, b) => a.depth - b.depth || a.i - b.i), sig = fuel.map((s) => s.i + ':' + s.depth).join() + c.live.length; const name = { zuenden: 'Zünden', trennen: 'Trennen', schirme: 'Schirm' }[pl?.type] ?? 'Fertig', sure = this.t - (this.asked ?? -9) < 4; if (this.stageTxt.textContent !== (sure ? 'Wirklich?' : name)) this.stageTxt.textContent = sure ? 'Wirklich?' : name; this.stageBtn.classList.toggle('leer', !pl); this.stageBtn.classList.toggle('dran', !!pl && !this.f.auto && (this.m.onPad || !this.f.thrusting && !c.landed && this.f.phys));
    if (sig !== this.sig.t) { this.sig.t = sig; const rows = new Map(); for (const s of fuel) { const k = s.depth + (s.engines.some((e) => e.d.eng.solid) ? 'b' : ''); rows.set(k, [...(rows.get(k) ?? []), s]); } this.tankRows = [...rows.values()].slice(0, 5).map((l) => ({ l, i: h('i') })); fill(this.tanks, this.tankRows.map((r) => h('div.tank', { data: { tip: r.l.length > 1 ? 'Treibstoff in den Seitenstufen' : r.l[0].depth ? 'Treibstoff dieser Stufe' : 'Treibstoff der letzten Stufe' } }, r.i))); }
    for (const r of this.tankRows ?? []) { const k = r.l.reduce((s, x) => s + c.segFuel(x), 0) / r.l.length, on = r.l.some((s) => s.engines.some((e) => e.fire > 0)); r.i.style.width = k * 100 + '%'; r.i.className = on ? 'brennt' : k < 0.02 ? 'leer' : ''; }
  }
  drawLamps(c, b, agl) {
    const f = this.f, l = []; if (!f.over && !this.done) { if (!c.landed && c.hot > 0.62) l.push(['flamme', `Hitze ${fmt0(c.hot * 100)} %`, c.hot > 0.85]); if (c.gee > 4.5 && f.phys && !c.landed) l.push(['tempo', `${fmt1(c.gee)} g`, c.gee > 9]); if (!c.landed && f.phys && c.vv < -40 && agl < 3000 && !c.chutes.some((h2) => h2.chute > 0 && h2.dep > 0) && !f.auto) l.push(['warn', 'Boden kommt näher', true]); const w = this.m.walk; if (w && w.air < 60 && abs(this.m.gap()) > 10) l.push(['gas', `Luft für ${fmt0(w.air)} s`, w.air < 30]); if (!c.landed && !f.phys && c.ev?.type === 'boden' && !f.auto) l.push(['landen', `Bodennähe in ${fmtDur(c.ev.t - f.ut)}`, false]); }
    const sig = l.map((x) => x[1] + x[2]).join('|'); if (sig === this.sig.l) return; this.sig.l = sig; fill(this.lamps, l.map(([ic, t, bad]) => h('span', { class: bad ? 'rot' : '' }, icon(ic, 17), t)));
  }
  drawFeet() {
    const m = this.m, w = m.walk, r = m.rover, S = this.g.S, gap = m.gap(), set = (e, t) => { if (e.textContent !== t) e.textContent = t; }, k = w.air / w.airMax; this.eAir.style.width = k * 100 + '%'; this.eAir.style.background = k < 0.2 ? 'var(--danger)' : 'var(--secondary)'; this.eJet.style.width = w.jet * 100 + '%'; this.eJet.style.background = 'var(--accent)';
    set(this.eGap, abs(gap) < m.reach() ? 'Schiff in Reichweite' : `Schiff ${fmtDist(abs(gap))} ${gap > 0 ? 'links' : 'rechts'}${r ? `, ${fmt0(abs(r.v) * 3.6)} km/h` : ''}`); const f = FINDS[w.body.id], known = (S.scan[w.body.id] ?? 0) >= 1 && f && !S.finds[w.body.id] && !m.held?.[w.body.id]; this.eHint.hidden = !known; if (known) { const d = wrapPi(thOf(f.deg) - w.th) * w.body.R; set(this.eHint, abs(d) < 25 ? 'Die Auffälligkeit ist ganz nah' : `Auffälligkeit ${fmtDist(abs(d))} ${d > 0 ? 'rechts' : 'links'}`); }
    const sig = w.pack.join(); if (sig !== this.sig.b) { this.sig.b = sig; fill(this.eBag, Array.from({ length: 6 }, (_, i) => { const id = w.pack[i], it = id && (id.startsWith('fund.') ? FINDS[id.slice(5)] : SAMPLES[id]); return h('span', { data: it ? { tip: it.name } : {} }, it ? itemCanvas(it, 26, 2) : null); })); }
  }
}
