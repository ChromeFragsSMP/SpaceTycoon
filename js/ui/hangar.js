// Montagehalle: Raketen aus Teilen zusammensetzen, durchrechnen, besetzen und auf die Rampe rollen.
import { h, btn, icon, fill, dialog, toast, tabs, setOff, askText, confirmBox } from './dom.js';
import { PARTS, PART_LIST, CATS, CELL, wetMass } from '../data/parts.js';
import { PRESETS } from '../data/presets.js';
import { TECH, hasPart, missingTech } from '../data/techs.js';
import { Vessel, analyze, designCost, makePart, findLinks } from '../sim/vessel.js';
import { GOALS, TO_SPACE, TO_ORBIT } from '../game/reach.js';
import { Mission } from '../game/mission.js';
import { drawPart, legArt, thumb, tint, ORANGE, CREAM, INK } from '../render/rocketart.js';
import { drawSuit, portrait, JOB } from '../render/people.js';
import { clamp, fmt0, fmt1, fmtMoney, fmtMass, fmtDur, TAU } from '../core/util.js';
import { sfx } from '../core/audio.js';

const over = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
const box = (r) => { const d = PARTS[r[0]]; return [r[1], r[2], r[1] + d.w, r[2] + d.h]; };
const hits = (a, b) => { const p = box(a), q = box(b); return over(p[0], p[2], q[0], q[2]) > 0 && over(p[1], p[3], q[1], q[3]) > 0; };
const linked = (a, b) => findLinks([makePart(a), makePart(b)]).length > 0;
const kmap = (id) => PARTS[id];
const same = (a, b) => { const k = (l) => l.map((r) => r.join()).sort().join('|'); return k(a) === k(b); };

export class Hangar {
  /** Wer auf der Erde am besten fliegt, sitzt zunächst am Steuer. */
  pilot() { return this.app.g.S.crew.filter((p) => p.at === 'erde').sort((a, b) => b.skill.flug - a.skill.flug).slice(0, 1).map((p) => p.id); }
  constructor(app, arg = {}) {
    this.app = app; const S = app.g.S; this.S = S; this.cat = 'kapsel'; this.mirror = true; this.sel = -1; this.past = []; this.future = []; this.goal = 'erde'; this.page = 'teile';
    const pre = arg.preset && PRESETS.find((p) => p.id === arg.preset); this.name = 'Hüpfer'; this.rows = PRESETS[0].rows;
    if (pre) { this.name = pre.name; this.rows = pre.rows; } else if (S.draft?.rows?.length) { this.name = S.draft.name; this.rows = S.draft.rows; }
    this.rows = this.rows.filter((r) => PARTS[r[0]]).map((r) => [...r]); if (pre && ['mondfalke', 'packesel'].includes(pre.id)) this.goal = 'mond'; if (pre?.id === 'marsvogel') this.goal = 'mars'; if (pre?.id === 'albatros') this.goal = 'ganymed';
    this.crew = this.pilot(); this.guests = []; this.seats = 0;
    this.bUndo = btn('', () => this.undo(), { ic: 'undo', cls: 'leise', tip: 'Rückgängig (Strg+Z)', label: 'Rückgängig' }); this.bRedo = btn('', () => this.redo(), { ic: 'redo', cls: 'leise', tip: 'Wiederholen (Strg+Y)', label: 'Wiederholen' });
    this.tiles = h('div.teile.rollt'); this.catBar = h('div.gruppen', { role: 'tablist' }); this.palette = h('aside.palette', this.catBar, this.tiles);
    this.cv = h('canvas.vollbild'); this.info = h('div.steckbrief', { hidden: true });
    this.bMirror = btn('Spiegeln', () => { this.mirror = !this.mirror; this.bMirror.classList.toggle('an', this.mirror); }, { ic: 'spiegel', cls: 'glas klein an', tip: 'Seitenteile auf beiden Seiten zugleich anbauen (X)' });
    this.table = h('div.tisch', this.cv, h('div.werkzeug', this.bMirror, btn('', () => { this.zoom = 1; this.panY = 0; this.dirty = true; }, { ic: 'vollbild', cls: 'glas klein', tip: 'Ganze Rakete zeigen', label: 'Ganze Rakete zeigen' }), btn('', () => this.clear(), { ic: 'muell', cls: 'glas klein', tip: 'Tisch leer räumen', label: 'Tisch leer räumen' })), this.quick = btn('Start', () => this.launch(), { ic: 'rakete', cls: 'haupt klein schnellstart', label: 'Zur Startrampe' }), this.info, h('div.papierkorb', icon('muell', 26), h('span', 'Hier ablegen zum Entfernen')));
    this.data = h('div.daten.rollt'); this.crewBox = h('div.sitze.rollt'); this.launchBtn = btn('Zur Startrampe', () => this.launch(), { ic: 'rakete', cls: 'haupt gross start' }); this.why = h('p.grund');
    this.side = h('aside.pult', h('div.namen', this.nameEl = h('input.feld', { value: this.name, maxLength: 24, 'aria-label': 'Name der Rakete', oninput: (e) => { this.name = e.target.value || 'Rakete'; this.store(); } })), this.data, this.crewBox, h('div.startfeld', this.why, this.launchBtn));
    this.nav = tabs([['teile', 'Teile', 'triebwerk'], ['daten', 'Daten', 'tempo'], ['crew', 'Besatzung', 'crew']], 'teile', (id) => this.setPage(id), 'nurklein');
    this.el = h('main.raum.halle', { data: { seite: 'teile' } }, app.bar('Montagehalle', { ic: 'rakete', extra: [this.bUndo, this.bRedo, btn('Entwürfe', () => this.library(), { ic: 'laden', cls: 'klein entw', tip: 'Fertige und eigene Raketen laden' }), btn('', () => this.saveDesign(), { ic: 'speichern', cls: 'klein', tip: 'Entwurf sichern', label: 'Entwurf sichern' })] }), h('div.werk', this.palette, this.table, this.nav, this.side));
    this.zoom = 1; this.panY = 0; this.t = 0; this.drawPalette(); this.changed(!pre); if (arg.launch) { this.page = this.el.dataset.seite = 'daten'; this.nav.set('daten'); }
  }
  setPage(id) { this.page = id; this.el.dataset.seite = id; this.resize(); }
  shown() {
    this.c = this.cv.getContext('2d'); this.bind(); this.resize(); const k = this.app.konrad; k.place = 'halleneck';
    if (!this.S.stats.starts) k.say(['Dies ist der „Hüpfer“: Triebwerk, Tank, Kapsel, Fallschirm. Von unten nach oben, in dieser Reihenfolge.', `Teile lassen sich ziehen oder antippen. ${this.phone ? 'Unter „Daten“' : 'Rechts'} steht, was die Rakete kann und was ihr fehlt. Dieser hier fehlt nichts außer einem Start.`], { key: 'halle' });
    else if (this.app.g.goal?.id === 'orbit' && this.mains().length < 2) k.say('Trennringe teilen die Rakete in Stufen. Was unter dem Ring sitzt, wird abgeworfen, sobald es leer ist. Unter „Entwürfe“ steht der „Kiebitz“ mit zwei Stufen bereit.', { key: 'stufen', actions: [{ t: 'Kiebitz laden', ic: 'laden', fn: () => this.load(PRESETS[1]) }] });
  }
  destroy() { this.store(); }
  resize() { if (!this.c) return; this.phone = matchMedia('(max-width: 900px) and (orientation: portrait)').matches; const d = Math.min(devicePixelRatio || 1, 2); this.w = this.cv.clientWidth || 1; this.h = this.cv.clientHeight || 1; this.d = d; this.cv.width = this.w * d; this.cv.height = this.h * d; this.dirty = true; }

  // ---------- Entwurf ----------
  store() { this.S.draft = { name: this.name, rows: this.rows.map((r) => [...r]) }; }
  snap() { this.past.push(JSON.stringify(this.rows)); if (this.past.length > 60) this.past.shift(); this.future = []; }
  undo() { if (!this.past.length) { sfx('nein'); return; } this.future.push(JSON.stringify(this.rows)); this.rows = JSON.parse(this.past.pop()); this.sel = -1; this.changed(); }
  redo() { if (!this.future.length) { sfx('nein'); return; } this.past.push(JSON.stringify(this.rows)); this.rows = JSON.parse(this.future.pop()); this.sel = -1; this.changed(); }
  clear() { if (!this.rows.length) return; this.snap(); this.rows = []; this.sel = -1; this.changed(); sfx('weg'); }
  load(p) { this.snap(); this.rows = p.rows.map((r) => [...r]); this.name = p.name; this.nameEl.value = p.name; this.sel = -1; this.zoom = 1; this.panY = 0; if (p.id === 'mondfalke' || p.id === 'packesel') this.goal = 'mond'; if (p.id === 'marsvogel') this.goal = 'mars'; if (p.id === 'albatros') this.goal = 'ganymed'; this.changed(); sfx('rasten'); }
  /** Auf dem Boden absetzen, Steuerteil auf die Mittelachse. */
  settle() { if (!this.rows.length) return; const y = Math.min(...this.rows.map((r) => r[2])), v = this.v, root = v && v.root >= 0 ? v.parts[v.root] : null, dx = root ? root.x + root.d.w / 2 : 0; for (const r of this.rows) { r[1] -= dx; r[2] -= y; } }
  changed(first) {
    if (this.rows.length) { this.v = new Vessel(this.rows, this.name); this.settle(); this.v = new Vessel(this.rows, this.name); } else this.v = null;
    this.loose = new Set(); if (this.v) this.v.parts.forEach((p, i) => { if (p.seg < 0) this.loose.add(i); }); this.an = this.v ? analyze(this.v) : { stages: [], dv: 0 };
    const seats = this.v?.crewMax ?? 0; while (this.crew.length + this.guestSeats() > seats && this.guests.length) this.guests.pop(); this.crew = this.crew.slice(0, Math.max(0, seats - this.guestSeats())); if (seats && !this.seats && !this.crew.length) this.crew = this.pilot(); this.seats = seats;
    if (!first) this.store(); this.dirty = true; setOff(this.bUndo, !this.past.length); setOff(this.bRedo, !this.future.length); this.drawData(); this.drawCrew(); this.showInfo();
  }
  guestSeats() { return this.guests.reduce((s, id) => s + (this.S.contracts.find((c) => c.id === id)?.goal.n ?? 0), 0); }

  /** Alles, was einem Start im Weg steht oder Kummer machen könnte. */
  issues() {
    const v = this.v, S = this.S, bad = [], warn = []; if (!v) return { bad: ['Der Tisch ist leer. Eine Kapsel wäre ein Anfang.'], warn };
    const cost = designCost(this.rows), miss = missingTech(S, this.rows, PARTS), probe = v.live.some((p) => p.d.probe), st = this.an.stages[0];
    if (!v.controlled) bad.push('Es fehlt eine Kapsel oder ein Steuerring.'); if (this.loose.size) bad.push(`${this.loose.size === 1 ? 'Ein Teil hängt' : this.loose.size + ' Teile hängen'} nicht an der Rakete.`);
    if (miss.length) bad.push(`Noch nicht erforscht: ${miss.map((t) => TECH[t].name).join(', ')}.`); if (!this.an.stages.length) bad.push('Ohne Triebwerk mit Treibstoff bleibt sie stehen.'); else if (st.twr0 < 1.02) bad.push(`Zu schwer: Schubverhältnis ${fmt1(st.twr0)}, nötig ist mehr als 1.`);
    if (cost > S.money) bad.push(`Es fehlen ${fmtMoney(cost - S.money)}.`); if (v.controlled && !probe && !this.crew.length) bad.push(this.S.crew.some((p) => p.at === 'erde') ? 'Es sitzt niemand am Steuer.' : 'Niemand aus der Besatzung ist verfügbar.');
    if (st && st.twr0 >= 1.02 && st.twr0 < 1.25) warn.push('Knapper Schub, der Start wird gemächlich.'); if (v.crewMax && (this.crew.length || this.guests.length) && !v.chutes.length) warn.push('Kein Fallschirm. Die Besatzung hat gefragt.');
    if (v.cpy > v.cy + 0.4 && !v.fins) warn.push('Ohne Leitflossen dreht sie sich gern um.'); const small = v.live.filter((p) => p.d.shield).length, fast = this.an.dv > 2900 && v.crewMax; if (fast && !small && this.goal !== 'erde') warn.push('Für die Heimkehr von weit draußen fehlt ein Hitzeschild.');
    return { bad, warn };
  }

  // ---------- Rechte Tafel ----------
  drawData() {
    const v = this.v, cost = designCost(this.rows), a = this.an, { bad, warn } = this.issues(), g = GOALS.find((x) => x.id === this.goal), dv = a.dv;
    const cell = (t, val, tip) => h('div', { data: tip ? { tip } : {} }, h('small', t), h('b', val));
    const steps = g ? [['Umlaufbahn', g.orbit], ['Landung', g.land], ['und zurück', g.back]] : [['Weltraum', TO_SPACE], ['Umlaufbahn', TO_ORBIT]], top = Math.max(dv, steps.at(-1)[1]) * 1.06;
    fill(this.data, h('div.werte', cell('Masse', v ? fmtMass(v.mass) : '–'), cell('Höhe', v ? fmt1((v.box.y1 - v.box.y0) * CELL) + ' m' : '–'), cell('Kosten', fmtMoney(cost)), cell('Reichweite Δv', fmt0(dv) + ' m/s', 'Geschwindigkeitsvorrat: wie stark die Rakete ihre Geschwindigkeit insgesamt ändern kann. Je mehr, desto weiter.')),
      h('div.weit', h('label.zeile', h('span', 'Reicht das für'), h('select.feld.schmal', { 'aria-label': 'Reiseziel', onchange: (e) => { this.goal = e.target.value; this.drawData(); } }, h('option', { value: 'erde', selected: this.goal === 'erde' }, 'den Orbit?'), GOALS.map((x) => h('option', { value: x.id, selected: this.goal === x.id }, x.name + '?')))),
        h('div.messlatte', h('i', { style: { width: Math.min(100, dv / top * 100) + '%' } }), steps.map(([, n], i) => h('span', { class: (dv >= n ? 'ja' : 'nein') + (i === steps.length - 1 ? ' ende' : ''), style: { left: n / top * 100 + '%' } }))), h('ul.etappen', steps.map(([t, n]) => h('li', { class: dv >= n ? 'ja' : 'nein' }, icon(dv >= n ? 'haken' : 'zu', 15), h('span', t), h('small', fmt0(n) + ' m/s'))))),
      a.stages.length ? h('table.stufen', h('thead', h('tr', h('th', 'Stufe'), h('th', 'Δv'), h('th', { data: { tip: 'Schub geteilt durch Gewicht auf der Erde. Zum Abheben muss die erste Stufe über 1 liegen.' } }, 'Schub'), h('th', 'Brennt'))), h('tbody', a.stages.map((s, i) => h('tr', h('td', this.stageName(s)), h('td', fmt0(s.dv)), h('td', { class: i === 0 && s.twr0 < 1.02 ? 'rot' : '' }, fmt1(i ? s.twrV : s.twr0) + '×'), h('td', fmtDur(s.time)))))) : null,
      h('ul.maengel', bad.map((t) => h('li.schlimm', icon('warn', 16), h('span', t))), warn.map((t) => h('li', icon('info', 16), h('span', t))), !bad.length && !warn.length ? h('li.gut', icon('haken', 16), h('span', 'Keine Beanstandungen. Das ist verdächtig, aber erfreulich.')) : null));
    this.bad = bad; setOff(this.launchBtn, bad.length); setOff(this.quick, bad.length); this.why.textContent = bad[0] ?? ''; this.why.hidden = !bad.length;
  }
  drawCrew() {
    const S = this.S, v = this.v, seats = v?.crewMax ?? 0, free = S.crew.filter((p) => p.at === 'erde'), con = S.contracts.filter((c) => c.goal.guest), used = this.crew.length + this.guestSeats();
    const pick = (p) => { const i = this.crew.indexOf(p.id); if (i >= 0) this.crew.splice(i, 1); else { if (this.crew.length + this.guestSeats() >= seats) { if (seats - this.guestSeats() < 1) { sfx('nein'); return; } this.crew.pop(); } this.crew.push(p.id); } sfx('tipp'); this.drawCrew(); this.drawData(); };
    fill(this.crewBox, h('h3', 'Besatzung', h('span.marke', `${used} von ${seats} Plätzen`)), !seats ? h('p.matt', v?.live.some((p) => p.d.probe) ? 'Diese Rakete fliegt sich selbst. Die Besatzung hat frei.' : 'Ohne Kapsel gibt es keine Plätze.') : h('div.leute', free.map((p) => h('button.mensch', { type: 'button', 'aria-pressed': String(this.crew.includes(p.id)), class: this.crew.includes(p.id) ? 'an' : '', onclick: () => pick(p) }, portrait(p, 46), h('span', h('b', p.name), h('small', `Flug ${p.skill.flug}, Forschung ${p.skill.forschung}, Technik ${p.skill.technik}`)))), !free.length ? h('p.matt', 'Alle sind unterwegs oder auf Erholung.') : null),
      con.length && seats ? h('div.leute', h('h3', 'Zahlende Gäste'), con.map((c) => h('button.mensch', { type: 'button', class: this.guests.includes(c.id) ? 'an' : '', 'aria-pressed': String(this.guests.includes(c.id)), onclick: () => { const i = this.guests.indexOf(c.id); if (i >= 0) this.guests.splice(i, 1); else { while (this.crew.length + this.guestSeats() + c.goal.n > seats && this.crew.length > (v.live.some((p) => p.d.probe) ? 0 : 1)) this.crew.pop(); if (this.crew.length + this.guestSeats() + c.goal.n > seats) { sfx('nein'); toast('Dafür fehlen Sitzplätze.', 'warn'); return; } this.guests.push(c.id); } sfx('tipp'); this.drawCrew(); this.drawData(); } }, h('span.gastbild', icon('koffer', 26)), h('span', h('b', c.client), h('small', c.title))))) : null);
  }

  // ---------- Palette ----------
  drawPalette() {
    const S = this.S; fill(this.catBar, CATS.map((c) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(c.id === this.cat), class: c.id === this.cat ? 'an' : '', onclick: () => { this.cat = c.id; sfx('tipp'); this.drawPalette(); this.tiles.scrollTop = this.tiles.scrollLeft = 0; } }, icon({ kapsel: 'helm', tank: 'tank', antrieb: 'triebwerk', struktur: 'stufen', landung: 'schirm', forschung: 'thermo', nutzlast: 'kiste' }[c.id], 20), h('span', c.name))));
    const list = PART_LIST.filter((d) => d.cat === this.cat).sort((a, b) => !hasPart(S, a) - !hasPart(S, b)); fill(this.tiles, list.map((d) => this.tile(d)));
  }
  tile(d) {
    const ok = hasPart(this.S, d), im = h('div.bild'), stat = d.eng ? `${fmt0(d.eng.fv / 1000)} kN, Isp ${d.eng.iv}` : d.fuel ? `${fmtMass(d.fuel)} Treibstoff` : d.crew ? `${d.crew} ${d.crew === 1 ? 'Platz' : 'Plätze'}` : d.lm ? fmtMass(d.m + d.lm) : fmtMass(d.m);
    const t = h('button.teil', { type: 'button', class: ok ? '' : 'zu', 'aria-label': `${d.name}, ${fmtMoney(d.cost)}` }, im, h('span', h('b', d.name), h('small', stat)), h('em', ok ? fmtMoney(d.cost).replace(' Mio. €', '') : icon('schloss', 15)));
    im.append(thumb([[d.id, 0, 0, false]], 54, 54, 2)); if (!ok) { t.addEventListener('click', () => { sfx('nein'); toast(`„${d.name}“ braucht die Technik „${TECH[d.tech].name}“.`, 'info', 'schloss'); }); return t; }
    let p0 = null; t.addEventListener('pointerdown', (e) => { if (e.button) return; p0 = { x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType === 'touch' }; });
    t.addEventListener('pointermove', (e) => { if (!p0 || p0.id !== e.pointerId) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y; if (Math.hypot(dx, dy) > (p0.touch ? 14 : 5) && (!p0.touch || this.escapes(dx, dy))) { t.releasePointerCapture?.(e.pointerId); this.startDrag([[d.id, 0, 0, false]], d.w / 2, d.h / 2, e, null); p0 = null; } });
    t.addEventListener('pointerup', () => { p0 = null; }); t.addEventListener('pointercancel', () => { p0 = null; }); t.addEventListener('click', () => { if (this.justDragged) { this.justDragged = false; return; } this.autoPlace(d); }); t.dataset.tip = d.desc; return t;
  }
  /** Auf dem Telefon scrollt die Liste waagrecht: Nur Ziehen nach oben nimmt das Teil heraus. */
  escapes(dx, dy) { return this.phone ? dy < -10 && Math.abs(dy) > Math.abs(dx) : Math.abs(dx) > Math.abs(dy); }

  // ---------- Anbauen ----------
  /** Alle Stellen, an denen das Teil an ein vorhandenes andocken könnte. */
  spots(id, base = this.rows, only = null) {
    const d = kmap(id), out = []; base.forEach((r, i) => {
      if (only !== null && i !== only) return; const p = kmap(r[0]), mid = r[1] + (p.w - d.w) / 2, S = [];
      if (Number.isInteger(mid) && !d.side) { S.push([mid, r[2] + p.h, 'oben'], [mid, r[2] - d.h, 'unten']); }
      for (let y = r[2] - d.h + 1; y < r[2] + p.h; y++) S.push([r[1] + p.w, y, 'rechts'], [r[1] - d.w, y, 'links']);
      for (const [x, y, side] of S) for (const flip of side === 'links' ? [true, false] : [false, true]) { const n = [id, x, y, flip]; if (!d.side && flip) continue; if (!linked(n, r) || base.some((q) => hits(n, q))) continue; out.push({ n, side, i }); break; }
    }); return out;
  }
  autoPlace(d) {
    if (!this.rows.length) { this.snap(); this.rows = [[d.id, -d.w / 2, 0, false]]; sfx('rasten'); this.changed(); return; }
    const pickBest = (l, f) => l.sort((a, b) => f(a) - f(b))[0], sel = this.sel >= 0 ? this.sel : null; let base = this.spots(d.id), list = sel !== null ? base.filter((s) => s.i === sel) : []; if (!list.length) list = base;
    const axis = (s) => Math.abs(s.n[1] + d.w / 2), vert = list.filter((s) => s.side === 'unten' || s.side === 'oben'), flat = list.filter((s) => s.side === 'rechts' || s.side === 'links'), can = (id, s) => PARTS[id].att.includes(s); let best = null, twin = true;
    if (d.eng?.solid) { // Booster hängen an Seitentrennern
      best = pickBest(base.filter((s) => s.side === 'rechts' && this.rows[s.i][0] === 'dr' && !this.rows[s.i][3]), (s) => Math.abs(s.n[2] - this.rows[s.i][2] + 1)); if (!best) { this.withDecouplers(d); return; }
    } else if (d.side) { const low = d.fin || d.leg || d.dec; if (!d.fin && !d.leg && !d.dec) twin = false; best = pickBest(flat.filter((s) => s.side === 'rechts' && !this.rows[s.i][3] && (sel !== null || (kmap(this.rows[s.i][0]).cat !== 'kapsel' && this.rows[s.i][1] + kmap(this.rows[s.i][0]).w / 2 === 0))), (s) => { const p = kmap(this.rows[s.i][0]), y0 = this.rows[s.i][2]; return low ? Math.abs(s.n[2] - y0) + s.n[2] * (d.leg ? 0 : 1) + (d.leg && !p.fuel ? 50 : 0) : -s.n[2] + (s.n[2] < y0 || s.n[2] + d.h > y0 + p.h ? 100 : 0); }); }
    else if (!can(d.id, 'T') || d.cat === 'landung' && d.chute) best = pickBest(vert.filter((s) => s.side === 'oben'), (s) => axis(s) * 10 - s.n[2]); else best = pickBest(vert, (s) => axis(s) * 10 + s.n[2] + (s.side === 'oben' ? 6 : 0)); best ??= pickBest(flat, (s) => axis(s) + s.n[2]);
    if (!best) { sfx('nein'); toast(`Für „${d.name}“ ist gerade kein passender Platz frei.`, 'info'); return; } this.snap(); this.rows.push(best.n); if (twin && this.mirror) this.addTwin(best.n); sfx('rasten'); this.sel = -1; this.changed();
  }
  withDecouplers(d) {
    const t = this.rows.map((r, i) => [r, i]).filter(([r]) => kmap(r[0]).fuel && kmap(r[0]).att.includes('R') && r[1] + kmap(r[0]).w / 2 === 0 && kmap(r[0]).h >= 4).sort((a, b) => a[0][2] - b[0][2]); if (!hasPart(this.S, PARTS.dr) || !t.length) { sfx('nein'); toast('Booster brauchen einen Tank, an dem sie sich festhalten können.', 'info'); return; }
    for (const [r] of t) { const p = kmap(r[0]), x = r[1] + p.w, y = r[2], add = [['dr', x, y + 1, false], ...(d.h > 4 && p.h >= 4 ? [['dr', x, y + Math.min(5, p.h > 4 ? 5 : 3) - (p.h > 4 ? 0 : 1), false]] : []), [d.id, x + 1, Math.max(0, y - (d.h > 10 ? 2 : 0)), false]]; const uniq = add.filter((a, i) => !add.slice(0, i).some((b) => hits(a, b))), all = [...uniq, ...uniq.map((a) => this.twin(a))]; if (all.some((a) => this.rows.some((q) => hits(a, q)))) continue; this.snap(); this.rows.push(...all); sfx('rasten'); this.changed(); return; }
    sfx('nein'); toast('An den Seiten ist kein Platz mehr frei.', 'info');
  }
  twin([id, x, y, flip]) { return [id, -x - PARTS[id].w, y, PARTS[id].side ? !flip : flip]; }
  addTwin(r) { const t = this.twin(r); if (t[1] === r[1] || this.rows.some((q) => hits(t, q))) return; this.rows.push(t); }
  /** Teil samt allem, was nur an ihm hängt */
  subtree(i) { const v = this.v; if (!v || this.loose.has(i) || i === v.root) return this.loose.has(i) ? [i] : v && i === v.root ? this.rows.map((_, k) => k) : [i]; const seen = new Set([v.root]), q = [v.root]; while (q.length) for (const [j] of v.adj[q.pop()]) if (j !== i && !seen.has(j)) { seen.add(j); q.push(j); } return [i, ...this.rows.map((_, k) => k).filter((k) => k !== i && !seen.has(k) && !this.loose.has(k))]; }
  remove(i) { this.snap(); this.rows.splice(i, 1); this.sel = -1; sfx('weg'); this.changed(); }

  // ---------- Ziehen ----------
  bind() {
    const e = this.cv, P = (ev) => { const r = e.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }; let press = null, pinch = null; const pts = new Map();
    e.addEventListener('contextmenu', (ev) => ev.preventDefault());
    e.addEventListener('pointerdown', (ev) => { const p = P(ev), i = this.partAt(p); pts.set(ev.pointerId, p); if (pts.size === 2) { press = null; const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); return; } if (ev.button === 2) { if (i >= 0) this.remove(i); return; } press = { ...p, i, id: ev.pointerId, py: this.panY }; });
    e.addEventListener('pointermove', (ev) => { const p = P(ev); if (pts.has(ev.pointerId)) pts.set(ev.pointerId, p); if (pinch && pts.size === 2) { const [a, b] = [...pts.values()], q = Math.hypot(a.x - b.x, a.y - b.y); this.zoom = clamp(this.zoom * q / pinch, 0.5, 4); pinch = q; this.dirty = true; return; } if (!press) { const i = this.partAt(p); if (i !== this.over) { this.over = i; this.dirty = true; e.style.cursor = i >= 0 ? 'grab' : 'default'; } return; }
      if (Math.hypot(p.x - press.x, p.y - press.y) > 6) { if (press.i >= 0) { const idx = this.subtree(press.i), g = this.cellAt(press), r = this.rows[press.i], rows = idx.map((k) => [...this.rows[k]]).map((q) => [q[0], q[1] - r[1], q[2] - r[2], q[3]]); const before = JSON.stringify(this.rows); this.rows = this.rows.filter((_, k) => !idx.includes(k)); this.v = this.rows.length ? new Vessel(this.rows) : null; this.startDrag(rows, g.x - r[1], g.y - r[2], ev, before); press = null; } else { this.panY = press.py + p.y - press.y; this.dirty = true; } } });
    const up = (ev) => { pts.delete(ev.pointerId); if (pts.size < 2) pinch = null; if (press && ev.type === 'pointerup') { this.sel = press.i === this.sel ? -1 : press.i; if (press.i >= 0) sfx('tipp'); this.showInfo(); this.dirty = true; } press = null; }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    e.addEventListener('wheel', (ev) => { ev.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(-ev.deltaY * 0.0014), 0.5, 4); this.dirty = true; }, { passive: false });
  }
  startDrag(rows, gx, gy, ev, before) {
    sfx('greifen'); this.sel = -1; this.showInfo(); this.app.konrad.hide(); this.el.classList.add('zieht'); const D = this.drag = { rows, gx, gy, before, x: ev.clientX, y: ev.clientY, lift: ev.pointerType === 'touch' ? 46 : 0 }; this.layoutBase = this.view(); this.dirty = true;
    const move = (e) => { e.preventDefault(); D.x = e.clientX; D.y = e.clientY; this.hoverDrag(); }, end = (e) => { for (const [k, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) window.removeEventListener(k, f, true); this.drop(e.type === 'pointercancel'); };
    window.addEventListener('pointermove', move, { capture: true, passive: false }); window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true); this.hoverDrag();
  }
  hoverDrag() {
    const D = this.drag, r = this.cv.getBoundingClientRect(), x = D.x - r.left, y = D.y - r.top - D.lift; D.in = x > -20 && x < r.width + 20 && y > -20 && y < r.height + 10; this.el.classList.toggle('wegwerfen', !D.in && !!D.before); this.dirty = true; if (!D.in) { D.at = null; return; }
    const v = this.layoutBase, cx = (x - v.cx) / v.s - D.gx, cy = (v.y0 - y) / v.s - D.gy, id = D.rows[0][0]; D.px = cx; D.py = cy; let best = null;
    if (!this.rows.length) best = { x: -PARTS[id].w / 2, y: Math.max(0, Math.round(cy)), flip: D.rows[0][3], ok: true };
    else { for (const s of this.spots(id)) { const q = Math.hypot(s.n[1] - cx, s.n[2] - cy); if (q > 4.6 || best && q >= best.q) continue; const f = PARTS[id].side && s.n[3] !== D.rows[0][3], rows = this.placed(s.n[1], s.n[2], f); if (rows.slice(1).some((a) => this.rows.some((b) => hits(a, b)))) continue; best = { x: s.n[1], y: s.n[2], flip: s.n[3], turn: f, q, ok: true }; } if (!best) { const X = Math.round(cx), Y = Math.round(cy), rows = this.placed(X, Y, false); best = { x: X, y: Y, flip: D.rows[0][3], turn: false, ok: false, free: !rows.some((a) => this.rows.some((b) => hits(a, b))) }; } }
    if (best.ok && !(D.at?.ok && D.at.x === best.x && D.at.y === best.y)) sfx('tipp'); D.at = best;
  }
  /** Gezogene Teile an neuer Stelle, bei Seitenwechsel gespiegelt */
  placed(x, y, turn) { const w0 = PARTS[this.drag.rows[0][0]].w; return this.drag.rows.map(([id, dx, dy, f]) => (turn ? [id, x + w0 - dx - PARTS[id].w, y + dy, PARTS[id].side ? !f : f] : [id, x + dx, y + dy, f])); }
  drop(cancel) {
    const D = this.drag, a = D.at; this.drag = null; this.justDragged = !D.before; setTimeout(() => { this.justDragged = false; }, 60); this.el.classList.remove('zieht', 'wegwerfen'); if (cancel) { if (D.before) this.rows = JSON.parse(D.before); this.changed(); return; }
    if (!D.in || !a) { if (D.before) { this.past.push(D.before); this.future = []; sfx('weg'); } this.changed(); return; }
    if (!a.ok && !a.free && this.rows.length) { sfx('nein'); if (D.before) this.rows = JSON.parse(D.before); this.changed(); return; }
    this.past.push(D.before ?? JSON.stringify(this.rows)); this.future = []; this.drag = D; const rows = this.placed(a.x, a.y, a.turn); this.drag = null; this.rows.push(...rows); const off = Math.abs(a.x + PARTS[rows[0][0]].w / 2) > 0.1;
    if (this.mirror && off && a.ok) { const tw = rows.map((r) => this.twin(r)); if (!tw.some((t) => this.rows.some((q) => hits(t, q)))) this.rows.push(...tw); } sfx(a.ok ? 'rasten' : 'tipp'); this.changed(); if (D.before && same(JSON.parse(D.before), this.rows)) { this.past.pop(); setOff(this.bUndo, !this.past.length); }
  }

  // ---------- Zeichnen ----------
  /** Maßstab und Lage: ganze Rakete sichtbar, Boden unten */
  view() {
    if (this.drag) return this.layoutBase ?? this.fit(); return this.fit();
  }
  fit() { const v = this.v, H = v ? v.box.y1 - v.box.y0 : 10, W = v ? Math.max(8, v.box.x1 - v.box.x0) : 8, small = this.w < 640, s = clamp(Math.min((this.h - (small ? 74 : 108)) / Math.max(H, 14), (this.w - 60) / (W + 6)), 5, 30) * this.zoom; return { s, cx: this.w * 0.5, y0: this.h - (small ? 30 : 46) + this.panY }; }
  cellAt(p) { const v = this.view(); return { x: (p.x - v.cx) / v.s, y: (v.y0 - p.y) / v.s }; }
  partAt(p) { const q = this.cellAt(p); let best = -1; this.rows.forEach((r, i) => { const b = box(r), m = PARTS[r[0]].w < 2 ? 0.35 : 0; if (q.x >= b[0] - m && q.x <= b[2] + m && q.y >= b[1] && q.y <= b[3]) best = i; }); return best; }
  frame(dt) { this.t += dt; if (this.drag || this.dirty || (this.beat = (this.beat ?? 0) + dt) > 0.05) { this.beat = 0; this.dirty = false; this.draw(); } }
  one(c, r, s, ghost) { const d = PARTS[r[0]]; if (d.leg) { c.save(); c.translate(r[3] ? r[1] + d.w : r[1], -(r[2] + d.h)); if (r[3]) c.scale(-1, 1); legArt(c, d, ghost ? 0 : 0, 0); c.restore(); } else drawPart(c, d, r[1], r[2], r[3], s); }
  draw() {
    const c = this.c; if (!c) return; const W = this.w, H = this.h, v = this.view(), s = v.s; c.setTransform(this.d, 0, 0, this.d, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a5c57'); g.addColorStop(1, '#236f69'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // Hallenwand mit Stützen, davor das Messraster
    for (let x = W / 2 % 190 - 190; x < W; x += 190) { c.fillStyle = 'rgba(8,38,36,.2)'; c.fillRect(x - 11, 0, 22, H); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x - 11, 0, 3, H); }
    c.lineWidth = 1; const m = 2 * s, step = m < 9 ? 5 : 1; c.beginPath(); for (let i = -Math.ceil(W / m); i <= W / m; i++) { const x = Math.round(v.cx + i * m) + 0.5; if (i % step === 0) { c.moveTo(x, 0); c.lineTo(x, v.y0); } } for (let i = 0; i * m < v.y0; i++) if (i % step === 0) { const y = Math.round(v.y0 - i * m) + 0.5; c.moveTo(0, y); c.lineTo(W, y); } c.strokeStyle = 'rgba(170,230,220,.1)'; c.stroke();
    c.fillStyle = 'rgba(190,240,230,.7)'; c.font = '11px "B612 Mono", monospace'; c.textAlign = 'left'; for (let i = 5; i * m < v.y0 - 20; i += 5) { const y = v.y0 - i * m; c.fillRect(0, y, 9, 1.5); c.fillText(i + ' m', 13, y + 4); }
    // Boden
    c.fillStyle = '#8f9a96'; c.fillRect(0, v.y0, W, H - v.y0 + 400); c.fillStyle = '#b9c2bc'; c.fillRect(0, v.y0, W, 5); c.save(); c.beginPath(); c.rect(0, v.y0 + 9, W, 10); c.clip(); c.fillStyle = '#f2c23e'; c.fillRect(0, v.y0 + 9, W, 10); c.fillStyle = INK; for (let x = -20; x < W + 20; x += 22) { c.beginPath(); c.moveTo(x, v.y0 + 19); c.lineTo(x + 10, v.y0 + 9); c.lineTo(x + 21, v.y0 + 9); c.lineTo(x + 11, v.y0 + 19); c.fill(); } c.restore();
    // Kran hält, was gerade gezogen wird
    const D = this.drag; let hook = v.cx + Math.sin(this.t * 0.25) * 26, hy = 46; if (D?.in && D.px !== undefined) { hook = v.cx + (D.px + D.gx) * s; hy = v.y0 - (D.py + Math.max(...D.rows.map((r) => r[2] + PARTS[r[0]].h))) * s - 16; }
    c.fillStyle = ORANGE; c.fillRect(0, 0, W, 9); c.fillStyle = tint(ORANGE, -0.3); c.fillRect(0, 9, W, 2); c.fillStyle = INK; c.fillRect(hook - 20, 6, 40, 11); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(hook, 16); c.lineTo(hook, Math.max(26, hy)); c.stroke(); c.beginPath(); c.arc(hook, Math.max(26, hy) + 6, 6, -Math.PI / 2, Math.PI * 0.9); c.lineWidth = 3; c.stroke();
    // Größenvergleich
    const px = v.cx + ((this.v?.box.x1 ?? 4) + 5) * s; c.save(); c.translate(Math.min(W - 26, px), v.y0); c.scale(2 * s, 2 * s); drawSuit(c, { ground: true, face: -1, act: 0, col: JOB.technik, t: this.t }); c.restore();
    c.save(); c.translate(v.cx, v.y0); c.scale(s, s); const S = s * this.d;
    for (const r of this.rows) if (PARTS[r[0]].side) this.one(c, r, S); for (const r of this.rows) if (!PARTS[r[0]].side) this.one(c, r, S);
    if (this.loose.size && !D) { this.rows.forEach((r, i) => { if (!this.loose.has(i)) return; const b = box(r); c.fillStyle = 'rgba(217,58,31,.4)'; c.fillRect(b[0], -b[3], b[2] - b[0], b[3] - b[1]); }); }
    const mark = (i, col, w) => { const r = this.rows[i]; if (!r) return; const b = box(r); c.strokeStyle = col; c.lineWidth = w / s; c.strokeRect(b[0] - 0.12, -b[3] - 0.12, b[2] - b[0] + 0.24, b[3] - b[1] + 0.24); }; if (!D && this.over >= 0 && this.over !== this.sel) mark(this.over, 'rgba(255,255,255,.65)', 1.5); if (this.sel >= 0) mark(this.sel, '#ffe08a', 2.5);
    if (D) { if (D.in && D.at) { const at = this.placed(D.at.x, D.at.y, D.at.turn), good = D.at.ok; if (good) { c.globalAlpha = 0.62; for (const r of at) this.one(c, r, S, true); if (this.mirror && Math.abs(D.at.x + PARTS[at[0][0]].w / 2) > 0.1) { c.globalAlpha = 0.34; for (const r of at) this.one(c, this.twin(r), S, true); } c.globalAlpha = 1; c.strokeStyle = '#8bd450'; c.lineWidth = 2.5 / s; for (const r of at) { const b = box(r); c.strokeRect(b[0], -b[3], b[2] - b[0], b[3] - b[1]); } } c.globalAlpha = good ? 0.35 : 0.95; c.translate(D.px, -D.py); for (const r of D.rows) this.one(c, r, S, true); if (!good && !D.at.free) { c.fillStyle = 'rgba(217,58,31,.35)'; for (const r of D.rows) { const b = box(r); c.fillRect(b[0], -b[3], b[2] - b[0], b[3] - b[1]); } } c.globalAlpha = 1; } }
    else if (this.v?.live.length > 1) { const X = this.v.cx / CELL, Y = -this.v.cy / CELL, R = 7 / s; for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff' : INK; c.beginPath(); c.moveTo(X, Y); c.arc(X, Y, R, i * TAU / 4, (i + 1) * TAU / 4); c.fill(); } c.strokeStyle = INK; c.lineWidth = 1.2 / s; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.stroke(); } c.restore();
    this.brackets(c, v);
  }
  /** Abschnitte der Mittelachse, Kopf zuerst */
  mains() { const V = this.v; return V.segs.filter((q) => q.parts.length && (q.i === 0 || V.parts[q.dec].d.dec === 'stack')); }
  /** Zeilenname in der Stufentabelle, gezählt wie an den Klammern der Zeichnung */
  stageName(s) {
    const main = this.mains(), at = s.eng.map((e) => this.v.segs.findIndex((q) => q.parts.some((p) => p.d.id === e.id && p.x === e.x && p.y === e.y))), own = main.findLastIndex((q) => at.includes(q.i)), side = at.some((i) => !main.some((q) => q.i === i));
    return own < 0 ? 'Booster' : (own === 0 && main.length > 1 ? 'Kopf' : `${main.length - own}`) + (side ? ' + Booster' : '');
  }
  /** Klammern links zeigen die Abschnitte zwischen den Trennringen. */
  brackets(c, v) {
    const V = this.v; if (!V || this.drag || this.w < 560) return; const main = this.mains(); if (main.length < 2) return; c.font = '700 12px B612, sans-serif'; c.textAlign = 'right';
    main.forEach((q, i) => { const y0 = Math.min(...q.parts.map((p) => p.y)), y1 = Math.max(...q.parts.map((p) => p.y + p.d.h)), x = v.cx + V.box.x0 * v.s - 18, a = v.y0 - y1 * v.s + 2, b = v.y0 - y0 * v.s - 2; c.strokeStyle = 'rgba(244,241,230,.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 7, a); c.lineTo(x, a); c.lineTo(x, b); c.lineTo(x + 7, b); c.stroke(); c.fillStyle = CREAM; c.fillText(q.i === 0 ? 'Kopf' : `Stufe ${main.length - i}`, x - 7, (a + b) / 2 + 4); });
  }
  showInfo() {
    const i = this.sel, r = this.rows[i]; if (!r || this.drag) { this.info.hidden = true; return; } const d = PARTS[r[0]], e = d.eng, L = [['Masse', fmtMass(wetMass(d))], ['Preis', fmtMoney(d.cost)]]; if (e) L.push(['Schub (Vakuum)', fmt0(e.fv / 1e3) + ' kN'], ['Schub (Boden)', fmt0(e.fs / 1e3) + ' kN'], ['Wirkungsgrad', `Isp ${e.iv} s`]); if (d.fuel) L.push(['Treibstoff', fmtMass(d.fuel)]); if (d.slots) L.push(['Probenplätze', String(d.slots)]); L.push(['Hält aus', `${d.tol} m/s, ${fmt0(d.maxT)} K`]);
    this.info.hidden = false; fill(this.info, h('header', h('b', d.name), h('button.zu', { type: 'button', 'aria-label': 'Schließen', onclick: () => { this.sel = -1; this.showInfo(); this.dirty = true; } }, icon('zu', 16))), h('p', d.desc), h('dl', L.map(([a, b]) => [h('dt', a), h('dd', b)])), h('div.zeile', btn('Entfernen', () => this.remove(i), { ic: 'muell', cls: 'klein' })));
  }

  // ---------- Entwürfe ----------
  library() {
    const S = this.S, card = (p, own) => { const miss = missingTech(S, p.rows, PARTS), cost = designCost(p.rows), dv = analyze(new Vessel(p.rows)).dv; return h('div.entwurf', { class: miss.length ? 'fehlt' : '' }, h('button', { type: 'button', onclick: () => { d.close(); this.load(p); } }, thumb(p.rows, 84, 132, 2), h('span', h('b', p.name), p.reach ? h('small', p.reach) : null, h('small.mono', `${fmtMoney(cost)}, ${fmt0(dv)} m/s`), miss.length ? h('small.rot', 'Es fehlt: ' + miss.map((t) => TECH[t].name).join(', ')) : null)), own ? h('button.weg', { type: 'button', 'aria-label': `„${p.name}“ löschen`, onclick: () => { confirmBox('Entwurf löschen?', `„${p.name}“ wird aus dem Regal genommen.`, 'Löschen', () => { S.designs.splice(S.designs.indexOf(p), 1); d.close(); this.library(); }); } }, icon('muell', 16)) : null); };
    const d = dialog({ title: 'Entwürfe', ic: 'laden', cls: 'breit', body: [S.designs.length ? [h('h3', 'Eigene'), h('div.regal', S.designs.map((p) => card(p, true)))] : null, h('h3', 'Aus dem Werk'), h('div.regal', PRESETS.map((p) => card(p, false)))] });
  }
  saveDesign() { if (!this.rows.length) { sfx('nein'); return; } askText('Entwurf sichern', 'Name', this.name, 'Ins Regal', (n) => { const S = this.S, e = { name: n, rows: this.rows.map((r) => [...r]) }, i = S.designs.findIndex((x) => x.name === n); if (i >= 0) S.designs[i] = e; else S.designs.unshift(e); this.name = n; this.nameEl.value = n; this.store(); this.app.g.save(); toast(`„${n}“ steht im Regal.`, 'gut'); }); }
  key(e, down) {
    if (!down) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) this.redo(); else this.undo(); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); this.redo(); } else if ((k === 'delete' || k === 'backspace') && this.sel >= 0) this.remove(this.sel); else if (k === 'x') this.bMirror.click();
  }

  // ---------- Start ----------
  launch() {
    if (this.bad.length) { sfx('nein'); toast(this.bad[0], 'warn'); return; } this.store(); const g = this.app.g, m = Mission.launch(g, this.rows, this.name, [...this.crew], [...this.guests]); if (!m) { toast('Das Budget reicht nicht.', 'warn'); return; } sfx('start'); this.app.go('flug', { mission: m, fresh: true });
  }
}
