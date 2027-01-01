// Anzeigen. Im Raum: Bildschirme als CanvasTexture, in der Mitte die Bahnkarte des Spiels mit Route, Wegpunkten und Ziel.
// Davor: Statusleiste, Zielkarte und Betriebsart als gewöhnliches DOM über dem Bild.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, al, schrift, FORM } from '../core/tokens.js';
import { CanvasTexture, Mesh, PlaneGeometry, SRGBColorSpace, LinearMipmapLinearFilter } from './vendor/three.js';
import { h, btn, icon, hold } from '../ui/dom.js';
import { sfx } from '../core/audio.js';
import { fmt0, fmtDist, fmtDur, fmtSpeed, clamp } from '../core/util.js';
import { CHART, STATUS } from './bridge.js';
import { zeichen } from '../render/zeichen.js';

const COL = { paper: P.creme, dim: P.petrol5, teal: P.petrol5, yellow: P.gold3, red: P.rot4, green: P.moos4, back: P.kohle };
const MONO = (n) => schrift(n), HEAD = (n) => schrift(n, { titel: true });
/** Bildpunkte je Zeicheneinheit: Jeder Schirm ist mindestens 1024 Punkte breit. */
const FINE = 2, WING = 4;
export const STATUS_TEXT = { [STATUS.frei]: 'Handsteuerung', [STATUS.auto]: 'KONRAD fliegt', [STATUS.dock]: 'Anflug auf die Station' }, STATUS_COL = { [STATUS.frei]: COL.dim, [STATUS.auto]: COL.green, [STATUS.dock]: COL.yellow };
export const eta = (t, ut) => (Number.isFinite(t) ? fmtDur(Math.max(0, t - ut)) : '–');

/** Drei Bildschirme, reihum aktualisiert, damit nie alle in dasselbe Bild fallen */
export class Screens {
  constructor(bin, bridge, anisotropy, mats) {
    this.bin = bin; this.mats = mats; this.bridge = bridge; this.t = 0; this.beat = 0; this.step = 0; this.p = { x: 0, y: 0, r: 0 }; this.meshes = {}; this.chart = this.make('karte', bridge.chart.cv, anisotropy);
    this.left = this.make('fahrt', this.canvas(512 * FINE, 384 * FINE), anisotropy); this.right = this.make('lage', this.canvas(512 * FINE, 384 * FINE), anisotropy); this.wing = this.make('system', this.canvas(256 * WING, 192 * WING), anisotropy); this.wave = 0; for (let i = 0; i < 4; i++) this.draw(i, 0.1);
  }
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  make(id, cv, anisotropy) { const tex = this.bin.add(new CanvasTexture(cv)); tex.colorSpace = SRGBColorSpace; tex.minFilter = LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = anisotropy; const mat = this.mats.screen(tex); return { id, cv, c: cv.getContext('2d'), tex, mat }; }
  mesh(which, w, h) { const s = this[which], m = new Mesh(this.bin.add(new PlaneGeometry(w, h)), s.mat); m.userData.screen = s.id; (this.meshes[s.id] ??= []).push(m); return m; }

  update(dt) { this.t += dt; if ((this.beat += dt) < 0.05) return; const d = this.beat; this.beat = 0; this.step = (this.step + 1) % 4; this.since = (this.since ?? 0) + d; if (this.step % 2 === 0) { this.draw(0, this.since); this.since = 0; } else this.draw(this.step === 1 ? 1 : (this.odd = !this.odd) ? 2 : 3, d); }
  /** Steht auf einem Instrument noch dasselbe, bleibt es, wie es ist: weder malen noch an die Grafikkarte schicken. */
  same(i) { const k = i === 1 ? this.keyLeft() : this.keyRight(), m = i === 1 ? this.left : this.right; if (m.key === k) return true; m.key = k; return false; }
  keyLeft() { const s = this.bridge.state; return `${fmtSpeed(s.speed)}|${fmtDist(s.alt < 2e4 ? s.agl : s.alt)}|${fmtSpeed(Math.abs(s.vv))}|${s.vv < -0.5}|${s.vv < -13 && s.agl < 900 && !s.landed}|${s.throttle}|${!!s.thrust}`; }
  keyRight() { const s = this.bridge.state, n = s.route.count ? s.route.points[0] : null; return `${s.fuel}|${s.dv === null ? '–' : fmt0(s.dv)}|${n ? n.name : '–'}|${n ? eta(n.t, s.ut) : '–'}|${s.auto.status}|${s.auto.on}|${s.auto.status === STATUS.dock && this.t % 1 < 0.35}`; }
  draw(i, dt) { if ((i === 1 || i === 2) && this.same(i)) return; const s = [this.chart, this.left, this.right, this.wing][i]; [this.drawChart, this.drawLeft, this.drawRight, this.drawWing][i].call(this, s.c, dt); s.tex.needsUpdate = true; }

  // ---------- Karte ----------
  drawChart(c, dt) {
    const b = this.bridge, s = b.state, p = this.p, w = CHART.w, H = CHART.h, k = CHART.px / CHART.w; b.plot(dt); c.setTransform(k, 0, 0, k, 0, 0); const way = s.route;
    // Route, Zeichen und Schilder zeichnet die Bahnkarte selbst. Hier kommen Nummern der Wegpunkte, Ziel und Statuszeilen dazu.
    b.shipOnChart(p); const sx = p.x, sy = p.y;
    for (let i = 0; i < way.count; i++) { const q = way.points[i]; if (q.x < -9 || q.y < -9 || q.x > w + 9 || q.y > H + 9) continue; zeichen(c, 'wegpunkt', q.x, q.y, { rolle: 'accent' }); c.fillStyle = COL.yellow; c.font = MONO(8); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), q.x, q.y + 0.5); }
    // Ziel als Fadenkreuz, außerhalb des Ausschnitts als Pfeil am Rand
    if (b.goalOnChart(p)) { const m = 18, X = clamp(p.x, m, w - m), Y = clamp(p.y, m + 14, H - m - 14), off = X !== p.x || Y !== p.y, r = Math.min(Math.max(p.r + 6, 10), 60); if (off) zeichen(c, 'pfeil', X, Y, { rolle: 'accent', turn: Math.atan2(p.y - Y, p.x - X) }); else { c.strokeStyle = COL.yellow; c.lineWidth = FORM.haar; c.beginPath(); c.arc(X, Y, r, 0, 7); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.moveTo(X + Math.cos(a) * (r - 4), Y + Math.sin(a) * (r - 4)); c.lineTo(X + Math.cos(a) * (r + 7), Y + Math.sin(a) * (r + 7)); } c.stroke(); } }
    // Eigener Ort: Welle um das Schiffszeichen
    const f = (this.t * 0.8) % 1; c.strokeStyle = al(P.gold3, 1 - f); c.lineWidth = FORM.strich; c.beginPath(); c.arc(sx, sy, 9 + f * 12, 0, 7); c.stroke();
    c.fillStyle = al(P.kohle, 0.86); c.fillRect(0, 0, w, CHART.kopf); c.fillRect(0, H - CHART.fuss, w, CHART.fuss); c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = HEAD(8.5); c.fillStyle = COL.paper; c.fillText(s.target.name ? `Kurs ${s.target.name}` : `Bei ${s.body.name}`, 8, 9); c.textAlign = 'right'; c.fillStyle = STATUS_COL[s.auto.status]; c.fillText(s.auto.status, w - 8, 9);
    c.font = schrift(9); c.fillStyle = COL.dim; c.textAlign = 'left'; const n = way.count ? way.points[0] : null; c.fillText(n ? `Nächster Punkt: ${n.name} in ${eta(n.t, s.ut)}` : s.landed ? 'Am Boden' : 'Freie Bahn', 8, H - 8.5); c.textAlign = 'right'; c.fillText(`${b.touch ? 'Tippen' : 'Klick'}: ${s.auto.on ? 'selbst fliegen' : 'Autopilot'}`, w - 8, H - 8.5);
  }

  // ---------- Instrumente ----------
  begin(c, title, w, h) { c.setTransform(FINE, 0, 0, FINE, 0, 0); c.fillStyle = COL.back; c.fillRect(0, 0, w, h); c.strokeStyle = al(P.petrol5, 0.35); c.lineWidth = FORM.strich; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = COL.dim; c.font = HEAD(20); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(title, 24, 42); }
  value(c, label, text, y, col = COL.paper, size = 46) { c.fillStyle = COL.dim; c.font = schrift(24); c.textAlign = 'left'; c.fillText(label, 24, y); c.fillStyle = col; c.font = MONO(size); c.textAlign = 'right'; c.fillText(text, 488, y + 4); }
  bar(c, y, k, col, label) { c.fillStyle = COL.dim; c.font = schrift(24); c.textAlign = 'left'; c.fillText(label, 24, y - 9); c.textAlign = 'right'; c.fillStyle = COL.paper; c.font = MONO(24); c.fillText(fmt0(k * 100) + ' %', 488, y - 9); c.fillStyle = P.petrol1; c.fillRect(24, y, 464, 24); c.fillStyle = col; c.fillRect(24, y, 464 * clamp(k, 0, 1), 24); c.fillStyle = COL.back; for (let x = 24 + 46.4; x < 480; x += 46.4) c.fillRect(x - 1, y, 2, 24); }
  drawLeft(c) { const s = this.bridge.state; this.begin(c, 'FAHRT', 512, 384); this.value(c, 'Tempo', fmtSpeed(s.speed), 112, COL.paper, 54); this.value(c, 'Höhe', fmtDist(s.alt < 2e4 ? s.agl : s.alt), 184, COL.teal); this.value(c, s.vv < -0.5 ? 'Sinkt' : 'Steigt', fmtSpeed(Math.abs(s.vv)), 248, s.vv < -13 && s.agl < 900 && !s.landed ? COL.red : COL.paper, 38); this.bar(c, 318, s.throttle, s.thrust ? COL.yellow : COL.teal, 'Schub'); }
  drawRight(c) {
    const s = this.bridge.state, n = s.route.count ? s.route.points[0] : null, blink = s.auto.status === STATUS.dock && this.t % 1 < 0.35; this.begin(c, 'LAGE', 512, 384); this.bar(c, 86, s.fuel, s.fuel < 0.15 ? COL.red : COL.green, 'Treibstoff'); this.value(c, 'Reserve Δv', s.dv === null ? '–' : fmt0(s.dv) + ' m/s', 162, COL.paper, 34);
    c.fillStyle = COL.dim; c.font = schrift(24); c.textAlign = 'left'; c.fillText('Nächster Punkt', 24, 208); c.fillStyle = COL.yellow; c.font = schrift(26); c.fillText(n ? n.name : '–', 24, 240, 250); c.textAlign = 'right'; c.font = MONO(28); c.fillText(n ? eta(n.t, s.ut) : '–', 488, 240, 210);
    c.fillStyle = blink ? COL.back : STATUS_COL[s.auto.status]; c.globalAlpha = s.auto.on ? 1 : 0.28; c.beginPath(); c.roundRect(24, 268, 464, 88, FORM.radius * 2); c.fill(); c.globalAlpha = 1; c.textAlign = 'center'; c.fillStyle = s.auto.on ? (blink ? COL.yellow : P.kohle) : COL.paper; c.font = HEAD(34); c.fillText(s.auto.status, 256, 313); c.font = schrift(24); c.fillText(STATUS_TEXT[s.auto.status], 256, 342);
  }
  /** Kleiner Systemmonitor an den Plätzen der Besatzung */
  drawWing(c, dt) { const s = this.bridge.state; this.wave += dt * 6; c.setTransform(WING, 0, 0, WING, 0, 0); c.fillStyle = COL.back; c.fillRect(0, 0, 256, 192); c.lineWidth = FORM.strich; for (const [y, col, a, f] of [[52, COL.green, 14, 0.09], [104, COL.teal, 8 + s.thrust * 14, 0.17], [152, COL.yellow, 5 + s.hot * 18, 0.05]]) { c.strokeStyle = al(P.petrol5, 0.25); c.beginPath(); c.moveTo(10, y); c.lineTo(246, y); c.stroke(); c.strokeStyle = col; c.beginPath(); for (let x = 10; x <= 246; x += 4) { const v = Math.sin(x * f + this.wave) * Math.sin(x * f * 0.37 + this.wave * 0.4) * a; if (x === 10) c.moveTo(x, y + v); else c.lineTo(x, y + v); } c.stroke(); } c.fillStyle = COL.dim; c.font = HEAD(13); c.textAlign = 'left'; c.fillText('SYSTEME', 10, 20); c.fillStyle = COL.green; c.fillText('NORMAL', 176, 20); }
}

// ---------- DOM-HUD ----------
export class Hud {
  constructor(layer, bridge, leave, debug) {
    this.b = bridge; this.t = 1; this.last = {}; this.frames = 0; this.span = 0; const cell = (id, label) => { const v = h('b', '–'); this[id] = v; return h('span', h('small', label), v); };
    this.mode = h('b', ''); this.modeSub = h('small', ''); this.dot = h('i'); this.auto = btn('Autopilot', () => bridge.toggleAutopilot(), { ic: 'karte', cls: 'klein', key: 'A', tip: 'KONRAD übernimmt oder gibt das Steuer zurück. Im Cockpit liegt das auf A, gedreht wird hier mit den Pfeilen.' }); this.step = btn('Zünden', () => bridge.stage(), { ic: 'flamme', cls: 'klein gefahr', key: 'Leertaste', tip: 'Nächster Schritt der Rakete' }); this.stepText = this.step.querySelector('span') ?? this.step;
    this.goal = h('b', ''); this.goalSub = h('small', ''); this.line = h('p.egofunk', ''); this.meter = h('div.egomesser', { hidden: !debug }); this.tip = h('div.egotipp', { hidden: true }); this.cross = h('div.egokreuz', { hidden: true });
    this.el = h('div.egohud', h('div.egomodus', this.dot, h('div', this.mode, this.modeSub)), h('div.egoziel', icon('ziel', 18), h('div', this.goalSub, this.goal)), this.line, h('div.egoleiste', { role: 'status' }, cell('vSpeed', 'Tempo'), cell('vAlt', 'Höhe'), cell('vThr', 'Schub'), cell('vFuel', 'Treibstoff'), cell('vNext', 'Nächster Punkt'), h('div.egotasten', this.auto, this.step)), this.help = h('p.egohilfe', 'Maus: umsehen, Rad: heranholen, Doppelklick: Maus einfangen. Pfeile: drehen und Schub. A schaltet hier den Autopiloten.'), this.tip, this.cross, this.meter); layer.append(this.el); this.layer = layer; this.fade();
    this.watch = new ResizeObserver(() => { const n = this.line.offsetHeight; layer.parentElement?.style.setProperty('--funk', (n ? n + 8 : 0) + 'px'); }); this.watch.observe(this.line); // Warnlampen rücken unter KONRADs Zeile
  }
  fade() { clearTimeout(this.fading); this.help.classList.remove('weg'); this.fading = setTimeout(() => this.help.classList.add('weg'), 9000); }
  /** Ab der ersten Berührung liegen Griffe unter den Daumen: links Drehen und Fluglage, rechts der Schub. */
  finger() {
    if (this.b.touch) return; const b = this.b; b.touch = true; this.layer.parentElement?.classList.add('ego-finger'); this.help.textContent = 'Wischen: umsehen, zwei Finger: heranholen, Doppeltipp: Blick nach vorn.'; this.fade();
    const turn = (ic, text, v) => hold(h('button.dreh', { type: 'button', 'aria-label': text }, icon(ic, 26)), () => b.turn(v), () => b.turn(0)), mode = (id, ic, text) => h('button.lage', { type: 'button', 'aria-label': text, data: { sas: id }, onclick: () => { sfx('tipp'); b.sas(id); } }, icon(ic, 20));
    this.modes = [mode('pro', 'hoch', 'In Flugrichtung'), mode('halten', 'schloss', 'Lage halten'), mode('retro', 'runter', 'Gegen die Flugrichtung'), mode('oben', 'hoehe', 'Senkrecht nach oben')];
    this.gripText = h('b', '0'); const lever = this.lever = h('div.hebel', { role: 'slider', tabindex: '0', 'aria-label': 'Schub', 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('i'), h('span.griff', this.gripText)); let pull = false; const set = (e) => { const r = lever.getBoundingClientRect(); b.thrust(clamp(1 - (e.clientY - r.top - 18) / (r.height - 36), 0, 1)); };
    lever.addEventListener('pointerdown', (e) => { e.preventDefault(); try { lever.setPointerCapture(e.pointerId); } catch { /* egal */ } pull = true; set(e); }); lever.addEventListener('pointermove', (e) => { if (pull) set(e); }); for (const t of ['pointerup', 'pointercancel']) lever.addEventListener(t, () => { pull = false; });
    this.el.append(h('div.egogriffe.steuer', { role: 'group', 'aria-label': 'Steuerung' }, this.modes, turn('links', 'Nach links drehen', -1), turn('rechts', 'Nach rechts drehen', 1)), h('div.egogriffe.schub', h('small', 'Schub'), lever)); this.grips();
  }
  grips() { if (!this.lever) return; const s = this.b.state, t = Math.round(s.throttle * 100); if (t !== this.last.grip) { this.last.grip = t; this.gripText.textContent = t; this.lever.style.setProperty('--k', t / 100); this.lever.setAttribute('aria-valuenow', t); } if (s.sas !== this.last.sas) { this.last.sas = s.sas; for (const m of this.modes) m.classList.toggle('an', m.dataset.sas === s.sas); } }
  toggleMeter() { this.meter.hidden = !this.meter.hidden; }
  set(e, text) { if (this.last[e] !== text) { this.last[e] = text; this[e].textContent = text; } }
  hint(text, x, y) { this.tip.hidden = !text; if (text) { if (this.tip.textContent !== text) this.tip.textContent = text; this.tip.style.transform = `translate(${Math.round(x + 16)}px,${Math.round(y + 14)}px)`; } }
  /** Bilder zählen jedes Mal und nach echter Uhr, denn dt ist im Spiel begrenzt. Texte nur sechsmal je Sekunde anfassen. */
  update(dt, info) {
    this.grips();
    const now = performance.now(); this.frames++; this.span += (now - (this.prev ?? now)) / 1000; this.prev = now; if ((this.t += dt) < 0.16) return; this.t = 0; const s = this.b.state; this.set('mode', s.auto.status); this.set('modeSub', STATUS_TEXT[s.auto.status]); if (this.last.st !== s.auto.status) { this.last.st = s.auto.status; this.dot.style.background = STATUS_COL[s.auto.status]; this.auto.classList.toggle('an', s.auto.on); }
    this.set('vSpeed', fmtSpeed(s.speed)); this.set('vAlt', fmtDist(s.alt < 2e4 ? s.agl : s.alt)); this.set('vThr', fmt0(s.throttle * 100) + ' %'); this.set('vFuel', fmt0(s.fuel * 100) + ' %'); const n = s.route.count ? s.route.points[0] : null; this.set('vNext', n ? `${n.name}, ${eta(n.t, s.ut)}` : '–');
    this.set('goalSub', s.target.body ? (Number.isFinite(s.target.eta) ? `Ankunft in ${eta(s.target.eta, s.ut)}` : `Entfernung ${fmtDist(s.target.dist)}`) : 'Kein Reiseziel'); this.set('goal', s.target.name || s.body.name); this.set('line', s.note); this.set('stepText', s.next); this.step.classList.toggle('gefahr', s.next !== 'Fertig'); this.step.classList.toggle('leer', s.next === 'Fertig');
    if (!this.meter.hidden && this.span > 0.45) { this.meter.textContent = `${fmt0(this.frames / this.span)} Bilder/s, ${fmt0(info.calls)} Aufrufe, ${fmt0(info.tris / 1000)} Tsd. Dreiecke, Stufe ${info.tier}`; } if (this.span > 0.5) { this.frames = 0; this.span = 0; }
  }
  destroy() { clearTimeout(this.fading); this.watch.disconnect(); if (this.b.touch) this.b.turn(0); this.el.remove(); }
}
