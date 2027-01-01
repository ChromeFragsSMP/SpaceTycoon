// Einstieg: Spielstand laden, Räume wechseln, Zeit und Klang im Takt halten.
import { Game } from './game/game.js';
import { neugruendung, newState, newSandbox, load, wipe, storable } from './game/state.js';
import { MODULES } from './data/modules.js';
import { Emitter, DAY, clamp, fmt0, fmtMoney, fmtDate, prozent } from './core/util.js';
import { schub } from './data/wirtschaft.js';
import { bild, datum, jetzt } from './core/takt.js';
import { h, btn, icon, toast, initClicks, initTips, hideTip, dialogOpen, closeTop, closeAll } from './ui/dom.js';
import { Konrad } from './ui/konrad.js';
import { wake, sfx, setVolume, setMood, tickMusic, ambience } from './core/audio.js';
import { Title } from './ui/title.js';
import { Hub } from './ui/hub.js';
import { Hangar } from './ui/hangar.js';
import { Lab } from './ui/lab.js';
import { Orders } from './ui/orders.js';
import { Control } from './ui/control.js';
import { BaseRoom } from './ui/baseroom.js';
import { Museum } from './ui/museum.js';
import { Crew } from './ui/crew.js';
import { FlightRoom } from './ui/flight.js';
import { settings } from './ui/settings.js';
import { betrag, willkommen } from './ui/willkommen.js';
import { feiere } from './ui/feier.js';
import { FEIER } from './data/anreize.js';
import { einrichten } from './render/atelier.js';
import { Konto } from './ui/konto.js';

const ROOMS = { titel: Title, zentrum: Hub, halle: Hangar, labor: Lab, auftraege: Orders, kontrolle: Control, basis: BaseRoom, museum: Museum, crew: Crew, flug: FlightRoom };
const MUSIC = { titel: 'weltall', flug: 'weltall', halle: 'halle', labor: 'halle', basis: 'weltall', kontrolle: 'weltall' };
export const RATES = [0, DAY / 4, DAY * 2];

class App extends Emitter {
  constructor(root) { super(); this.root = root; this.g = null; this.room = null; this.konrad = new Konrad(this); this.konto = new Konto(this); this.clock = 0; this.barEl = null; this.shownMoney = null; this.faults = 0; this.since = 0; }

  async start() {
    try { await Promise.race([Promise.all(['16px Michroma', '15px B612', '700 15px B612'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch { /* Systemschrift genügt */ }
    initTips(); initClicks(); for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, wake, { passive: true });
    window.addEventListener('keydown', (e) => this.key(e, true)); window.addEventListener('keyup', (e) => this.key(e, false));
    window.addEventListener('resize', () => this.room?.resize?.()); window.addEventListener('blur', () => this.room?.blur?.());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.lebenszeichen(); this.verdeckt = true; this.g?.save(); this.konto.eilig(); ambience({}); this.room?.blur?.(); } else this.zurueck(); });
    window.addEventListener('pagehide', () => { this.g?.save(); this.konto.eilig(); }); window.addEventListener('online', () => this.konto.gleiche());
    const kept = this.saved?.set; this.modelle(kept?.grafik); if (kept) setVolume(kept); // wer die Musik abgestellt hat, will sie auch auf dem Titelbild nicht hören
    this.last = jetzt(); this.go('titel'); this.konto.gleiche(); bild(this.tick);
  }

  /** Modelle aus Blender einschalten, „sparsam“ bleibt bei den Zeichnungen und lädt nichts nach */
  modelle(grafik = 'hoch') { einrichten(grafik, matchMedia('(pointer: coarse)').matches); }

  /** Wieder im Vordergrund. Mit Konto zählt erst der Stand vom anderen Gerät, dann die Abwesenheit, sonst stünden hinterher zwei verschiedene Kassen da. */
  async zurueck() { this.konto.gleiche(); await this.konto.warte(); this.verdeckt = false; this.lebenszeichen(); }
  /** Merkt sich bei jedem Bild, dass gespielt wird. Klafft eine Lücke, ob geschlossen, im Hintergrund oder zugeklappt, gibt es die Gutschrift. */
  lebenszeichen() { const g = this.g; if (!g || this.verdeckt) return; const r = g.lebenszeichen(datum()); if (r) { g.save(); this.calm(() => { if (this.g === g) willkommen(r); }); } }

  // ---------- Spielstand ----------
  get saved() { return load(); }
  play(S) {
    // Das alte Spiel schließen: Ein anderer Spielstand sichert sich samt laufendem Flug, derselbe wird ersetzt und darf den neuen nicht überschreiben.
    const alt = this.g; if (alt) { if (!!alt.S.sandbox === !!S.sandbox) alt.save = () => false; else alt.save(); }
    this.g?.map?.clear(); this.g = new Game(S); this.shownMoney = S.money; setVolume(S.set); this.listen();
    if (!storable()) toast('Dieser Browser merkt sich nichts. Bitte den Spielstand vor dem Schließen in den Einstellungen als Text sichern.', 'warn', null, 12000);
    // Lief beim Schließen des Fensters noch ein Flug, geht es genau dort weiter.
    const ship = S.flight; S.flight = null; if (ship) { try { this.go('flug', { ship, again: true }); return; } catch (e) { console.error(e); this.g.live = null; } } this.go('zentrum');
  }
  /** Ein neuerer Stand aus dem Konto liegt jetzt auf dem Gerät. Läuft dieses Spiel gerade, geht es damit weiter. */
  adopt(sandbox) {
    if (this.g && !!this.g.S.sandbox === sandbox) { const S = load(sandbox); if (S) { this.play(S); toast('Weiter mit dem neueren Spielstand aus dem Konto.', 'gut'); } return; }
    if (this.name === 'titel') this.calm(() => { if (this.name === 'titel' && !this.g) this.go('titel'); });
  }
  fresh(sandbox = !!this.g?.S.sandbox, grad) { wipe(sandbox); this.play(sandbox ? newSandbox() : newState(undefined, grad)); }
  /** Neugründung aus dem Auftragsbüro: bestätigt ist sie schon, hier geschieht sie. */
  neugruendung() {
    const g = this.g, alt = g.S, N = g.live ? null : neugruendung(alt); if (!N) return false; this.play(N); this.g.save();
    this.banner({ title: 'Neugründung', text: `Ihr Ruf eilt Ihnen voraus: ${fmt0(N.neu.punkte)} Ansehen, alle Einnahmen ${prozent(schub(N) - 1)}.`, ic: 'stern', feier: true }); return true;
  }
  /** Zurück zum Titelbild. Ein laufender Flug sichert sich beim Schließen selbst und geht mit „Weiterspielen“ genau dort weiter. */
  leave() { const g = this.g, flying = !!g.live; this.room.destroy?.(); this.room = null; if (!flying) g.save(); g.map?.clear(); this.g = null; this.pending = []; this.go('titel'); this.konto.gleiche(); }
  listen() {
    const g = this.g; this.pending = [];
    g.on('geld', ({ eur }) => { this.float('geld', eur, (eur > 0 ? '+' : '−') + fmtMoney(Math.abs(eur))); if (eur > 0.2) sfx('geld'); });
    g.on('fp', ({ fp }) => this.float('fp', fp, '+' + fmt0(fp)));
    g.on('etappe', (m) => this.banner({ title: 'Etappe geschafft: ' + m.name, text: m.done, ...(g.S.sandbox ? {} : { eur: m.eur, fp: m.fp }), ic: 'stern', feier: true }));
    g.on('ausbau', ({ id, n, mal }) => this.banner({ title: `${n} × ${MODULES[id].name}`, text: `Übung macht den Meister: Jedes davon leistet ab sofort das ${mal}-Fache, bei gleichem Verbrauch.`, ic: 'stern', feier: true }));
    g.on('alles', (a) => this.banner({ title: `Alle ${a.total} Erfolge geschafft`, text: 'Mehr gibt es in diesem Sonnensystem nicht zu gewinnen. Es war mir ein Vergnügen, Direktion.', ic: 'orden', ms: 14000 }));
    g.on('auftrag', (c) => this.banner({ title: 'Auftrag erfüllt', text: `${c.client} bedankt sich: ${c.title}.`, eur: c.eur, fp: c.fp, ic: c.icon }));
    g.on('orden', (a) => this.calm(() => { sfx('orden'); toast(`Orden „${a.name}“: ${a.text}`, 'orden', null, 6000); }));
    g.on('news', ({ text, kind }) => { if (['etappe', 'auftrag', 'orden', 'forschung'].includes(kind) && !text.includes('kartiert')) return; if (kind === 'warn') { sfx('alarm'); this.setClock(0); } if (this.name !== 'flug' || kind === 'warn') toast(text, kind, null, 6500); });
  }

  // ---------- Räume ----------
  go(name, arg) {
    closeAll(); hideTip(); this.konrad.clear(); this.konrad.place = ''; ambience({}); this.room?.destroy?.(); this.clock = 0; this.barEl = null;
    if (this.g) this.modelle(this.g.S.set.grafik); const r = new ROOMS[name](this, arg); this.room = r; this.name = name; this.root.replaceChildren(r.el); setMood(MUSIC[name] ?? 'zentrum'); r.shown?.(); this.g?.save();
  }
  /** Kopfleiste mit Rückweg, Datum, Forschungspunkten und Kasse */
  bar(title, { ic, back = 'zentrum', clock = false, extra = [] } = {}) {
    const m = h('span'), f = h('span'), d = h('span'); this.readout = { m, f, d };
    this.barEl = h('header.leiste', { class: clock ? 'mituhr' : '' }, back ? btn('', () => (typeof back === 'function' ? back() : this.go(back)), { ic: 'zurueck', cls: 'leise', label: 'Zurück', size: 24 }) : null, ic ? icon(ic, 22) : null, h('h1', title), h('div.luft'), extra, clock ? this.clockEl() : null, h('div.anzeige.datum', icon('kalender', 18), d), this.g?.S.sandbox ? null : h('div.anzeige.fp', { data: { tip: 'Forschungspunkte. Ausgeben lassen sie sich im Labor.' } }, icon('fp', 18), f), h('div.anzeige.geld', { data: { tip: 'Kasse der Agentur' } }, icon('geld', 18), m));
    this.barTick(1); return this.barEl;
  }
  barTick(dt) {
    const r = this.readout, S = this.g?.S; if (!r || !S || !this.barEl?.isConnected && dt !== 1) return;
    const k = S.money - (this.shownMoney ?? S.money); this.shownMoney = Math.abs(k) < 0.05 ? S.money : this.shownMoney + k * Math.min(1, dt * 7);
    const set = (e, t) => { if (e.textContent !== t) e.textContent = t; }; set(r.m, S.sandbox ? '∞' : fmtMoney(this.shownMoney)); set(r.f, fmt0(S.fp)); set(r.d, fmtDate(S.ut)); if (this.clockDay) set(this.clockDay, fmtDate(S.ut));
  }
  /** Laufende Einnahmen steigen als Zahl auf, gebündelt und ohne Ton */
  einnahmen(dt) { const g = this.g, neu = (g?.passive ?? 0) - (g?.gezeigt ?? 0); this.ruhe = (this.ruhe ?? 0) + dt; if (neu < 0.05 || this.ruhe < FEIER.einnahmen || this.name === 'flug') return; g.gezeigt = g.passive; this.ruhe = 0; if (!g.S.sandbox) this.float('geld', neu, '+' + betrag(neu)); }
  float(cls, v, t) { const e = this.barEl?.querySelector('.anzeige.' + cls); if (!e || Math.abs(v) < 0.05) return; const p = e.appendChild(h('span.plus', { class: v < 0 ? 'ab' : '' }, t)); setTimeout(() => p.remove(), 1600); }

  // ---------- Zeit im Zentrum ----------
  clockEl() {
    this.clockBtns = [['pause', 'Zeit anhalten'], ['play', 'Zeit läuft: ein Tag in 4 Sekunden'], ['schnell', 'Zeit rennt: zwei Tage je Sekunde']].map(([ic, tip], i) => h('button', { type: 'button', 'aria-label': tip, data: { tip }, class: i === this.clock ? 'an' : '', onclick: () => { sfx('klick'); this.setClock(i); } }, icon(ic, 16)));
    this.clockDay = h('span.uhrtag'); return h('div.zeitregler', { role: 'group', 'aria-label': 'Zeitlauf' }, this.clockDay, this.clockBtns);
  }
  setClock(i) { this.clock = i; this.clockBtns?.forEach((b, k) => b.classList.toggle('an', k === i)); }

  banner({ title, text, eur, fp, ic = 'stern', ms = 7500, feier = false }) {
    this.pending.push({ title, text, eur, fp, ic, ms, feier }); this.calm(() => { if (!this.bannerEl) this.nextBanner(); });
  }
  /** Fenster gehen vor: Glückwünsche warten, bis keines mehr offen ist. Auf Telefon und Tablet warten sie im Flug auch auf KONRADs Sprechblase, zusammen verdecken beide die Rakete. */
  get voll() { return dialogOpen() || this.name === 'flug' && !!this.konrad.el && matchMedia('(max-width: 1080px)').matches; }
  calm(fn) { setTimeout(() => (this.voll ? this.calm(fn) : fn()), this.voll ? 400 : 60); }
  nextBanner() {
    if (!this.pending.length) return; if (this.voll) { this.calm(() => { if (!this.bannerEl) this.nextBanner(); }); return; }
    const b = this.pending.shift(); sfx('erfolg');
    const el = this.bannerEl = document.body.appendChild(h('div.banner', { role: 'status', onclick: () => bye() }, h('div.siegel', icon(b.ic, 30)), h('div', h('h2', b.title), h('p', b.text), h('div.lohn', b.eur ? h('span.marke', '+' + fmtMoney(b.eur)) : null, b.fp ? h('span.marke', `+${fmt0(b.fp)} FP`) : null))));
    if (b.feier) feiere(el.querySelector('.siegel')); const room = (n) => document.body.style.setProperty('--banner', n + 'px'); room(el.offsetHeight + 16);
    const bye = () => { if (this.bannerEl !== el) return; room(0); el.classList.add('weg'); setTimeout(() => { el.remove(); this.bannerEl = null; this.nextBanner(); }, 300); }; setTimeout(bye, b.ms);
  }
  settings() { settings(this); }

  // ---------- Takt und Tasten ----------
  key(e, down) {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? ''); if (e.key === 'Escape' && down) { if (closeTop()) { e.preventDefault(); return; } if (this.konrad.el) { this.konrad.hide(); return; } if (this.room?.escape?.()) return; if (['labor', 'auftraege', 'kontrolle', 'basis', 'museum', 'crew'].includes(this.name)) { this.go('zentrum'); return; } }
    if (dialogOpen() || typing || e.metaKey || e.ctrlKey && !['Control'].includes(e.key) && !['z', 'y'].includes(e.key.toLowerCase())) return; this.room?.key?.(e, down);
  }
  tick = (now) => {
    const dt = clamp((now - this.last) / 1000, 0, 0.1); this.last = now;
    try {
      this.lebenszeichen(); if (this.g && this.clock && !dialogOpen()) { this.g.advance(dt * RATES[this.clock]); this.room?.passed?.(); }
      if ((this.since += dt) > 12) { this.since = 0; if (this.g && this.name !== 'flug') this.g.save(); }
      this.barTick(dt); this.einnahmen(dt); this.room?.frame?.(dt); tickMusic();
    } catch (err) { if (this.faults++ < 6) console.error(err); }
    bild(this.tick);
  };
}
const app = new App(document.getElementById('app')); window.spacetycoon = app;
// Der Prüfstand für Tests lädt nur auf dem eigenen Rechner und nur mit ?seed= oder ?debug, nie auf der veröffentlichten Seite.
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && /[?&](seed|debug)\b/.test(location.search)) (await import('./debug.js')).einrichten(app);
// Der Messstand (Bildrate, Rechenzeit, Zeichenaufrufe, Speicher) darf überall mitlaufen, aber nur auf Zuruf.
if (/[?&]messung\b/.test(location.search)) (await import('./messung.js')).einrichten(app, { zaehlen: /[?&]messung=zahl\b/.test(location.search) });
app.start();
