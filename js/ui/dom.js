// Kleine Bausteine für die Oberfläche: Elemente, Knöpfe, Fenster, Meldungen.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { icon } from './icons.js';
import { sfx } from '../core/audio.js';

/** h('div.klasse', { onclick, style, … }, Kinder…) */
export function h(sel, a, ...kids) {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
  if (a !== undefined && a !== null && (typeof a !== 'object' || a.nodeType || Array.isArray(a))) { kids.unshift(a); a = null; }
  for (const [k, v] of Object.entries(a ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.classList.add(...String(v).split(' ').filter(Boolean));
    else if (k === 'style' && typeof v === 'object') for (const [s, x] of Object.entries(v)) e.style.setProperty(s, x);
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'data') Object.assign(e.dataset, v);
    else if (k in e && !k.includes('-') && k !== 'style') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids); return e;
}
export function add(e, kids) { for (const k of kids.flat(4)) if (k !== null && k !== undefined && k !== false) e.append(k.nodeType ? k : String(k)); return e; }
export function fill(e, ...kids) { e.replaceChildren(); return add(e, kids); }

/** Knopf mit Symbol und Klick. cls: haupt | gefahr | hell | klein | glas | leise. once: kostet Geld, ein Doppelklick zählt einmal */
export function btn(text, fn, { ic, cls = '', tip, off = false, size = 18, key, label, once = false } = {}) {
  const b = h('button.knopf', { type: 'button', class: cls, 'aria-label': label ?? (text ? null : tip), data: { ...(tip ? { tip } : {}), ...(once ? { einmal: '' } : {}) }, onclick: (e) => { if (b.classList.contains('aus')) { sfx('nein'); return; } sfx('klick'); fn?.(e, b); } }, ic ? icon(ic, size) : null, text ? h('span', text) : null, key ? h('kbd', key) : null);
  if (off) { b.classList.add('aus'); b.setAttribute('aria-disabled', 'true'); } return b;
}
/** Knopf, der wirkt, solange er gedrückt ist */
export const hold = (b, on, off) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* egal */ } b.classList.add('gedrueckt'); on(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('gedrueckt'); off(); }); b.addEventListener('contextmenu', (e) => e.preventDefault()); return b; };
export const setOff = (b, off) => { b.classList.toggle('aus', !!off); if (off) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };

// ---------- Fenster ----------
const open = [];
export const dialogOpen = () => open.length > 0;
/** Fenster über allem. actions: [{ t, fn, cls, ic, keep }] */
export function dialog({ title, ic, body, actions = [], cls = '', closable = true, onClose } = {}) {
  let back = document.activeElement; const w = h('div.fenster', { class: cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
  const veil = h('div.schleier', { onpointerdown: (e) => { if (e.target === veil && closable) close(); } }, w);
  const close = () => { if (!veil.isConnected || veil.classList.contains('weg')) return; veil.classList.add('weg'); open.splice(open.indexOf(d), 1); setTimeout(() => veil.remove(), 160); const b = back; back = null; b?.focus?.({ preventScroll: true }); onClose?.(); }; // back loslassen, sonst hielte jedes Fenster das vorige fest und das wieder das davor
  const d = { close, el: w, closable };
  if (title) w.append(h('header.fkopf', ic ? icon(ic, 22) : null, h('h2', title), closable ? h('button.zu', { type: 'button', 'aria-label': 'Schließen', onclick: () => { sfx('klick'); close(); } }, icon('zu', 20)) : null));
  w.append(h('div.finhalt', body));
  if (actions.length) w.append(h('footer.ffuss', actions.map((a) => btn(a.t, () => { if (!a.keep) close(); a.fn?.(d); }, { ic: a.ic, cls: a.cls ?? '', off: a.off, tip: a.tip }))));
  document.body.append(veil); open.push(d); (w.querySelector('.ffuss .haupt') ?? w.querySelector('.ffuss button') ?? w.querySelector('button'))?.focus({ preventScroll: true }); sfx('auf'); return d;
}
export const closeTop = () => { const d = open.at(-1); if (d?.closable) d.close(); return !!d; };
export const closeAll = () => { for (const d of [...open]) d.close(); };
export const confirmBox = (title, text, yes, fn, { cls = 'gefahr', no = 'Abbrechen', ic = 'warn' } = {}) => dialog({ title, ic, body: h('p', text), actions: [{ t: yes, fn, cls }, { t: no, cls: 'hell' }] });
export function askText(title, label, value, ok, fn, { max = 28 } = {}) {
  const inp = h('input.feld', { type: 'text', value, maxLength: max, 'aria-label': label, onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); d.close(); fn(inp.value.trim() || value); } else if (e.key === 'Escape') { e.preventDefault(); d.close(); } } });
  const d = dialog({ title, ic: 'stift', body: h('label.feldzeile', h('span', label), inp), actions: [{ t: ok, cls: 'haupt', fn: () => fn(inp.value.trim() || value) }, { t: 'Abbrechen', cls: 'hell' }] }); setTimeout(() => { inp.focus(); inp.select(); }, 30); return d;
}

// ---------- Meldungen ----------
let stack = null;
export function toast(text, kind = 'info', ic, ms = 4200) {
  stack ??= document.body.appendChild(h('div.meldungen', { 'aria-live': 'polite' }));
  while (stack.childElementCount > 3) stack.firstChild.remove();
  const t = h('div.meldung', { class: kind, onclick: () => bye() }, icon(ic ?? { info: 'info', warn: 'warn', gut: 'haken', orden: 'orden', geld: 'geld', fp: 'fp', bau: 'hammer', forschung: 'fp', auftrag: 'post', etappe: 'stern' }[kind] ?? 'info', 20), h('span', text)), bye = () => { t.classList.add('weg'); setTimeout(() => t.remove(), 250); };
  stack.append(t); setTimeout(bye, ms); return t;
}

// ---------- Doppelklicks ----------
/** Der zweite Klick eines Doppelklicks gilt nur dem Knopf, auf dem der erste lag. Hat der Raum gewechselt oder heißt der Knopf unter der Maus
 *  inzwischen anders, verfällt er. Sonst startet, wer „Zur Startrampe“ doppelt anklickt, gleich die Rakete. */
export function initClicks() {
  let last = null;
  // Der zweite Tipp trifft den Kompass oder den Schubhebel schon beim Aufsetzen, noch vor dem Klick. Ist der Raum oder das Fenster des ersten Tipps weg, zählt er nicht.
  document.addEventListener('pointerdown', (e) => { if (last?.ort && (!last.ort.isConnected || last.ort.classList.contains('weg')) && e.timeStamp - last.t < 450 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 24) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  document.addEventListener('click', (e) => {
    if (!e.detail) return; const b = e.target.closest?.('button'), name = b ? b.getAttribute('aria-label') ?? b.textContent : null, near = last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 14, twice = near && (e.detail > 1 || e.timeStamp - last.t < 300);
    if (twice && b && last.name !== null && (name !== last.name || 'einmal' in b.dataset)) { e.stopImmediatePropagation(); e.preventDefault(); last.t = e.timeStamp; return; }
    last = { ort: b?.closest('.raum, .schleier'), name, x: e.clientX, y: e.clientY, t: e.timeStamp };
  }, true);
}

// ---------- Hinweise bei Mausberührung ----------
let tipEl = null, tipFor = null;
export function initTips() {
  document.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const t = e.target.closest?.('[data-tip]'); if (t === tipFor) return; hideTip(); if (!t) return; tipFor = t; tipEl = document.body.appendChild(h('div.tipp', t.dataset.tip)); const r = t.getBoundingClientRect(), q = tipEl.getBoundingClientRect(); let x = r.left + r.width / 2 - q.width / 2, y = r.top - q.height - 8; if (y < 6) y = r.bottom + 8; tipEl.style.left = Math.max(6, Math.min(innerWidth - q.width - 6, x)) + 'px'; tipEl.style.top = y + 'px'; });
  document.addEventListener('pointerdown', hideTip, true);
}
export function hideTip() { tipEl?.remove(); tipEl = tipFor = null; }

/** Reiter: tabs = [[id, Name, Symbol]] */
export function tabs(list, cur, fn, cls = '') { const el = h('div.reiter', { role: 'tablist', class: cls }); const draw = (c) => fill(el, list.map(([id, name, ic, badge]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === c), class: id === c ? 'an' : '', onclick: () => { if (id !== c) { sfx('tipp'); draw(id); fn(id); } } }, ic ? icon(ic, 18) : null, h('span', name), badge ? h('b.zahl', badge) : null))); draw(cur); el.set = draw; return el; }
export { icon };
