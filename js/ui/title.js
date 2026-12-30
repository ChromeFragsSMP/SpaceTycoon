// Titelbild mit Hauptmenü.
import { h, btn, confirmBox, dialog } from './dom.js';
import { TitleView } from '../render/titleview.js';
import { fmtDate, fmtMoney } from '../core/util.js';
import { importText, load } from '../game/state.js';
import { achievements } from '../data/story.js';
import { toast } from './dom.js';

export class Title {
  constructor(app) {
    this.app = app; const S = app.saved, old = S && (S.stats.starts || S.ut || S.tech.length || S.fp || S.draft || S.designs.length);
    this.el = h('main.raum.titel', h('div.buehne'), h('div.schrift', h('p.marke1', 'Agentur für bemannte Zuversicht'), h('h1', h('span', 'Space'), h('span', 'Tycoon')), h('p.zeile1', 'Raketen bauen, fremde Welten betreten, Steine heimbringen, Häuser hinstellen.'),
      h('div.wahl', old ? btn('Weiterspielen', (e, b) => this.resume(b), { ic: 'play', cls: 'haupt gross' }) : null, btn('Neues Spiel', () => (old ? confirmBox('Neues Spiel beginnen?', `Der bisherige Stand (${fmtDate(S.ut)}, ${fmtMoney(S.money)}) wird dabei überschrieben.`, 'Neu beginnen', () => app.fresh(false)) : app.fresh(false)), { ic: 'rakete', cls: old ? 'glas gross' : 'haupt gross' }), btn('Sandbox', () => this.sandbox(), { ic: 'orden', cls: 'glas gross', tip: 'Alles erforscht, unendlich Geld. Es zählen nur die Erfolge.' }), btn('Stand einlesen', () => this.read(), { ic: 'laden', cls: 'glas' }), app.konto.knopf('glas'))),
      // Kommentieren und Teilen, wenn das Spiel auf claude.ai liegt. Überall sonst bleiben die drei Felder leer.
      h('div.teilen', h('claude-people'), h('claude-comment'), h('claude-share')));
  }
  shown() { this.view = new TitleView(this.el.firstChild, this.app.saved?.set?.grafik); }
  /** Läuft noch ein Abgleich mit dem Konto, wird er kurz abgewartet, damit der neueste Stand weitergeht. */
  async resume(b) { b.classList.add('aus'); await this.app.konto.warte(); if (this.app.room !== this) return; const S = this.app.saved; if (S) this.app.play(S); else b.classList.remove('aus'); }
  /** Die Sandbox hat einen eigenen Spielstand, das normale Spiel bleibt unberührt. */
  sandbox() {
    const S = load(true), a = S && achievements(S), text = 'Alles ist erforscht, das Geld geht nie aus. Es zählen nur die Erfolge. Ihr normales Spiel bleibt davon unberührt.';
    dialog({ title: 'Sandbox', ic: 'orden', body: [h('p', text), S ? h('p', h('b', `Gespeichert: ${fmtDate(S.ut)}, ${a.done} von ${a.total} Erfolgen`)) : null], actions: S ? [{ t: 'Weiterspielen', ic: 'play', cls: 'haupt', fn: async () => { await this.app.konto.warte(); if (this.app.name === 'titel') this.app.play(load(true) ?? S); } }, { t: 'Neu beginnen', cls: 'hell', fn: () => confirmBox('Sandbox neu beginnen?', `Die ${a.done} Erfolge dieser Sandbox gehen verloren.`, 'Neu beginnen', () => this.app.fresh(true)) }] : [{ t: 'Sandbox starten', ic: 'rakete', cls: 'haupt', fn: () => this.app.fresh(true) }, { t: 'Abbrechen', cls: 'hell' }] });
  }
  read() { const t = h('textarea.feld', { rows: 6, placeholder: 'Hier den gesicherten Text einfügen (beginnt mit ST1:)', 'aria-label': 'Gesicherter Spielstand' }); dialog({ title: 'Spielstand einlesen', ic: 'laden', body: t, actions: [{ t: 'Einlesen', cls: 'haupt', keep: true, fn: (d) => { const S = importText(t.value); if (!S) { toast('Das ist kein gültiger Spielstand.', 'warn'); return; } d.close(); this.app.play(S); } }, { t: 'Abbrechen', cls: 'hell' }] }); t.focus(); }
  resize() { this.view?.resize(); }
  frame(dt) { this.view?.frame(dt); }
  destroy() { this.view?.destroy(); }
}
