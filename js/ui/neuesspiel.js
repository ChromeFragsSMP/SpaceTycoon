// Neues Spiel: Schwierigkeit wählen. Ein Klick auf eine der drei Stufen beginnt.
import { h, dialog } from './dom.js';
import { GRADE } from '../data/wirtschaft.js';

/** warnung: Text, falls dabei ein Spielstand verloren geht */
export function neuesSpiel(app, warnung = null, vorher = null) {
  const d = dialog({ title: 'Neues Spiel', ic: warnung ? 'warn' : 'rakete', body: [warnung ? h('p', h('b', warnung)) : null, h('p', 'Wie knapp soll das Geld sein? In den Einstellungen lässt sich das später ändern.'),
    h('div.grade', Object.entries(GRADE).map(([id, g]) => h('button', { type: 'button', class: id === 'mittel' ? 'rat' : '', 'data-grad': id, onclick: () => { d.close(); vorher?.(); app.fresh(false, id); } }, h('b', g.name, id === 'mittel' ? h('small.marke', 'Empfohlen') : null), h('span', g.text))))], actions: [{ t: 'Abbrechen', cls: 'hell' }] });
  return d;
}
