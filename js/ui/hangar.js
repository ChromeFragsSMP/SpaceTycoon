// Montagehalle: Raketen aus Teilen zusammensetzen, durchrechnen, besetzen und auf die Rampe rollen.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P as FARBE, al , schrift, FORM } from '../core/tokens.js';
import { h, btn, icon, fill, dialog, toast, tabs, setOff, askText, confirmBox } from './dom.js';
import { PARTS, PART_LIST, CATS, CELL, wetMass } from '../data/parts.js';
import { PRESETS } from '../data/presets.js';
import { TECH, hasPart, missingTech } from '../data/techs.js';
import { Vessel, analyze, designCost, makePart, findLinks } from '../sim/vessel.js';
import * as A from '../game/assembly.js';
import { GOALS, TO_SPACE, TO_ORBIT } from '../game/reach.js';
import { Mission } from '../game/mission.js';
import { prove } from '../game/planer.js';
import { konradBuilds, goalName } from './entwurf.js';
import { begriffe } from './settings.js';
import { drawPart, legArt, thumb, tint, ORANGE, CREAM, INK } from '../render/rocketart.js';
import { drawSuit, portrait, JOB } from '../render/people.js';
import { clamp, fmt0, fmt1, fmt2, fmtMoney, fmtMass, fmtDur, crunch, TAU } from '../core/util.js';
import { skillLegend } from './crew.js';
import { sfx } from '../core/audio.js';

const { hits } = A;
const box = (r) => { const d = PARTS[r[0]]; return [r[1], r[2], r[1] + d.w, r[2] + d.h]; };
const linked = (a, b) => findLinks([makePart(a), makePart(b)]).length > 0;
const kmap = (id) => PARTS[id];
const same = (a, b) => { const k = (l) => l.map((r) => r.join()).sort().join('|'); return k(a) === k(b); };

export class Hangar {
  /** Wer auf der Erde am besten fliegt, sitzt zunächst am Steuer. */
  pilot() { return this.app.g.S.crew.filter((p) => p.at === 'erde').sort((a, b) => b.skill.flug - a.skill.flug).slice(0, 1).map((p) => p.id); }
  constructor(app, arg = {}) {
    this.app = app; const S = app.g.S; this.S = S; this.cat = 'kapsel'; this.mirror = true; this.sel = -1; this.past = []; this.future = []; this.goal = 'erde'; this.page = 'teile';
    const pre = arg.preset && PRESETS.find((p) => p.id === arg.preset); this.name = 'Hüpfer'; this.rows = PRESETS[0].rows;
    if (pre) { const old = S.draft?.rows; if (old?.length && !same(old, pre.rows)) { this.remember(S.draft); this.past.push(JSON.stringify(old)); } this.name = pre.name; this.rows = pre.rows; } else if (S.draft?.rows?.length) { this.name = S.draft.name; this.rows = S.draft.rows; }
    this.rows = this.rows.filter((r) => PARTS[r[0]]).map((r) => [...r]); if (pre && ['mondfalke', 'packesel'].includes(pre.id)) this.goal = 'mond'; if (pre?.id === 'marsvogel') this.goal = 'mars'; if (pre?.id === 'albatros') this.goal = 'ganymed';
    this.crew = this.pilot(); this.guests = []; this.seats = 0;
    this.bUndo = btn('', () => this.undo(), { ic: 'undo', cls: 'leise', tip: 'Rückgängig (Strg+Z)', label: 'Rückgängig' }); this.bRedo = btn('', () => this.redo(), { ic: 'redo', cls: 'leise', tip: 'Wiederholen (Strg+Y)', label: 'Wiederholen' });
    this.tiles = h('div.teile.rollt'); this.catBar = h('div.gruppen', { role: 'tablist' }); this.palette = h('aside.palette', this.catBar, this.tiles);
    this.cv = h('canvas.vollbild'); this.info = h('div.griffleiste', { hidden: true });
    this.bMirror = btn('', () => { this.putDown(true); this.mirror = !this.mirror; this.bMirror.classList.toggle('an', this.mirror); toast(this.mirror ? 'Seitenteile kommen auf beide Seiten.' : 'Seitenteile kommen nur auf eine Seite.', 'info', 'spiegel'); }, { ic: 'spiegel', cls: 'glas klein an', tip: 'Seitenteile auf beiden Seiten zugleich anbauen (X)', label: 'Seitenteile spiegeln' });
    this.table = h('div.tisch', this.cv, h('div.werkzeug', btn('KONRAD baut', () => this.konrad(), { ic: 'hammer', cls: 'haupt klein', tip: 'Ziel nennen, KONRAD entwirft die Rakete' }), this.bMirror, btn('', () => this.clear(), { ic: 'muell', cls: 'glas klein', tip: 'Tisch leer räumen', label: 'Tisch leer räumen' })), this.quick = btn('Start', () => this.launch(), { ic: 'rakete', cls: 'haupt klein schnellstart', label: 'Zur Startrampe' }), h('div.lupe', btn('', () => this.zoomAt({ x: this.w / 2, y: this.h / 2 }, 1.45), { ic: 'plus', cls: 'glas klein', label: 'Größer' }), btn('', () => this.zoomAt({ x: this.w / 2, y: this.h / 2 }, 1 / 1.45), { ic: 'minus', cls: 'glas klein', label: 'Kleiner' }), btn('', () => this.whole(), { ic: 'vollbild', cls: 'glas klein', label: 'Ganze Rakete zeigen', tip: 'Ganze Rakete zeigen' })), this.info, h('div.papierkorb', icon('muell', 26), h('span', 'Hier ablegen zum Entfernen')));
    this.data = h('div.daten.rollt'); this.crewBox = h('div.sitze.rollt'); this.launchBtn = btn('Zur Startrampe', () => this.launch(), { ic: 'rakete', cls: 'haupt gross start' }); this.why = h('p.grund');
    this.mehr = h('button.tiefer.weg', { type: 'button', tabIndex: -1, 'aria-label': 'Weiter nach unten', onclick: () => { sfx('tipp'); this.data.scrollBy({ top: this.data.clientHeight * 0.8, behavior: 'smooth' }); } }, icon('runter', 16), 'Weiter unten steht mehr');
    this.side = h('aside.pult', h('div.namen', this.nameEl = h('input.feld', { value: this.name, maxLength: 24, 'aria-label': 'Name der Rakete', oninput: (e) => { this.name = e.target.value || 'Rakete'; this.store(); } })), this.data, this.crewBox, h('div.startfeld', this.why, this.launchBtn));
    this.nav = tabs([['teile', 'Teile', 'triebwerk'], ['daten', 'Daten', 'tempo'], ['crew', 'Besatzung', 'crew']], 'teile', (id) => this.setPage(id), 'nurklein');
    this.el = h('main.raum.halle', { data: { seite: 'teile' } }, app.bar('Montagehalle', { ic: 'rakete', extra: [this.bUndo, this.bRedo, btn('Entwürfe', () => this.library(), { ic: 'laden', cls: 'klein entw', tip: 'Fertige und eigene Raketen laden' }), btn('', () => this.saveDesign(), { ic: 'speichern', cls: 'klein', tip: 'Entwurf sichern', label: 'Entwurf sichern' })] }), h('div.werk', this.palette, this.table, this.nav, this.side));
    this.zoom = 1; this.panX = this.panY = 0; this.t = 0; this.low = 0; this.drawPalette(); this.changed(!pre); this.data.addEventListener('scroll', () => this.mehrZeigen(), { passive: true }); if (arg.konrad) setTimeout(() => { if (this.app.room === this) this.konrad(); }, 0); if (arg.launch) { this.page = this.el.dataset.seite = 'daten'; this.nav.set('daten'); }
  }
  setPage(id) { this.page = id; this.el.dataset.seite = id; this.resize(); this.mehrZeigen(); }
  shown() {
    this.c = this.cv.getContext('2d'); this.bind(); this.resize(); this.mehrZeigen(); new ResizeObserver(() => this.mehrZeigen()).observe(this.data); const k = this.app.konrad; k.place = 'halleneck';
    if (!this.S.stats.starts) { k.say('Dies ist der „Hüpfer“, von unten nach oben: Triebwerk, Tank, Kapsel, Fallschirm. Ihm fehlt nichts außer einem Start.', { key: 'halle' }); k.say('Ein Teil im Lager antippen, dann zeigen Plus-Knöpfe, wo es hinpasst. Oder „KONRAD baut“ drücken und mir das Ziel nennen.', { key: 'halle2' }); }
    else if (this.app.g.goal?.id === 'orbit' && this.mains().length < 2) k.say('Trennringe teilen die Rakete in Stufen. Was unter dem Ring sitzt, wird abgeworfen, sobald es leer ist. Unter „Entwürfe“ steht der „Kiebitz“ mit zwei Stufen bereit.', { key: 'stufen', actions: [{ t: 'Kiebitz laden', ic: 'laden', fn: () => this.load(PRESETS[1]) }] });
  }
  /** KONRAD entwirft, das Ergebnis liegt danach wie jeder Entwurf auf dem Tisch */
  konrad() {
    const G = this.app.g.goal, fracht = { sat: 'sat', mondnah: 'sat', mondbasis: 'basis', marsbasis: 'basis' }[G?.id];
    this.putDown(true); this.app.konrad.hide(); const tip = { huepfer: 'raum', kiebitz: 'erde', postbote: 'erde', mondfalke: 'mond', packesel: 'mond', marsvogel: 'mars', albatros: 'ganymed' }[G?.tip], ziel = { mondnah: 'mond', marsbasis: 'mars' }[G?.id] ?? tip, w = this.wish ?? { to: this.goal !== 'erde' ? this.goal : this.S.sandbox ? 'mond' : ziel ?? 'erde' };
    if (!this.wish && fracht && !this.S.sandbox && w.to === (ziel ?? 'erde')) { w.load = fracht; w.seats = 0; if (fracht === 'sat') w.kind = 'orbit'; } // was die Etappe verlangt, steht schon da
    konradBuilds(this.S, w, ({ rows, name, job }) => { this.wish = job; this.goal = GOALS.some((g) => g.id === job.to) ? job.to : 'erde'; this.load({ name, rows }); const n = job.seats === 3 ? this.crowd() : 3; toast(n < 3 ? `„${name}“ steht bereit. Frei sind aber nur ${n} von drei Leuten, der Rest fehlt.` : `„${name}“ steht bereit. Jedes Teil lässt sich antippen und ändern.`, n < 3 ? 'info' : 'gut', 'hammer'); });
  }
  /** Alle Sitze mit freien Leuten besetzen. Liefert, wie viele mitkommen. */
  crowd() { const max = (this.v?.crewMax ?? 0) - this.guestSeats(), free = this.S.crew.filter((p) => p.at === 'erde').sort((a, b) => b.skill.flug - a.skill.flug).map((p) => p.id); this.crew = [...new Set([...this.crew, ...free])].slice(0, max); this.drawCrew(); this.drawData(); return this.crew.length + this.guestSeats(); }
  escape() { if (!this.hand) return false; this.putDown(); return true; }
  destroy() { this.stopProof?.(); this.putDown(true); this.store(); }
  resize() { if (!this.c) return; this.phone = matchMedia('(max-width: 900px) and (orientation: portrait)').matches; const d = Math.min(devicePixelRatio || 1, 2); this.w = this.cv.clientWidth || 1; this.h = this.cv.clientHeight || 1; this.d = d; this.cv.width = this.w * d; this.cv.height = this.h * d; this.dirty = true; }

  // ---------- Entwurf ----------
  store() { this.S.draft = { name: this.name, rows: this.rows.map((r) => [...r]) }; }
  /** Eigene Raketen aufheben, auch ungesichert: nach jedem Start und bevor ein anderer Entwurf sie vom Tisch schiebt. */
  remember(e) {
    const S = this.S; if (!e?.rows?.length || [...PRESETS, ...S.designs].some((p) => same(p.rows, e.rows))) return;
    S.recent = [{ name: e.name, rows: e.rows.map((r) => [...r]) }, ...S.recent.filter((p) => !same(p.rows, e.rows))].slice(0, 8);
  }
  snap() { this.past.push(JSON.stringify(this.rows)); if (this.past.length > 60) this.past.shift(); this.future = []; }
  undo() { this.putDown(true); if (!this.past.length) { sfx('nein'); return; } this.future.push(JSON.stringify(this.rows)); this.rows = JSON.parse(this.past.pop()); this.sel = -1; this.changed(); }
  redo() { this.putDown(true); if (!this.future.length) { sfx('nein'); return; } this.past.push(JSON.stringify(this.rows)); this.rows = JSON.parse(this.future.pop()); this.sel = -1; this.changed(); }
  clear() { this.putDown(true); if (!this.rows.length) return; this.snap(); this.rows = []; this.sel = -1; this.changed(); sfx('weg'); toast('Der Tisch ist leer. „Rückgängig“ holt alles zurück.', 'info', 'undo'); }
  load(p) { this.putDown(true); this.remember({ name: this.name, rows: this.rows }); this.snap(); this.rows = p.rows.map((r) => [...r]); this.name = p.name; this.nameEl.value = p.name; this.sel = -1; this.whole(); if (p.id === 'mondfalke' || p.id === 'packesel') this.goal = 'mond'; if (p.id === 'marsvogel') this.goal = 'mars'; if (p.id === 'albatros') this.goal = 'ganymed'; this.changed(); sfx('rasten'); }
  /** Auf dem Boden absetzen, Steuerteil auf die Mittelachse. */
  settle() { if (!this.rows.length) return; const y = Math.min(...this.rows.map((r) => r[2])), v = this.v, root = v && v.root >= 0 ? v.parts[v.root] : null, dx = root && !this.rows.some(A.inStack) ? root.x + root.d.w / 2 : 0; for (const r of this.rows) { r[1] -= dx; r[2] -= y; } }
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
    warn.push(...A.advice(this.rows)); return { bad, warn };
  }

  // ---------- Rechte Tafel ----------
  drawData() {
    const v = this.v, cost = designCost(this.rows), a = this.an, { bad, warn } = this.issues(), g = GOALS.find((x) => x.id === this.goal), dv = a.dv;
    const cell = (t, val, tip) => h('div', { data: tip ? { tip } : {} }, h('small', t), h('b', val));
    const steps = g ? [['Umlaufbahn', g.orbit], ['Landung', g.land], ['und zurück', g.back]] : [['Weltraum', TO_SPACE], ['Umlaufbahn', TO_ORBIT]], top = Math.max(dv, steps.at(-1)[1]) * 1.06, hebt = !a.stages.length || a.stages[0].twr0 >= 1.02, ja = (n) => hebt && dv >= n; // Reichweite nützt nichts, solange die Rakete nicht abhebt
    // Beanstandungen stehen weit oben: Unter der Stufentabelle übersieht man sie
    const mangel = h('ul.maengel', bad.map((t) => h('li.schlimm', icon('warn', 16), h('span', t))), warn.map((t) => { const id = this.remedy(t); return h('li', icon('info', 16), h('span', t), id ? btn('Anbauen', () => { this.putDown(true); this.sel = -1; const x = this.auto(PARTS[id]); if (x.err) { sfx('nein'); toast(x.err, 'info'); } else this.put(x); }, { cls: 'klein' }) : null); }), !bad.length && !warn.length ? h('li.gut', icon('haken', 16), h('span', 'Keine Beanstandungen. Das ist verdächtig, aber erfreulich.')) : null);
    fill(this.data, h('div.werte', cell('Masse', v ? fmtMass(v.mass) : '–'), cell('Höhe', v ? fmt1((v.box.y1 - v.box.y0) * CELL) + ' m' : '–'), cell('Kosten', fmtMoney(cost)), cell('Tempovorrat Δv', fmt0(dv) + ' m/s', 'Sprich „Delta v“: wie stark die Rakete ihre Geschwindigkeit insgesamt ändern kann. Je mehr, desto weiter.')),
      bad.length || warn.length ? mangel : null,
      h('div.weit', h('label.zeile', h('span', 'Reicht das für'), h('select.feld.schmal', { 'aria-label': 'Reiseziel', onchange: (e) => { this.goal = e.target.value; this.drawData(); } }, h('option', { value: 'erde', selected: this.goal === 'erde' }, 'den Orbit?'), GOALS.map((x) => h('option', { value: x.id, selected: this.goal === x.id }, x.name + '?')))),
        h('div.messlatte', h('i', { style: { width: Math.min(100, dv / top * 100) + '%' } }), steps.map(([, n], i) => h('span', { class: (ja(n) ? 'ja' : 'nein') + (i === steps.length - 1 ? ' ende' : ''), style: { left: n / top * 100 + '%' } }))), h('ul.etappen', steps.map(([t, n]) => h('li', { class: ja(n) ? 'ja' : 'nein' }, icon(ja(n) ? 'haken' : 'zu', 15), h('span', t), h('small', fmt0(n) + ' m/s'))))),
      a.stages.length ? h('table.stufen', h('thead', h('tr', h('th', 'Stufe'), h('th', { data: { tip: 'So viel trägt diese Stufe zum Tempovorrat bei.' } }, 'Δv'), h('th', { data: { tip: 'Schub geteilt durch Gewicht auf der Erde. Zum Abheben muss die erste Stufe über 1 liegen.' } }, 'Schub'), h('th', 'Brennt'))), h('tbody', a.stages.map((s, i) => h('tr', h('td', this.stageName(s)), h('td', fmt0(s.dv)), h('td', { class: i === 0 && s.twr0 < 1.02 ? 'rot' : '' }, fmt1(i ? s.twrV : s.twr0) + '×'), h('td', fmtDur(s.time)))))) : null,
      h('div.zeile', btn('Was heißt Δv, kN, Isp?', () => begriffe(), { ic: 'info', cls: 'klein' })),
      bad.length || warn.length ? null : mangel,
      this.v && !this.loose?.size && a.stages.length ? this.proofBox() : null,
      this.loose?.size ? btn('Lose Teile zusammenschieben', () => { this.snap(); this.rows = A.tidy(this.rows); this.sel = -1; sfx('rasten'); this.changed(); }, { ic: 'stufen', cls: 'klein' }) : null, this.mehr);
    this.mehrZeigen();
    this.bad = bad; setOff(this.launchBtn, bad.length); setOff(this.quick, bad.length); this.why.textContent = bad[0] ?? ''; this.why.hidden = !bad.length;
  }
  /** Sagt am unteren Rand der Tafel, dass es weitergeht, solange dort noch etwas liegt */
  mehrZeigen() { const d = this.data, m = this.mehr, rest = d.scrollHeight - d.clientHeight - d.scrollTop; m.classList.toggle('weg', rest < 14); }
  /** Teil, das eine Beanstandung behebt */
  remedy(t) { const big = this.v?.live.some((p) => p.d.id === 'adler'), id = /Kein Fallschirm/.test(t) ? (big ? 'schirmg' : 'schirm') : /Leitflossen/.test(t) ? 'flosse' : /fehlt ein Hitzeschild/.test(t) ? (big ? 'schildl' : 'schildm') : null; return id && hasPart(this.S, PARTS[id]) && !this.auto(PARTS[id]).err ? id : null; }
  /** Probeflug für die eigene Rakete: Die Balken oben schätzen, hier wird geflogen. */
  proofBox() {
    const key = this.goal + JSON.stringify(this.rows), P = this.proof?.key === key ? this.proof : null; if (!P && this.stopProof) { this.stopProof(); this.stopProof = null; }
    return h('div.probeflug', P?.text ? h('p', { class: P.ok ? 'ja' : 'nein' }, icon(P.ok ? 'haken' : 'warn', 16), h('span', P.text)) : null, btn(P && !P.text ? 'Fliegt zur Probe …' : 'Probeflug rechnen', () => this.prove(key), { ic: 'rakete', cls: 'klein', off: !!P }));
  }
  prove(key) {
    const v = this.v, load = !v.crewMax && !v.chutes.length, job = { to: this.goal, land: this.goal !== 'erde' && !v.live.some((p) => p.load === 'station' || p.load === 'satellit') }, P = this.proof = { key, text: '' }, name = goalName(this.goal);
    this.stopProof = crunch(prove(this.rows.map((r) => [...r]), job, this.S.ut), () => {}, (r) => {
      this.stopProof = null; const x = r?.r, why = r?.why ? ` ${r.why}.` : ''; P.ok = !!r?.ok;
      P.text = P.ok ? (load ? `Kommt heil ${name}. Ein Rückflug ist nicht vorgesehen.` : `Geschafft: ${name} und wieder zurück, mit ${fmt0(r.spare)} m/s Reserve.`) : x?.down ? `Landen ja, zurück nein.${why}` : x?.there ? `Bis in die Umlaufbahn, aber nicht zur Landung.${why}` : `Kommt nicht ${name}.${why}`; sfx(P.ok ? 'rasten' : 'nein'); this.drawData();
    }); this.drawData();
  }
  drawCrew() {
    const S = this.S, v = this.v, seats = v?.crewMax ?? 0, free = S.crew.filter((p) => p.at === 'erde'), con = this.app.g.bookable(), used = this.crew.length + this.guestSeats();
    const pick = (p) => { const i = this.crew.indexOf(p.id); if (i >= 0) this.crew.splice(i, 1); else { if (this.crew.length + this.guestSeats() >= seats) { if (seats - this.guestSeats() < 1) { sfx('nein'); return; } this.crew.pop(); } this.crew.push(p.id); } sfx('tipp'); this.drawCrew(); this.drawData(); };
    fill(this.crewBox, h('h3', 'Besatzung', h('span.marke', `${used} von ${seats} Plätzen`)), !seats ? h('p.matt', v?.live.some((p) => p.d.probe) ? 'Diese Rakete fliegt sich selbst. Die Besatzung hat frei.' : 'Ohne Kapsel gibt es keine Plätze.') : h('div.leute', free.map((p) => h('button.mensch', { type: 'button', 'aria-pressed': String(this.crew.includes(p.id)), class: this.crew.includes(p.id) ? 'an' : '', onclick: () => pick(p) }, portrait(p, 46), h('span', h('b', p.name), h('small', `Flug ${p.skill.flug}, Forschung ${p.skill.forschung}, Technik ${p.skill.technik}`)))), !free.length ? h('p.matt', 'Alle sind unterwegs oder auf Erholung.') : null), seats && free.length ? skillLegend() : null,
      con.length && seats ? h('div.leute', h('h3', 'Zahlende Gäste'), con.map((c) => h('button.mensch', { type: 'button', class: this.guests.includes(c.id) ? 'an' : '', 'aria-pressed': String(this.guests.includes(c.id)), onclick: () => { const i = this.guests.indexOf(c.id); if (i >= 0) this.guests.splice(i, 1); else { while (this.crew.length + this.guestSeats() + c.goal.n > seats && this.crew.length > (v.live.some((p) => p.d.probe) ? 0 : 1)) this.crew.pop(); if (this.crew.length + this.guestSeats() + c.goal.n > seats) { sfx('nein'); toast('Dafür fehlen Sitzplätze.', 'warn'); return; } this.guests.push(c.id); } sfx('tipp'); this.drawCrew(); this.drawData(); } }, h('span.gastbild', icon('koffer', 26)), h('span', h('b', c.client), h('small', c.title))))) : null);
  }

  // ---------- Palette ----------
  drawPalette() {
    const S = this.S; fill(this.catBar, CATS.map((c) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(c.id === this.cat), class: c.id === this.cat ? 'an' : '', onclick: () => { this.cat = c.id; sfx('tipp'); this.drawPalette(); this.tiles.scrollTop = this.tiles.scrollLeft = 0; } }, icon({ kapsel: 'helm', tank: 'tank', antrieb: 'triebwerk', struktur: 'stufen', landung: 'schirm', forschung: 'thermo', nutzlast: 'kiste' }[c.id], 20), h('span', c.name))));
    const list = PART_LIST.filter((d) => d.cat === this.cat).sort((a, b) => !hasPart(S, a) - !hasPart(S, b)); fill(this.tiles, this.cat === 'antrieb' ? h('p.kachelhilfe', 'kN ist die Kraft, Isp die Sparsamkeit. Von beidem ist mehr besser.') : null, list.map((d) => this.tile(d)));
  }
  tile(d) {
    const ok = hasPart(this.S, d), im = h('div.bild'), stat = d.eng ? `${fmt0(d.eng.fv / 1000)} kN, Isp ${d.eng.iv}` : d.fuel ? `${fmtMass(d.fuel)} Treibstoff` : d.crew ? `${d.crew} ${d.crew === 1 ? 'Platz' : 'Plätze'}` : d.lm ? fmtMass(d.m + d.lm) : fmtMass(d.m);
    const t = h('button.teil', { type: 'button', class: ok ? '' : 'zu', 'aria-label': `${d.name}, ${fmtMoney(d.cost)}` }, im, h('span', h('b', d.name), h('small', stat)), h('em', ok ? d.cost < 0.1 ? fmt2(d.cost) + '\u00a0Mio.\u00a0€' : fmtMoney(d.cost) : icon('schloss', 15)));
    im.append(thumb([[d.id, 0, 0, false]], 76, 76, 2)); if (!ok) { t.addEventListener('click', () => { sfx('nein'); toast(`„${d.name}“ braucht die Technik „${TECH[d.tech].name}“.`, 'info', 'schloss'); }); return t; }
    // Am Fenster lauschen: Eine schnelle Bewegung hat die Kachel verlassen, ehe diese davon erfährt.
    t.addEventListener('pointerdown', (e) => {
      if (e.button || this.drag) return; const p0 = { x: e.clientX, y: e.clientY }, touch = e.pointerType === 'touch', off = () => { for (const [k, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) window.removeEventListener(k, f); }, end = (q) => { if (q.pointerId === e.pointerId) off(); };
      const move = (q) => { if (q.pointerId !== e.pointerId) return; const dx = q.clientX - p0.x, dy = q.clientY - p0.y; if (Math.hypot(dx, dy) > (touch ? 14 : 5) && (!touch || this.escapes(dx, dy))) { off(); t.releasePointerCapture?.(q.pointerId); this.startDrag([[d.id, 0, 0, false]], d.w / 2, d.h / 2, q, null); } };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    });
    t.addEventListener('click', () => { if (this.justDragged) { this.justDragged = false; return; } this.grab(d); }); t.dataset.tip = d.desc; t.dataset.id = d.id; if (this.hand?.id === d.id && !this.hand.before) t.classList.add('inhand'); return t;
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
  /** Übliche Stelle für ein Teil, ohne etwas zu verändern: { rows, n, x, y } oder { err }. Ist eines gewählt, richtet es sich nach diesem. */
  auto(d) {
    const S = this.rows, no = (err) => ({ err }), row = [d.id, -d.w / 2, 0, false]; if (!S.length) return d.side ? no('Seitenteile brauchen erst etwas, woran sie sich festhalten können.') : { rows: [row], n: 1, x: 0, y: 0 };
    const col = A.column(S), J = this.joints(), sel = S[this.sel], on = sel && A.inStack(sel) ? sel : null, at = (rows, k, n = 1, extra) => ({ rows, n, x: 0, y: J[k] ?? 0, extra });
    if (d.side) return this.autoSide(d); if (d.eng?.solid) return this.boosterSpots(d)[0] ?? no('Booster brauchen einen Tank mit freien Seiten, an dem sie sich festhalten können.');
    if (on && PARTS[on[0]].cat === d.cat && !d.dec === !PARTS[on[0]].dec) { const out = A.replacePart(S, this.sel, d.id); if (out) return { rows: out, n: 0, x: 0, y: on[2] + PARTS[on[0]].h / 2, swap: true }; }
    if (on) { const k = col.indexOf(this.sel); for (const j of [k + 1, k]) { const out = A.insert(S, [row], j); if (out) return at(out, j); } }
    if (!d.att.includes('T')) { // Spitzen und Fallschirme schließen oben ab, erst den Stapel, dann die Booster
      const top = S[col.at(-1)]; if (top && PARTS[top[0]].att.includes('T')) { const out = A.insert(S, [row], col.length); if (out) return at(out, col.length); }
      return this.places([[d.id, 0, 0, false]]).find((q) => q.kind === 'oben') ?? no(top ? `Ganz oben sitzt schon „${PARTS[top[0]].name}“.` : 'Dafür ist kein Platz frei.');
    }
    const { k, ring } = A.bestJoint(S, d.id); let base = S, extra = '', n = 1;
    if (ring) { const low = S[col[0]], w = low ? PARTS[low[0]].w : 4, r = [w > 4 ? 'dl' : 'dm', 'dm', 'ds'].find((x) => PARTS[x].w <= Math.max(w, d.w) && hasPart(this.S, PARTS[x])), out = r && A.insert(base, [[r, -PARTS[r].w / 2, 0, false]], 0); if (out) { base = out; n = 2; extra = 'Neue Stufe darunter, mit Trennring. Nun fehlt ihr noch ein Tank.'; } }
    const out = A.insertNear(base, [row], k); if (!out) return no(`Für „${d.name}“ ist gerade kein passender Platz frei.`); if (n === 2) return at(out, 0, 2, extra);
    const y = out.at(-1)[2]; return at(out, Math.max(0, J.findIndex((j) => j >= y)));
  }
  /** Höhen der Fugen im Stapel, von ganz unten bis ganz oben */
  joints() { const c = A.column(this.rows).map((i) => this.rows[i]), l = c.map((r) => r[2]); if (c.length) l.push(c.at(-1)[2] + PARTS[c.at(-1)[0]].h); return l; }
  /** Flossen nach unten, Beine an die oberste Stufe mit Triebwerk, Messgeräte nach oben */
  autoSide(d) {
    const S = this.rows, own = this.sel >= 0, col = A.column(S), st = A.stages(S), leg = d.leg ? st.findLast((q) => q.eng && q.tank) : null, area = leg ? new Set(col.slice(leg.from, leg.to)) : null, low = d.fin || d.leg || d.dec;
    let list = this.spots(d.id).filter((q) => q.side === 'rechts' && !S[q.i][3]); const pick = own ? list.filter((q) => q.i === this.sel) : []; if (pick.length) list = pick; else { const mid = list.filter((q) => A.inStack(S[q.i]) && PARTS[S[q.i][0]].cat !== 'kapsel'); const leaf = area ? mid.filter((q) => area.has(q.i) && PARTS[S[q.i][0]].fuel) : []; list = leaf.length ? leaf : mid;
      if (d.sci || d.drill) { const L = A.lander(S), y = Math.min(...[...L].map((i) => S[i][2])); list = mid.filter((q) => S[q.i][2] >= y); if (!list.length && mid.length) return { err: 'An der Stufe, die am Ziel ankommt, ist kein Platz mehr. Weiter unten fiele das Gerät unterwegs mit ab.' }; } }
    const cost = (q) => { const p = PARTS[S[q.i][0]], y0 = S[q.i][2]; return low ? Math.abs(q.n[2] - y0) * 2 + q.n[2] : -q.n[2] + (q.n[2] < y0 || q.n[2] + d.h > y0 + p.h ? 100 : 0); }, best = list.sort((a, b) => cost(a) - cost(b))[0];
    if (!best) return { err: `Für „${d.name}“ ist an den Seiten kein Platz frei.` }; const add = [best.n], t = this.twin(best.n); if (low && this.mirror && ![...S, ...add].some((q) => hits(t, q))) add.push(t);
    return { rows: [...S, ...add], n: add.length, x: best.n[1] + d.w / 2, y: best.n[2] + d.h / 2, kind: 'seite' };
  }
  /** Boosterpaare samt Seitentrennern, je Tank eine Stelle */
  boosterSpots(d) {
    const S = this.rows, out = []; if (!hasPart(this.S, PARTS.dr)) return out;
    for (const r of S.filter((q) => PARTS[q[0]].fuel && PARTS[q[0]].att.includes('R') && A.inStack(q) && PARTS[q[0]].h >= 4).sort((a, b) => a[2] - b[2])) {
      const p = PARTS[r[0]], x = r[1] + p.w, y = r[2]; for (const sink of d.h > 10 ? [2, 1, 0] : [0]) { const add = [['dr', x, y + 1, false], ...(d.h > 4 && p.h >= 4 ? [['dr', x, y + (p.h > 4 ? 5 : 2), false]] : []), [d.id, x + 1, Math.max(0, y - sink), false]], uniq = add.filter((a, i) => !add.slice(0, i).some((b) => hits(a, b))), all = [...uniq, ...uniq.map((a) => this.twin(a))];
      if (!all.some((a) => S.some((q) => hits(a, q)))) { out.push({ rows: [...S, ...all], n: all.length, x: x + 1 + d.w / 2, y: y + p.h / 2, kind: 'seite' }); break; } }
    } return out;
  }
  /** Seitliche Gruppe an einer Stelle anbauen, bei eingeschaltetem Spiegeln auf beiden Seiten. Null, wenn sie aneckt. */
  sideBuild(group, q) {
    const d = PARTS[group[0][0]], S = this.rows, turn = d.side && q.n[3] !== group[0][3], add = this.placed(group, q.n[1], q.n[2], turn); if (add.some((a) => S.some((b) => hits(a, b)))) return null;
    const tw = this.mirror && Math.abs(q.n[1] + d.w / 2) > 0.1 ? add.map((r) => this.twin(r)) : [], both = tw.length && !tw.some((t) => [...S, ...add].some((b) => hits(t, b))) ? [...add, ...tw] : add;
    const free = (l) => new Vessel(l).parts.filter((p) => p.seg < 0).length, was = free(S), use = [both, add].find((l) => free([...S, ...l]) <= was); return use ? { rows: [...S, ...use], n: use.length, turn } : null; // nur, was danach auch hält
  }
  /** Alle Andockpunkte für eine Gruppe, der empfohlene ist markiert. */
  places(group, suggest = false) {
    const S = this.rows, id = group[0][0], d = PARTS[id], out = [];
    if (!d.side) {
      // Unter ein Triebwerk gehört nur ein Trennring, sonst bläst es in den Tank
      const bad = (l) => { const c = A.column(l); return c.filter((i, k) => k && PARTS[l[i][0]].eng && !PARTS[l[c[k - 1]][0]].dec).length; }, was = bad(S);
      if (S.length) this.joints().forEach((y, k) => { const rows = A.insert(S, group, k); if (rows && bad(rows) <= was) out.push({ rows, n: group.length, x: 0, y, kind: 'fuge' }); });
      for (const q of this.spots(id)) if (q.side === 'oben' && !A.inStack(S[q.i]) && !(this.mirror && q.n[1] < 0)) { const b = this.sideBuild(group, q); if (b) out.push({ ...b, x: q.n[1] + d.w / 2, y: q.n[2], kind: 'oben' }); }
      if (d.eng?.solid) out.push(...this.boosterSpots(d));
    } else {
      const by = new Map(); for (const q of this.spots(id)) { if (q.side !== 'rechts' && q.side !== 'links' || this.mirror && q.side === 'links') continue; const k = q.i + q.side; if (!by.has(k)) by.set(k, []); by.get(k).push(q); }
      for (const l of by.values()) { const h = S[l[0].i], y0 = h[2], y1 = y0 + PARTS[h[0]].h, fit = l.filter((q) => q.n[2] >= y0 && q.n[2] + d.h <= y1), z = (fit.length ? fit : l).sort((a, b) => a.n[2] - b.n[2]), use = new Set([z[0], ...(z.length > 5 ? [z[z.length >> 1]] : []), ...(z.length > 2 ? [z.at(-1)] : [])]); for (const q of use) { const b = this.sideBuild(group, q); if (b) out.push({ ...b, x: q.n[1] + d.w / 2, y: q.n[2] + d.h / 2, kind: 'seite' }); } }
    }
    if (suggest) { const a = this.auto(d); if (a.rows) { const m = out.find((q) => same(q.rows, a.rows)); if (m) Object.assign(m, { best: true, extra: a.extra }); else out.push({ ...a, kind: a.kind ?? 'fuge', best: true }); } else { out.err = a.err; } }
    return out;
  }

  // ---------- Teil in der Hand ----------
  /** Teil aus dem Lager in die Hand nehmen: Der Tisch zeigt, wo es hinpasst. Ein zweiter Tipp auf dieselbe Kachel nimmt die empfohlene Stelle. */
  grab(d) {
    if (this.hand?.id === d.id && !this.hand.before) { const b = this.hand.marks.find((m) => m.best); if (b) this.put(b); return; }
    const sel = this.sel; this.putDown(true); this.sel = sel; if (!this.rows.length) { const a = this.auto(d); if (a.err) { sfx('nein'); toast(a.err, 'info'); } else this.put(a); return; }
    const marks = this.places([[d.id, 0, 0, false]], true); if (!marks.length) { sfx('nein'); toast(marks.err ?? 'Dafür ist kein Platz frei.', 'info'); this.showInfo(); return; }
    this.hand = { id: d.id, marks, tip: marks.err }; this.app.konrad.hide(); sfx('greifen'); this.showInfo(); this.markTile();
  }
  /** Der Knopf auf der Karte. Am Telefon bleibt die Karte danach offen: Sonst träfe der nächste Tipp an derselben Stelle die Rakete. */
  putBest(m) { const H = this.hand, d = PARTS[H.id], neu = !H.before && !m.swap; this.put(m); if (this.phone && neu && !this.hand && this.places([[d.id, 0, 0, false]], true).length) { this.sel = -1; this.grab(d); } }
  /** Eingebautes Teil in die Hand nehmen, um es zu versetzen */
  lift(i) {
    const r = this.rows[i], before = JSON.stringify(this.rows), was = this.sel, group = this.takeOut(i).map((q) => [q[0], q[1] - r[1], q[2] - r[2], q[3]]); this.sel = -1; const marks = this.places(group).filter((m) => !same(m.rows, JSON.parse(before)));
    if (!marks.length) { this.rows = JSON.parse(before); this.sel = was; this.changed(); sfx('nein'); toast(`„${PARTS[r[0]].name}“ passt an keine andere Stelle.`, 'info'); return; }
    this.hand = { id: r[0], marks, before, group }; sfx('greifen'); this.showInfo(); this.dirty = true;
  }
  /** Teil samt Anhang abnehmen: Der Stapel schließt sich darunter, Seitliches kommt mit. */
  takeOut(i) {
    let group; if (A.inStack(this.rows[i])) { const t = A.take(this.rows, i); group = t.group; this.rows = t.rest; if (t.lost) toast('Ein Seitenteil fand keinen Platz mehr und wurde abgenommen.', 'info'); } else { const { a, b } = this.sideGroup(i); group = a.map((k) => [...this.rows[k]]); this.rows = this.rows.filter((_, k) => !a.includes(k) && !b.includes(k)); }
    this.v = this.rows.length ? new Vessel(this.rows) : null; return group;
  }
  put(m) {
    const H = this.hand; this.past.push(H?.before ?? JSON.stringify(this.rows)); if (this.past.length > 60) this.past.shift(); this.future = []; this.rows = m.rows.map((r) => [...r]); this.hand = null; this.hover = null; this.sel = -1; this.flash = m.n ? { t: this.t, n: m.n } : null; sfx('rasten'); this.markTile(); this.changed(); if (m.extra) toast(m.extra, 'info');
  }
  /** Hand leeren. Ein angehobenes Teil kommt an seinen alten Platz zurück. */
  putDown(quiet) { const H = this.hand; if (!H) return; this.hand = null; this.hover = null; if (H.before) { this.rows = JSON.parse(H.before); this.changed(); } if (!quiet) sfx('klick'); this.markTile(); this.showInfo(); this.dirty = true; }
  markTile() { for (const t of this.tiles.children) t.classList.toggle('inhand', !!this.hand && !this.hand.before && t.dataset.id === this.hand.id); }
  twin([id, x, y, flip]) { return [id, -x - PARTS[id].w, y, PARTS[id].side ? !flip : flip]; }
  /** Teil samt allem, was nur an ihm hängt */
  subtree(i) {
    const v = this.v, all = this.rows.map((_, k) => k), root = v?.root >= 0 ? v.root : A.column(this.rows)[0] ?? 0; if (!v || this.loose.has(i)) return [i]; if (i === root) return all; // ohne Kapsel zählt das unterste Stapelteil als Wurzel
    const seen = new Set([root]), q = [root]; while (q.length) for (const [j] of v.adj[q.pop()] ?? []) if (j !== i && !seen.has(j)) { seen.add(j); q.push(j); } return [i, ...all.filter((k) => k !== i && !seen.has(k) && !this.loose.has(k))];
  }
  /** Seitenteil samt allem, was es trägt; bei eingeschaltetem Spiegeln auch das Gegenstück */
  sideGroup(i) { const a = this.subtree(i), r = this.rows; if (!this.mirror) return { a, b: [] }; const b = a.map((k) => { const t = this.twin(r[k]).join(); return r.findIndex((q, j) => !a.includes(j) && q.join() === t); }); return { a, b: b.every((k) => k >= 0) ? b : [] }; }
  remove(i) {
    this.putDown(true); this.snap(); if (A.inStack(this.rows[i])) this.rows = A.removePart(this.rows, i); else { const { a, b } = this.sideGroup(i); this.rows = this.rows.filter((_, k) => !a.includes(k) && !b.includes(k)); }
    this.sel = -1; sfx('weg'); this.changed();
  }
  /** Gewähltes Stapelteil um einen Platz versetzen, mit allem, was seitlich daran hängt */
  shift(dir) {
    const out = this.shifted(this.sel, dir); if (!out) { sfx('nein'); return; } this.snap(); this.rows = out; this.sel = out.length - this.shiftN; sfx('rasten'); this.changed();
  }
  shifted(i, dir) { const k = A.column(this.rows).indexOf(i), { group, rest, lost } = A.take(this.rows, i); this.shiftN = group.length; return k + dir < 0 || lost ? null : k + dir > A.column(rest).length ? null : A.insert(rest, group, k + dir); }

  // ---------- Ziehen ----------
  bind() {
    const e = this.cv, P = (ev) => { const r = e.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }; let press = null, pinch = null; const pts = new Map();
    e.addEventListener('contextmenu', (ev) => ev.preventDefault());
    e.addEventListener('touchend', (ev) => ev.preventDefault(), { passive: false }); // sonst trifft derselbe Tipp die Teilekarte, die sich gerade darunter öffnet
    e.addEventListener('pointerdown', (ev) => { const p = P(ev), i = this.partAt(p, ev.pointerType === 'touch' ? 15 : 5); pts.set(ev.pointerId, p); if (pts.size === 2) { press = null; const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); return; } if (ev.button === 2) { if (i >= 0) this.remove(i); return; } const mark = this.markAt(p, ev.pointerType === 'touch'); press = { ...p, i: mark ? -1 : i, mark, id: ev.pointerId, py: this.panY, px: this.panX }; });
    e.addEventListener('pointermove', (ev) => { const p = P(ev); if (pts.has(ev.pointerId)) pts.set(ev.pointerId, p); if (pinch && pts.size === 2) { const [a, b] = [...pts.values()], q = Math.hypot(a.x - b.x, a.y - b.y); this.zoomAt({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, q / pinch); pinch = q; return; } if (!press) { const m = this.hand && this.markAt(p); if (m !== this.hover) { this.hover = m || null; this.dirty = true; } if (m) { e.style.cursor = 'pointer'; this.over = -1; return; } const i = this.partAt(p); if (i !== this.over) { this.over = i; this.dirty = true; e.style.cursor = i >= 0 ? 'grab' : 'default'; } return; }
      if (Math.hypot(p.x - press.x, p.y - press.y) > 6) { if (press.i >= 0) { const lift = this.hand?.before; this.putDown(true); if (!lift) this.pick(press, ev); press = null; } else { this.panY = press.py + p.y - press.y; if (this.zoom > 1) this.panX = press.px + p.x - press.x; press.moved = true; this.dirty = true; } } });
    const up = (ev) => { pts.delete(ev.pointerId); if (pts.size < 2) pinch = null; if (press && ev.type === 'pointerup' && !press.moved) { if (press.mark) { const m = press.mark; press = null; this.put(m); return; } if (this.hand) { const lift = !!this.hand.before; this.putDown(); if (lift || press.i < 0) { press = null; return; } } this.sel = press.i === this.sel ? -1 : press.i; if (press.i >= 0) sfx('tipp'); this.showInfo(); this.dirty = true; } press = null; }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    e.addEventListener('wheel', (ev) => { ev.preventDefault(); this.zoomAt(P(ev), Math.exp(-ev.deltaY * 0.0014)); }, { passive: false });
  }
  /** Ein Teil vom Tisch nehmen: Der Stapel schließt sich darunter, Seitliches kommt mit. */
  pick(press, ev) {
    const i = press.i, r = this.rows[i], g = this.cellAt(press), before = JSON.stringify(this.rows), group = this.takeOut(i);
    this.startDrag(group.map((q) => [q[0], q[1] - r[1], q[2] - r[2], q[3]]), g.x - r[1], g.y - r[2], ev, before);
  }
  startDrag(rows, gx, gy, ev, before) {
    if (!before) this.putDown(true); sfx('greifen'); this.sel = -1; this.showInfo(); this.app.konrad.hide(); this.el.classList.add('zieht'); const D = this.drag = { rows, gx, gy, before, x: ev.clientX, y: ev.clientY, lift: ev.pointerType === 'touch' ? 46 : 0 }; D.tall = PARTS[rows[0][0]].side ? 0 : PARTS[rows[0][0]].h; D.marks = this.places(rows); this.dirty = true;
    const move = (e) => { e.preventDefault(); D.x = e.clientX; D.y = e.clientY; this.hoverDrag(); }, end = (e) => { for (const [k, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) window.removeEventListener(k, f, true); this.drop(e.type === 'pointercancel'); };
    window.addEventListener('pointermove', move, { capture: true, passive: false }); window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true); this.hoverDrag();
  }
  hoverDrag() {
    const D = this.drag, r = this.cv.getBoundingClientRect(), x = D.x - r.left, y = D.y - r.top - D.lift; D.in = x > -20 && x < r.width + 20 && y > -20 && y < r.height + 10; this.el.classList.toggle('wegwerfen', !D.in && !!D.before); this.dirty = true; if (!D.in) { D.at = null; return; }
    const v = this.view(), cx = (x - v.cx) / v.s - D.gx, cy = (v.y0 - y) / v.s - D.gy; D.px = cx; D.py = cy; const at = this.target(cx, cy);
    if (at && at.key !== D.at?.key) sfx('tipp'); D.at = at;
  }
  /** Wo rastet das Gezogene ein? Im Stapel zwischen zwei Teile, sonst seitlich. Liefert die fertige Rakete; neue Teile stehen am Ende. */
  target(cx, cy) {
    const D = this.drag, id = D.rows[0][0], d = PARTS[id]; if (!this.rows.length) return d.side ? null : { key: 'erstes', rows: this.placed(D.rows, -d.w / 2, 0, false), n: D.rows.length };
    const near = this.spots(id).map((q) => ({ ...q, q: Math.hypot(q.n[1] - cx, q.n[2] - cy) })).sort((a, b) => a.q - b.q), col = A.column(this.rows), half = col.length ? Math.max(...col.map((i) => PARTS[this.rows[i][0]].w)) / 2 : 0;
    const side = () => { for (const q of near) { if (!d.side && (q.side === 'oben' || q.side === 'unten') && A.inStack(this.rows[q.i]) || !d.side && q.q > 4) continue; const b = this.sideBuild(D.rows, q); if (b) return { key: q.n.join(), ...b }; } return null; };
    if (d.side) return side(); if (Math.abs(cx + d.w / 2) > half + d.w * 0.3) { const s = side(); if (s) return s; }
    const my = cy + d.h / 2, joint = col.map((i) => this.rows[i][2]); if (col.length) { const l = this.rows[col.at(-1)]; joint.push(l[2] + PARTS[l[0]].h); }
    for (const k of joint.map((_, i) => i).sort((a, b) => Math.abs(joint[a] - my) - Math.abs(joint[b] - my))) { const out = A.insert(this.rows, D.rows, k); if (out) return { key: 'fuge' + k, rows: out, n: D.rows.length }; }
    return side();
  }
  /** Gezogene Teile an neuer Stelle, bei Seitenwechsel gespiegelt */
  placed(rows, x, y, turn) { const w0 = PARTS[rows[0][0]].w; return rows.map(([id, dx, dy, f]) => (turn ? [id, x + w0 - dx - PARTS[id].w, y + dy, PARTS[id].side ? !f : f] : [id, x + dx, y + dy, f])); }
  drop(cancel) {
    const D = this.drag, a = D.at; this.drag = null; this.justDragged = !D.before; setTimeout(() => { this.justDragged = false; }, 60); this.el.classList.remove('zieht', 'wegwerfen'); if (cancel) { if (D.before) this.rows = JSON.parse(D.before); this.changed(); return; }
    const back = () => { if (D.before) this.rows = JSON.parse(D.before); this.changed(); };
    if (!D.in) { if (D.before) { this.past.push(D.before); this.future = []; sfx('weg'); } this.changed(); return; }
    if (!a) { sfx('nein'); toast(PARTS[D.rows[0][0]].side ? 'Seitenteile brauchen eine freie Wand an der Rakete.' : 'Dort passt das Teil nicht hin.', 'info'); back(); return; }
    this.past.push(D.before ?? JSON.stringify(this.rows)); this.future = []; this.rows = a.rows; sfx('rasten'); this.changed(); if (D.before && same(JSON.parse(D.before), this.rows)) { this.past.pop(); setOff(this.bUndo, !this.past.length); }
  }

  // ---------- Zeichnen ----------
  /** Maßstab und Lage: ganze Rakete sichtbar, Boden unten */
  view() { return this.cur ??= this.fit(); }
  /** Sanft nachführen, damit beim Greifen nichts springt */
  glide(dt) { const f = this.fit(), v = this.cur; if (!v || v.w !== this.w || v.h !== this.h) { this.cur = f; this.dirty = true; return; } const k = 1 - Math.exp(-dt * 16); if (Math.abs(f.s - v.s) + Math.abs(f.y0 - v.y0) + Math.abs(f.cx - v.cx) < 0.05) { Object.assign(v, f); return; } v.s += (f.s - v.s) * k; v.y0 += (f.y0 - v.y0) * k; v.cx += (f.cx - v.cx) * k; this.dirty = true; if (this.drag) this.hoverDrag(); }
  fit() { const v = this.v, H = (v ? v.box.y1 - v.box.y0 : 0) + (this.drag?.tall ?? 0), W = v ? Math.max(8, v.box.x1 - v.box.x0) : 8, small = this.w < 640, low = this.low ?? 0, s = clamp(Math.min((this.h - low - (small ? 98 : 114)) / Math.max(H, 14), (this.w - 60) / (W + 6)), 4, 30) * this.zoom; return { s, cx: this.w * 0.5 + this.panX, y0: this.h - low - (small ? 30 : 46) + this.panY, w: this.w, h: this.h }; }
  cellAt(p) { const v = this.view(); return { x: (p.x - v.cx) / v.s, y: (v.y0 - p.y) / v.s }; }
  /** Teil unter dem Zeiger. Kleine Seitenteile haben Vorrang und einen Rand zum Treffen. */
  partAt(p, slack = 5) {
    const v = this.view(); let best = -1, least = Infinity;
    this.rows.forEach((r, i) => { const b = box(r), dx = Math.max(v.cx + b[0] * v.s - p.x, 0, p.x - v.cx - b[2] * v.s), dy = Math.max(v.y0 - b[3] * v.s - p.y, 0, p.y - v.y0 + b[1] * v.s), side = PARTS[r[0]].side, d = Math.hypot(dx, dy); if (d > (side ? slack : Math.min(slack, 5))) return; const q = d - (side ? slack * 0.5 : 0); if (q < least) { least = q; best = i; } }); return best;
  }
  /** Vergrößern, ohne dass die Stelle unter dem Finger wegwandert */
  zoomAt(p, k) { const a = this.fit(), x = (p.x - a.cx) / a.s, y = (a.y0 - p.y) / a.s; this.zoom = clamp(this.zoom * k, 0.6, 5); const b = this.fit(); if (this.zoom <= 1) { this.panX = 0; this.panY = 0; } else { this.panX += p.x - b.cx - x * b.s; this.panY += p.y - b.y0 + y * b.s; } this.dirty = true; }
  whole() { this.zoom = 1; this.panX = this.panY = 0; this.dirty = true; }
  frame(dt) { this.t += dt; this.glide(dt); this.part(dt); if (this.drag || this.dirty || (this.beat = (this.beat ?? 0) + dt) > 0.05) { this.beat = 0; this.dirty = false; this.draw(); } }
  /** Beim Ziehen rücken die Teile an der Einbaustelle auseinander. */
  part(dt) { const h = this.hover, D = this.drag ?? (this.hand && h && !h.swap && !(h.best && h.n === 2 && h.kind === 'fuge') ? { at: h } : null); if (!D) { this.gap = null; return; } const n = this.rows.length; if (!this.gap || this.gap.length !== n) this.gap = this.rows.map(() => 0); const k = 1 - Math.exp(-dt * 18); for (let i = 0; i < n; i++) this.gap[i] += ((D.at ? D.at.rows[i][2] - this.rows[i][2] : 0) - this.gap[i]) * k; if (!this.drag) this.dirty = true; }
  one(c, r, s, ghost) { const d = PARTS[r[0]]; if (d.leg) { c.save(); c.translate(r[3] ? r[1] + d.w : r[1], -(r[2] + d.h)); if (r[3]) c.scale(-1, 1); legArt(c, d, ghost ? 0 : 0, 0); c.restore(); } else drawPart(c, d, r[1], r[2], r[3], s); }
  draw() {
    const c = this.c; if (!c) return; const W = this.w, H = this.h, v = this.view(), s = v.s; c.setTransform(this.d, 0, 0, this.d, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, FARBE.petrol2); g.addColorStop(1, FARBE.petrol3); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // Hallenwand mit Stützen, davor das Messraster
    for (let x = W / 2 % 190 - 190; x < W; x += 190) { c.fillStyle = al(FARBE.kohle, 0.2); c.fillRect(x - 11, 0, 22, H); c.fillStyle = al(FARBE.creme, 0.05); c.fillRect(x - 11, 0, 3, H); }
    c.lineWidth = FORM.haar; const m = 2 * s, step = m < 9 ? 5 : 1; c.beginPath(); for (let i = -Math.ceil(W / m); i <= W / m; i++) { const x = Math.round(v.cx + i * m) + 0.5; if (i % step === 0) { c.moveTo(x, 0); c.lineTo(x, v.y0); } } for (let i = 0; i * m < v.y0; i++) if (i % step === 0) { const y = Math.round(v.y0 - i * m) + 0.5; c.moveTo(0, y); c.lineTo(W, y); } c.strokeStyle = al(FARBE.see6, 0.1); c.stroke();
    c.fillStyle = al(FARBE.see6, 0.7); c.font = schrift(12, { fett: false }); c.textAlign = 'left'; for (let i = 5; i * m < v.y0 - 20; i += 5) { const y = v.y0 - i * m; c.fillRect(0, y, 9, 1.5); c.fillText(i + ' m', 13, y + 4); }
    // Boden
    c.fillStyle = FARBE.fels4; c.fillRect(0, v.y0, W, H - v.y0 + 400); c.fillStyle = FARBE.stahl4; c.fillRect(0, v.y0, W, 5); c.save(); c.beginPath(); c.rect(0, v.y0 + 9, W, 10); c.clip(); c.fillStyle = FARBE.gold3; c.fillRect(0, v.y0 + 9, W, 10); c.fillStyle = INK; for (let x = -20; x < W + 20; x += 22) { c.beginPath(); c.moveTo(x, v.y0 + 19); c.lineTo(x + 10, v.y0 + 9); c.lineTo(x + 21, v.y0 + 9); c.lineTo(x + 11, v.y0 + 19); c.fill(); } c.restore();
    // Kran hält, was gerade gezogen wird
    const D = this.drag; let hook = v.cx + Math.sin(this.t * 0.25) * 26, hy = 46; if (D?.in && D.px !== undefined) { hook = v.cx + (D.px + D.gx) * s; hy = v.y0 - (D.py + Math.max(...D.rows.map((r) => r[2] + PARTS[r[0]].h))) * s - 16; }
    c.fillStyle = ORANGE; c.fillRect(0, 0, W, 9); c.fillStyle = tint(ORANGE, -0.3); c.fillRect(0, 9, W, 2); c.fillStyle = INK; c.fillRect(hook - 20, 6, 40, 11); c.strokeStyle = INK; c.lineWidth = FORM.strich; c.beginPath(); c.moveTo(hook, 16); c.lineTo(hook, Math.max(26, hy)); c.stroke(); c.beginPath(); c.arc(hook, Math.max(26, hy) + 6, 6, -Math.PI / 2, Math.PI * 0.9); c.lineWidth = FORM.strich; c.stroke();
    // Größenvergleich
    const px = v.cx + ((this.v?.box.x1 ?? 4) + 5) * s; c.save(); c.translate(Math.min(W - 26, px), v.y0); c.scale(2 * s, 2 * s); drawSuit(c, { ground: true, face: -1, act: 0, col: JOB.technik, t: this.t }); c.restore();
    c.save(); c.translate(v.cx, v.y0); c.scale(s, s); const S = s * this.d;
    const shown = this.gap && this.gap.length === this.rows.length ? this.rows.map((r, i) => [r[0], r[1], r[2] + this.gap[i], r[3]]) : this.rows; for (const r of shown) if (PARTS[r[0]].side) this.one(c, r, S); for (const r of shown) if (!PARTS[r[0]].side) this.one(c, r, S);
    if (this.loose.size && !D && !this.hand) { this.rows.forEach((r, i) => { if (!this.loose.has(i)) return; const b = box(r); c.fillStyle = al(FARBE.rot3, 0.4); c.fillRect(b[0], -b[3], b[2] - b[0], b[3] - b[1]); }); }
    const mark = (i, col, w) => { const r = this.rows[i]; if (!r) return; const b = box(r); c.strokeStyle = col; c.lineWidth = w / s; c.strokeRect(b[0] - 0.12, -b[3] - 0.12, b[2] - b[0] + 0.24, b[3] - b[1] + 0.24); }; if (!D && this.over >= 0 && this.over !== this.sel) mark(this.over, al(FARBE.creme, 0.65), 1.5); if (this.sel >= 0) mark(this.sel, FARBE.gold4, 2.5);
    if (D) {
      if (D.in && D.at) { const add = D.at.rows.slice(-D.at.n); c.globalAlpha = 0.7; for (const r of add) this.one(c, r, S, true); c.globalAlpha = 1; c.strokeStyle = FARBE.moos4; c.lineWidth = FORM.strich / s; for (const r of add) { const b = box(r); c.strokeRect(b[0], -b[3], b[2] - b[0], b[3] - b[1]); } }
      if (D.in) { c.globalAlpha = D.at ? 0.4 : 0.9; c.translate(D.px, -D.py); for (const r of D.at?.turn ? this.placed(D.rows, 0, 0, true) : D.rows) this.one(c, r, S, true); if (!D.at) { c.fillStyle = al(FARBE.rot3, 0.35); for (const r of D.rows) { const b = box(r); c.fillRect(b[0], -b[3], b[2] - b[0], b[3] - b[1]); } } c.globalAlpha = 1; } }
    else if (this.hand && this.hover && !this.hover.swap) { c.globalAlpha = 0.75; for (const r of this.hover.rows.slice(-this.hover.n)) this.one(c, r, S, true); c.globalAlpha = 1; }
    else if (!this.hand && this.v?.live.length > 1) { const X = this.v.cx / CELL, Y = -this.v.cy / CELL, R = 7 / s; for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? FARBE.creme : INK; c.beginPath(); c.moveTo(X, Y); c.arc(X, Y, R, i * TAU / 4, (i + 1) * TAU / 4); c.fill(); } c.strokeStyle = INK; c.lineWidth = FORM.haar / s; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.stroke(); } c.restore();
    if (this.flash) { const q = 1 - (this.t - this.flash.t) / 0.7; if (q <= 0) this.flash = null; else { c.save(); c.translate(v.cx, v.y0); c.scale(s, s); c.strokeStyle = al(FARBE.moos4, q); c.lineWidth = FORM.strich * 2 / s; for (const r of this.rows.slice(-this.flash.n)) { const b = box(r); c.strokeRect(b[0] - 0.15, -b[3] - 0.15, b[2] - b[0] + 0.3, b[3] - b[1] + 0.3); } c.restore(); this.dirty = true; } }
    this.drawMarks(c, v); this.brackets(c, v);
  }
  // ---------- Andockpunkte ----------
  /** Knöpfe neben der Rakete anordnen, mit Abstand für Fingerkuppen. Eine Linie führt zur Stelle. */
  layout(v) {
    const M = this.hand?.marks; if (!M) return []; const half = this.v ? Math.max(-this.v.box.x0, this.v.box.x1) : 2, off = half * v.s + (this.w < 420 ? 30 : 42), top = 78, end = this.h - this.low - 16, cols = { 1: [], [-1]: [] }; let k = 0;
    for (const m of [...M].sort((a, b) => a.y - b.y)) { const side = m.kind === 'seite' || m.kind === 'oben' ? (m.x < 0 ? -1 : 1) : m.best ? 1 : k++ % 2 ? 1 : -1; cols[side].push({ m, ax: v.cx + (m.kind === 'fuge' ? side * 2 * v.s : m.x * v.s), ay: v.y0 - m.y * v.s, x: clamp(v.cx + side * off, 24, this.w - 24), side }); }
    for (const l of Object.values(cols)) { const gap = Math.min(38, (end - top) / Math.max(1, l.length)); let y = Infinity; for (const q of l) { q.y = Math.min(q.ay, y - gap, end); y = q.y; } y = -Infinity; for (const q of [...l].reverse()) { q.y = Math.max(q.y, y + gap, top); y = q.y; } }
    return [...cols[-1], ...cols[1]];
  }
  markAt(p, touch) { if (!this.hand) return null; let best = null, d = touch ? 26 : 20; for (const q of this.layout(this.view())) { const e = Math.hypot(q.x - p.x, q.y - p.y); if (e < d) { d = e; best = q.m; } } return best; }
  drawMarks(c, v) {
    const D = this.drag; if (D?.in) { // beim Ziehen genügen Leuchtstreifen an allen passenden Fugen
      for (const m of D.marks ?? []) { const x = v.cx + m.x * v.s, y = v.y0 - m.y * v.s; c.fillStyle = al(FARBE.moos4, 0.9); c.strokeStyle = al(FARBE.moos1, 0.75); c.lineWidth = FORM.strich; c.beginPath(); if (m.kind === 'fuge') c.roundRect(x - 2.4 * v.s, y - 2.5, 4.8 * v.s, 5, 2.5); else c.arc(x, y, 5.5, 0, TAU); c.fill(); c.stroke(); } return; }
    if (!this.hand) return; const beat = 0.5 + 0.5 * Math.sin(this.t * 5), L = this.layout(v);
    for (const q of L) { const col = q.m.best ? FARBE.gold4 : FARBE.moos4, hot = q.m === this.hover; c.strokeStyle = al(FARBE.kohle, 0.7); c.lineWidth = FORM.strich * 2; const line = () => { c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.ax, q.ay); if (q.m.kind === 'fuge' && !q.m.swap) c.lineTo(2 * v.cx - q.ax, q.ay); c.stroke(); }; line(); c.strokeStyle = col; c.lineWidth = hot ? FORM.strich * 2 : FORM.strich; line(); }
    for (const q of L) {
      const m = q.m, col = m.best ? FARBE.gold4 : FARBE.moos4, R = (m.best ? 17 : 14) + (m === this.hover ? 3 : 0); if (m.best) { c.fillStyle = al(FARBE.gold4, 0.15 + 0.25 * beat); c.beginPath(); c.arc(q.x, q.y, R + 5 + beat * 4, 0, TAU); c.fill(); }
      c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = FORM.strich; c.beginPath(); c.arc(q.x, q.y, R, 0, TAU); c.fill(); c.stroke(); c.lineWidth = FORM.strich; c.lineCap = 'round'; c.beginPath();
      if (m.swap) { for (const e of [-1, 1]) { c.moveTo(q.x - 6, q.y + e * 4); c.lineTo(q.x + 6, q.y + e * 4); c.moveTo(q.x + e * 6, q.y + e * 4); c.lineTo(q.x + e * 2.5, q.y + e * 4 - 3.5); } } else { c.moveTo(q.x - 6, q.y); c.lineTo(q.x + 6, q.y); c.moveTo(q.x, q.y - 6); c.lineTo(q.x, q.y + 6); } c.stroke(); c.lineCap = 'butt';
      if (m.best) { const t = m.swap ? 'Tauschen' : m.n === 2 && m.extra ? 'Neue Stufe' : 'Empfohlen'; c.font = schrift(12); c.textAlign = 'left'; const w = c.measureText(t).width; if (q.side > 0 && q.x + R + 14 + w < this.w) { c.fillStyle = al(FARBE.kohle, 0.8); c.beginPath(); c.roundRect(q.x + R + 6, q.y - 11, w + 12, 22, FORM.radius); c.fill(); c.fillStyle = col; c.fillText(t, q.x + R + 12, q.y + 4.5); } }
    }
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
    const V = this.v; if (!V || this.drag || this.hand || this.w < 300) return; const tiny = this.w < 560; const main = this.mains(); if (main.length < 2) return; c.font = schrift(12); c.textAlign = 'right';
    main.forEach((q, i) => { const y0 = Math.min(...q.parts.map((p) => p.y)), y1 = Math.max(...q.parts.map((p) => p.y + p.d.h)), x = Math.max(tiny ? 34 : 60, v.cx + V.box.x0 * v.s - (tiny ? 12 : 18)), a = v.y0 - y1 * v.s + 2, b = v.y0 - y0 * v.s - 2; c.strokeStyle = al(FARBE.creme, 0.75); c.lineWidth = FORM.strich; c.beginPath(); c.moveTo(x + 7, a); c.lineTo(x, a); c.lineTo(x, b); c.lineTo(x + 7, b); c.stroke(); c.fillStyle = CREAM; c.fillText(q.i === 0 ? (tiny ? 'K' : 'Kopf') : tiny ? String(main.length - i) : `Stufe ${main.length - i}`, x - 7, (a + b) / 2 + 4); });
  }
  /** Leiste unter der Rakete: das Teil in der Hand oder das gewählte, mit allem, was man damit tun kann. */
  showInfo() {
    const H = this.hand, i = this.sel, r = H ? null : this.rows[i], B = this.info; B.hidden = !!this.drag || !H && !r; const tool = (t, ic, fn, o = {}) => h('button.tat', { type: 'button', class: o.cls ?? '', disabled: !!o.off, onclick: () => { sfx('klick'); fn(); } }, icon(ic, 20), h('span', t));
    if (H && !B.hidden) {
      const d = PARTS[H.id], best = H.marks.find((m) => m.best); fill(B, h('header', thumb([[H.id, 0, 0, false]], 44, 44, 2), h('span', h('b', d.name), h('small', H.before ? 'Wohin damit? Tippen Sie auf einen Punkt.' : H.tip ?? 'Punkt antippen zum Anbauen')), h('button.zu', { type: 'button', 'aria-label': 'Zurücklegen', onclick: () => this.putDown() }, icon('zu', 18))), best ? h('div.griffe', btn(best.swap ? 'Tauschen' : 'An die empfohlene Stelle', () => this.putBest(best), { ic: 'haken', cls: 'haupt klein' })) : null);
    } else if (!B.hidden) {
      const d = PARTS[r[0]], e = d.eng, on = A.inStack(r), L = [['Masse', fmtMass(wetMass(d))], ['Preis', fmtMoney(d.cost)]]; if (e) L.push(['Schub (Vakuum)', fmt0(e.fv / 1e3) + ' kN'], ['Schub (Boden)', `${fmt0(e.fs / 1e3)} kN, hebt ${fmt0(e.fs / 9810)} t`], ['Sparsamkeit', `Isp ${e.iv} s, ${e.iv >= 240 ? 'sparsam' : 'durstig'}`]); if (d.fuel) L.push(['Treibstoff', fmtMass(d.fuel)]); if (d.slots) L.push(['Probenplätze', String(d.slots)]); L.push(['Hält aus', `${d.tol} m/s, ${fmt0(d.maxT)} K`]);
      const short = e ? `${fmt0(e.fv / 1e3)} kN, ${fmtMass(wetMass(d))}` : d.fuel ? `${fmtMass(d.fuel)} Treibstoff` : `${fmtMass(wetMass(d))}, ${fmtMoney(d.cost)}`;
      fill(B, h('header', h('span', h('b', d.name), h('small', short)), h('button.zu', { type: 'button', 'aria-label': 'Einzelheiten', 'aria-expanded': String(!!this.more), class: this.more ? 'an' : '', onclick: () => { this.more = !this.more; sfx('klick'); this.showInfo(); } }, icon('info', 18)), h('button.zu', { type: 'button', 'aria-label': 'Schließen', onclick: () => { this.sel = -1; this.showInfo(); this.dirty = true; } }, icon('zu', 18))),
        this.more ? h('div.rollt', h('p', d.desc), h('dl', L.map(([a, b]) => [h('dt', a), h('dd', b)]))) : null,
        h('div.griffe', on ? [tool('Hoch', 'hoch', () => this.shift(1), { off: !this.shifted(i, 1) }), tool('Runter', 'runter', () => this.shift(-1), { off: !this.shifted(i, -1) })] : null, tool('Versetzen', 'hand', () => this.lift(i)), tool('Noch eins', 'plus', () => { this.sel = -1; this.grab(d); }), on ? tool('Tauschen', 'tauschen', () => { this.cat = d.cat; this.drawPalette(); if (this.page !== 'teile') { this.setPage('teile'); this.nav.set('teile'); } toast(`Nun das neue Teil aus „${CATS.find((c) => c.id === d.cat).name}“ antippen.`, 'info'); }) : null, tool('Entfernen', 'muell', () => this.remove(i), { cls: 'raus' })));
    }
    const low = B.hidden ? 0 : B.offsetHeight + 8; if (low !== this.low) { this.low = low; this.table.style.setProperty('--frei', low + 'px'); this.dirty = true; }
  }

  // ---------- Entwürfe ----------
  library() {
    this.putDown(true); const S = this.S, card = (p, own = null) => { const miss = missingTech(S, p.rows, PARTS), cost = designCost(p.rows), dv = analyze(new Vessel(p.rows)).dv; return h('div.entwurf', { class: miss.length ? 'fehlt' : '' }, h('button', { type: 'button', onclick: () => { d.close(); this.load(p); } }, thumb(p.rows, 84, 132, 2), h('span', h('b', p.name), p.reach ? h('small', p.reach) : null, h('small.mono', `${fmtMoney(cost)}, ${fmt0(dv)} m/s`), miss.length ? h('small.rot', 'Es fehlt: ' + miss.map((t) => TECH[t].name).join(', ')) : null)), own ? h('button.weg', { type: 'button', 'aria-label': `„${p.name}“ löschen`, onclick: () => { confirmBox('Entwurf löschen?', `„${p.name}“ wird aus dem Regal genommen.`, 'Löschen', () => { own.splice(own.indexOf(p), 1); d.close(); this.library(); }); } }, icon('muell', 16)) : null); };
    const d = dialog({ title: 'Entwürfe', ic: 'laden', cls: 'breit', body: [S.designs.length ? [h('h3', 'Eigene'), h('div.regal', S.designs.map((p) => card(p, S.designs)))] : null, S.recent.length ? [h('h3', 'Zuletzt gebaut'), h('div.regal', S.recent.map((p) => card(p, S.recent)))] : null, h('h3', 'Aus dem Werk'), h('div.regal', PRESETS.map((p) => card(p)))] });
  }
  saveDesign() { if (!this.rows.length) { sfx('nein'); toast('Der Tisch ist leer, zu sichern gibt es nichts.', 'info', 'speichern'); return; } askText('Entwurf sichern', 'Name', this.name, 'Ins Regal', (n) => { const S = this.S, e = { name: n, rows: this.rows.map((r) => [...r]) }, i = S.designs.findIndex((x) => x.name === n); if (i >= 0) S.designs[i] = e; else S.designs.unshift(e); S.recent = S.recent.filter((x) => !same(x.rows, e.rows)); this.name = n; this.nameEl.value = n; this.store(); this.app.g.save(); toast(`„${n}“ steht im Regal.`, 'gut'); }); }
  key(e, down) {
    if (!down) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) this.redo(); else this.undo(); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); this.redo(); } else if ((k === 'delete' || k === 'backspace') && this.sel >= 0) this.remove(this.sel); else if (k === 'x') this.bMirror.click();
  }

  // ---------- Start ----------
  launch() {
    this.putDown(true); if (this.bad.length) { sfx('nein'); toast(this.bad[0], 'warn'); return; } this.store(); const g = this.app.g, m = Mission.launch(g, this.rows, this.name, [...this.crew], [...this.guests]); if (!m) { toast('Das Budget reicht nicht.', 'warn'); return; } this.remember({ name: this.name, rows: this.rows }); sfx('start'); this.app.go('flug', { mission: m, fresh: true });
  }
}
