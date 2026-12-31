// KONRAD, Bordrechner und guter Geist des Hauses. Benannt nach Konrad Zuse, gekleidet wie ein Butler.
import { P } from '../core/tokens.js';
import { h, btn } from './dom.js';
import { sfx } from '../core/audio.js';

/** Gesicht als SVG: Röhrenmonitor mit Melone und Fliege. mood: normal | froh | sorge */
export function face(size = 64, mood = 'normal', talk = false) {
  const eye = mood === 'froh' ? `<path d="M19 31q3.500-5 7 0M38 31q3.500-5 7 0" fill="none" stroke="${P.see6}" stroke-width="3" stroke-linecap="round"/>` : `<g fill="${P.see6}"><rect class="auge" x="20" y="25" width="6" height="9" rx="2.500"/><rect class="auge" x="38" y="25" width="6" height="9" rx="2.500"/></g>${mood === 'sorge' ? `<path d="M18 22l8-2.500M46 22l-8-2.500" stroke="${P.see6}" stroke-width="2" stroke-linecap="round"/>` : ''}`;
  const e = h('div.kkopf', { class: talk ? 'redet' : '', html: `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 13C20 5 25 2 32 2s12 3 12 11z" fill="${P.stahl1}"/><rect x="20" y="10" width="24" height="3.500" fill="${P.rot3}"/><rect x="11" y="12.500" width="42" height="3.600" rx="1.800" fill="${P.stahl1}"/><rect x="7" y="16" width="50" height="36" rx="9" fill="${P.creme}"/><path d="M7 43v0a9 9 0 0 0 9 9h32a9 9 0 0 0 9-9v-3a9 9 0 0 1-9 9H16a9 9 0 0 1-9-9z" fill="${P.fels5}"/><rect x="12.500" y="20.500" width="39" height="24" rx="6" fill="${P.kohle}"/><path d="M15 26a4 4 0 0 1 4-4h14l-9 21h-5a4 4 0 0 1-4-4z" fill="${P.creme}" opacity=".07"/>${eye}<rect class="mund" x="27" y="38" width="10" height="2.400" rx="1.200" fill="${P.see6}"/><path d="M32 55l-10-4.500v10zM32 55l10-4.500v10z" fill="${P.rot3}"/><circle cx="32" cy="55.500" r="2.800" fill="${P.rot2}"/></svg>` });
  return e;
}

/** Sprechblasen, eine nach der anderen. */
export class Konrad {
  constructor(app) { this.app = app; this.queue = []; this.el = null; this.place = ''; }
  /** text: Zeichenkette oder Liste von Absätzen. key: nur einmal je Spielstand zeigen. */
  say(text, { mood = 'normal', actions = [], key, ms, late = 0, now = false } = {}) {
    const S = this.app.g?.S; if (key) { if (!S || S.hints[key] || !S.set.hilfe) return false; S.hints[key] = 1; }
    if (now) this.clear(); // Neues ersetzt Altes, statt sich anzustellen
    this.queue.push({ text, mood, actions, ms, key }); if (late) setTimeout(() => this.next(), late); else this.next(); return true;
  }
  next() {
    if (this.el || !this.queue.length) return; const q = this.queue.shift(); this.key = q.key; const f = face(74, q.mood, true); sfx('konrad'); setTimeout(() => f.classList.remove('redet'), 1500);
    const go = (fn) => () => { this.hide(); fn?.(); }, more = this.queue.length > 0;
    this.el = document.body.appendChild(h('div.konrad', { class: this.place, role: 'status' }, f, h('div.blase', [].concat(q.text).map((t) => h('p', t)), h('div.zeile', q.actions.map((a) => btn(a.t, go(a.fn), { cls: 'klein ' + (a.cls ?? 'haupt'), ic: a.ic })), btn(more ? 'Weiter' : q.actions.length ? 'Später' : 'Verstanden', go(), { cls: 'klein ' + (q.actions.length ? 'leise dunkel' : '') })))));
    if (this.place === 'imflug' || this.place === 'halleneck') document.body.style.setProperty('--blase', this.el.offsetHeight + (this.place === 'imflug' ? 8 : 56) + 'px'); // Meldungen rücken darunter
    this.app.room?.blase?.(); // und das Bild daneben
    if (q.ms) { const el = this.el; setTimeout(() => { if (this.el === el) this.hide(); }, q.ms); }
  }
  hide() { const e = this.el; if (!e) return; this.el = null; document.body.style.setProperty('--blase', '0px'); e.classList.add('weg'); this.app.room?.blase?.(); setTimeout(() => e.remove(), 200); setTimeout(() => this.next(), 260); }
  /** Einen Hinweis zurückziehen, der nicht mehr zu dem passt, was zu sehen ist */
  drop(key) { this.queue = this.queue.filter((q) => q.key !== key); if (this.el && this.key === key) this.hide(); }
  clear() { this.queue = []; document.body.style.setProperty('--blase', '0px'); if (this.el) { this.el.remove(); this.el = null; this.app.room?.blase?.(); } }
}
