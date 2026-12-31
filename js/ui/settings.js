// Einstellungen, Spielstand als Text zum Mitnehmen, Tastenhilfe.
import { GRADE, setzeGrad } from '../data/wirtschaft.js';
import { neuesSpiel } from './neuesspiel.js';
import { h, icon, btn, dialog, toast, tabs, fill } from './dom.js';
import { exportText, importText, save, storable, newState } from '../game/state.js';
import { setVolume, sfx } from '../core/audio.js';
import { fmt0 } from '../core/util.js';
import { tuning } from '../render/film.js';

const KEYS = [
  ['Im Flug', [['A D', 'Rakete drehen'], ['W S', 'Schub mehr oder weniger'], ['E Q', 'Schub voll oder aus'], ['Leertaste', 'zünden, trennen, Schirm'], ['1 2', 'Nase in Flugrichtung, Gegenrichtung'], ['3 4', 'Lage halten, senkrecht'], ['M', 'Karte'], [', .', 'Zeit langsamer, schneller'], ['T', 'Messen'], ['L P', 'Landebeine, Fallschirm'], ['F', 'Aussteigen'], ['K', 'KONRAD ein- und ausklappen']]],
  ['Im Cockpit', [['Tab', 'hinein und hinaus'], ['A', 'Autopilot, statt zu drehen'], ['Pfeile', 'drehen und Schub'], ['Leertaste', 'zünden, trennen, Schirm'], ['Maus', 'umsehen, Rad holt heran'], ['Doppelklick', 'Maus einfangen'], ['F2', 'Bildrate anzeigen']]],
  ['Zu Fuß', [['A D', 'laufen'], ['Leertaste', 'springen, gehalten: Düsen'], ['E', 'aufheben'], ['F', 'einsteigen'], ['G', 'Flagge hissen'], ['R', 'Rover auf- und absteigen'], ['B', 'Proben ins Schiff bringen']]],
  ['Montagehalle', [['Strg Z', 'rückgängig'], ['Strg Y', 'wiederholen'], ['Entf', 'Teil entfernen'], ['X', 'Spiegeln an und aus']]],
];

/** Wörterbuch für alle, die nicht im Kontrollzentrum aufgewachsen sind */
const WORDS = [
  ['Δv', 'Sprich „Delta v“. Um so viele m/s kann die Rakete mit ihrem Treibstoff insgesamt schneller oder langsamer werden. Je mehr, desto weiter kommt sie.'],
  ['FP', 'Forschungspunkte. Es gibt sie für Messungen, Proben und Etappen, ausgegeben werden sie im Labor.'],
  ['Umlaufbahn', 'Wer schnell genug zur Seite fliegt, fällt ständig an der Erde vorbei. Oben bleibt man dann ohne Treibstoff.'],
  ['Scheitel, Tiefpunkt', 'Höchster und niedrigster Punkt der Bahn. Steht beim Tiefpunkt „im Boden“, fallen wir irgendwann wieder herunter.'],
  ['Schub 1,7×', 'So viel stärker als das Gewicht zieht das Triebwerk. Unter 1 hebt die Rakete nicht ab.'],
  ['kN', 'Kilonewton, die Kraft eines Triebwerks. Zehn davon heben auf der Erde rund eine Tonne.'],
  ['Isp', 'Wie sparsam ein Triebwerk ist. Je höher, desto weiter kommt man mit derselben Tankfüllung. Zum Abheben zählt die Kraft, danach die Sparsamkeit.'],
  ['Stufe', 'Teil der Rakete mit eigenem Tank und Triebwerk. Ist sie leer, wird sie abgeworfen.'],
  ['Startfenster', 'Der Tag, an dem Erde und Ziel günstig zueinander stehen. KONRAD sucht ihn heraus.'],
  ['Schirm halb offen', 'Bei hohem Tempo öffnet er erst einen Spalt, damit er nicht reißt. Weiter unten geht er ganz auf.'],
  ['Grün, Gelb, Rot', 'In der Liste der Reiseziele: Grün reicht hin und zurück, Gelb nur hin, Rot nicht einmal das. Bei Schiffen, die am Ziel bleiben, genügt für Grün der Hinweg.'],
];
/** Die Zeichen neben und in dem runden Instrument */
const SIGNS = [['hoch', 'Nase in Flugrichtung'], ['runter', 'Nase gegen die Flugrichtung, zum Bremsen'], ['schloss', 'Lage halten'], ['hoehe', 'Nase senkrecht nach oben']];
const DIAL = [['Goldener Pfeil', 'Dorthin zeigt die Nase.'], ['Grüner Kreis', 'Dorthin fliegen wir.'], ['Grün mit Kreuz', 'Genau entgegengesetzt. Nase dorthin, und das Triebwerk bremst.'], ['Blaues Kreuz', 'Dorthin gehört die Nase für das geplante Manöver.'], ['Helles Dreieck', 'Dorthin dreht sich die Rakete gerade.']];

const worte = () => h('div.spalte', h('dl.begriffe', WORDS.map(([t, d]) => h('div', h('dt', t), h('dd', d)))), h('h3', 'Zeichen im Flug'), h('ul.zeichen', SIGNS.map(([ic, t]) => h('li', icon(ic, 18), h('span', t)))), h('h3', 'Zeichen im runden Instrument'), h('dl.begriffe', DIAL.map(([t, d]) => h('div', h('dt', t), h('dd', d)))));
/** Das Wörterbuch für sich, erreichbar aus Montagehalle und Flug */
export const begriffe = () => dialog({ title: 'Begriffe', ic: 'info', cls: 'einstellungen', body: worte(), actions: [{ t: 'Verstanden', cls: 'haupt' }] });

export function settings(app) {
  const S = app.g?.S ?? app.saved, set = S?.set ?? newState().set, keep = () => { if (app.g) app.g.save(); else if (S) save(S); };
  const slide = (k, label) => { const out = h('b', fmt0(set[k] * 100)), i = h('input.schieber', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': label, oninput: () => { set[k] = i.value / 100; out.textContent = i.value; i.style.setProperty('--k', i.value + '%'); setVolume(set); }, onchange: () => { sfx('klick'); keep(); } }); i.value = Math.round(set[k] * 100); i.style.setProperty('--k', i.value + '%'); return h('label.einstellung', h('span', label), i, out); };
  const flip = (k, label, note) => { const b = h('button.schalter', { type: 'button', role: 'switch', 'aria-checked': String(!!set[k]), 'aria-label': label, onclick: () => { set[k] = !set[k]; b.setAttribute('aria-checked', String(set[k])); setVolume(set); sfx('klick'); keep(); } }, h('i')); return h('label.einstellung.breit', h('span', label, h('small', note)), b); };
  const pickOne = (k, label, list) => { const row = h('div.wahlreihe'), draw = () => fill(row, list.map(([v, t]) => h('button', { type: 'button', class: set[k] === v ? 'an' : '', 'aria-pressed': String(set[k] === v), onclick: () => { set[k] = v; tuning.cap = 3; sfx('tipp'); keep(); draw(); toast(app.name === 'flug' ? 'Gilt ab dem nächsten Flug.' : 'Gilt ab dem nächsten Raum.'); } }, t))); draw(); return h('div.einstellung', h('span', label), row); };

  const schwer = () => { const row = h('div.wahlreihe'), text = h('p.matt.gradtext'), draw = () => { fill(row, Object.entries(GRADE).map(([id, g]) => h('button', { type: 'button', class: S.grad === id ? 'an' : '', 'aria-pressed': String(S.grad === id), onclick: () => { if (S.grad === id) return; setzeGrad(S, id); sfx('tipp'); keep(); app.g?.emit('angebote'); draw(); toast(`„${g.name}“ gilt ab sofort. Angenommene Aufträge behalten ihren Preis.`); } }, g.name))); text.textContent = GRADE[S.grad].text + (S.grad === 'schwer' ? ' Das Startgeld zählt nur beim Neubeginn.' : ''); }; draw(); return [h('div.einstellung', h('span', 'Schwierigkeit'), row), text]; };
  const game = () => h('div.spalte', slide('ton', 'Geräusche'), slide('musik', 'Musik'), flip('stueck', 'Musikstück „Interstellar“', 'Aus: ruhige Klänge, die der Browser erzeugt'), pickOne('grafik', 'Grafik', [['hoch', 'schön'], ['mittel', 'mittel'], ['niedrig', 'sparsam']]), S && !S.sandbox ? schwer() : null, flip('hilfe', 'Hinweise von KONRAD', 'Erklärt Neues beim ersten Mal'), flip('ruhig', 'Ruhige Kamera', 'Kein Wackeln beim Start'),
    app.g ? [h('hr'), h('div.zeile', btn('Zum Titelbild', () => { d.close(); app.leave(); }, { ic: 'zurueck', cls: 'klein hell' }), h('span.matt', app.g.live ? 'Der Flug wartet so lange.' : 'Der Spielstand wird gesichert.'))] : null);
  const stand = () => {
    if (!S) return h('div.spalte', app.konto.zeile(), h('p', 'Es gibt noch keinen Spielstand.'));
    const out = h('textarea.feld', { rows: 4, readOnly: true, 'aria-label': 'Gesicherter Spielstand', onclick: (e) => e.target.select() }), inp = h('textarea.feld', { rows: 3, placeholder: 'Gesicherten Text hier einfügen (beginnt mit ST1:)', 'aria-label': 'Spielstand einlesen' }); if (app.g) app.g.save(); out.value = exportText(S);
    const copy = async () => { try { await navigator.clipboard.writeText(out.value); toast('Spielstand kopiert.', 'gut'); } catch { out.focus(); out.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* dann eben von Hand */ } toast(ok ? 'Spielstand kopiert.' : 'Bitte den markierten Text von Hand kopieren.', ok ? 'gut' : 'info'); } };
    const read = () => { let N = null; try { N = importText(inp.value.trim()); } catch { /* unten gemeldet */ } if (!N) { sfx('nein'); toast('Damit kann ich leider nichts anfangen. Der Text ist unvollständig.', 'warn'); return; } d.close(); app.play(N); toast('Spielstand eingelesen.', 'gut'); };
    return h('div.spalte', app.konto.zeile(), h('p', storable() ? 'Der Spielstand liegt in diesem Browser. Als Text lässt er sich sichern oder auf ein anderes Gerät mitnehmen.' : 'Dieser Browser merkt sich nichts. Nur der folgende Text bewahrt den Spielstand auf, bis er hier wieder eingelesen wird.'), out, h('div.zeile', btn('Kopieren', copy, { ic: 'kopie', cls: 'klein haupt' })), inp, h('div.zeile', btn('Einlesen', read, { ic: 'laden', cls: 'klein' })), h('hr'),
      h('div.zeile', btn('Neu beginnen', () => (!S.sandbox ? neuesSpiel(app, 'Geld, Forschung, Basen und Sammlung dieses Spielstands gehen verloren. Der Text oben wäre die Versicherung dagegen.', () => d.close()) : dialog({ title: 'Alles auf Anfang?', ic: 'warn', body: h('p', 'Geld, Forschung, Basen und Sammlung dieses Spielstands gehen verloren. Der Text oben wäre die Versicherung dagegen.'), actions: [{ t: 'Neu beginnen', cls: 'gefahr', fn: () => { d.close(); app.fresh(); } }, { t: 'Doch nicht', cls: 'hell' }] })), { ic: 'muell', cls: 'klein hell' })));
  };
  const keys = () => h('div.tasten', KEYS.map(([t, l]) => h('section', h('h3', t), h('dl', l.map(([k, d]) => [h('dt', k.split(' ').map((x) => h('kbd', x))), h('dd', d)])))));
  const words = worte;
  const about = () => h('div.spalte', h('p', 'Space Tycoon rechnet mit echten Bahngesetzen in einem Sonnensystem, das auf ein Zwanzigstel verkleinert ist. Reisen dauern dadurch Tage statt Monate, das Prinzip bleibt.'), h('p', 'Personen, Firmen und Orte der Kundschaft sind erfunden. Himmelskörper, Landschaften und Gesteine haben Vorbilder in der Wirklichkeit.'), h('p.matt', 'Schriften: Michroma und B612, beide unter der SIL Open Font License. Musik: „Interstellar“ von QuentinGaming. Bilder, Symbole und Geräusche entstehen im Browser.'));
  const body = h('div.seiten'), show = (id) => fill(body, { spiel: game, stand, tasten: keys, worte: words, ueber: about }[id]());
  const d = dialog({ title: 'Einstellungen', ic: 'regler', cls: 'einstellungen', body: [tabs([['spiel', 'Spiel', 'regler'], ['stand', 'Spielstand', 'speichern'], ['tasten', 'Tasten', 'hand'], ['worte', 'Begriffe', 'info'], ['ueber', 'Über', 'rakete']], 'spiel', show, 'hellreiter'), body] }); show('spiel'); return d;
}
