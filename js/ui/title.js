// Titelbild mit Hauptmenü.
import { h, btn, confirmBox, dialog } from './dom.js';
import { TitleView } from '../render/titleview.js';
import { fmtDate, fmtMoney } from '../core/util.js';
import { importText } from '../game/state.js';
import { toast } from './dom.js';

export class Title {
  constructor(app) {
    this.app = app; const S = app.saved, old = S && (S.stats.starts || S.ut || S.tech.length || S.fp || S.draft || S.designs.length);
    this.el = h('main.raum.titel', h('div.buehne'), h('div.schrift', h('p.marke1', 'Agentur für bemannte Zuversicht'), h('h1', h('span', 'Space'), h('span', 'Tycoon')), h('p.zeile1', 'Raketen bauen, fremde Welten betreten, Steine heimbringen, Häuser hinstellen.'),
      h('div.wahl', old ? btn('Weiterspielen', () => app.play(S), { ic: 'play', cls: 'haupt gross' }) : null, btn('Neues Spiel', () => (old ? confirmBox('Neues Spiel beginnen?', `Der bisherige Stand (${fmtDate(S.ut)}, ${fmtMoney(S.money)}) wird dabei überschrieben.`, 'Neu beginnen', () => app.fresh()) : app.fresh()), { ic: 'rakete', cls: old ? 'glas gross' : 'haupt gross' }), btn('Stand einlesen', () => this.read(), { ic: 'laden', cls: 'glas' }))),
      // Kommentieren und Teilen, wenn das Spiel auf claude.ai liegt. Überall sonst bleiben die drei Felder leer.
      h('div.teilen', h('claude-people'), h('claude-comment'), h('claude-share')));
  }
  shown() { this.view = new TitleView(this.el.firstChild); }
  read() { const t = h('textarea.feld', { rows: 6, placeholder: 'Hier den gesicherten Text einfügen (beginnt mit ST1:)', 'aria-label': 'Gesicherter Spielstand' }); dialog({ title: 'Spielstand einlesen', ic: 'laden', body: t, actions: [{ t: 'Einlesen', cls: 'haupt', keep: true, fn: (d) => { const S = importText(t.value); if (!S) { toast('Das ist kein gültiger Spielstand.', 'warn'); return; } d.close(); this.app.play(S); } }, { t: 'Abbrechen', cls: 'hell' }] }); t.focus(); }
  resize() { this.view?.resize(); }
  frame(dt) { this.view?.frame(dt); }
  destroy() { this.view?.destroy(); }
}
