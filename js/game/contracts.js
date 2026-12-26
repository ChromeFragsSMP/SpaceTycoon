// Aufträge: Angebote würfeln, Fortschritt prüfen. Die großen Etappen stehen in data/story.js.
import { BODIES } from '../data/bodies.js';
import { CLIENTS } from '../data/people.js';
import { SAMPLES } from '../data/samples.js';
import { DAY, pick, fmt0 } from '../core/util.js';

const MASK = ['mond', 'mars', 'merkur', 'titan', 'jupiter', 'saturn', 'uranus', 'neptun', 'pluto'];
export const am = (id) => (id === 'erde' ? 'über der Erde' : id === 'venus' ? 'an der Venus' : MASK.includes(id) ? `am ${BODIES[id].name}` : `bei ${BODIES[id].name}`);
export const Der = (id) => (['erde', 'venus'].includes(id) ? `Die ${BODIES[id].name}` : MASK.includes(id) ? `Der ${BODIES[id].name}` : BODIES[id].name);
export const zum = (id) => (['erde', 'venus'].includes(id) ? `zur ${BODIES[id].name}` : MASK.includes(id) ? `zum ${BODIES[id].name}` : `zu ${BODIES[id].name}`);
export const des = (id) => (['erde', 'venus'].includes(id) ? `der ${BODIES[id].name}` : id === 'mond' ? 'des Mondes' : MASK.includes(id) ? `des ${BODIES[id].name}` : `von ${BODIES[id].name}`);
export const auf = (id) => (id === 'venus' ? 'auf der Venus' : id === 'erde' ? 'auf der Erde' : MASK.includes(id) ? `auf dem ${BODIES[id].name}` : `auf ${BODIES[id].name}`);
export const um = (id) => (['erde', 'venus'].includes(id) ? `um die ${BODIES[id].name}` : MASK.includes(id) ? `um den ${BODIES[id].name}` : `um ${BODIES[id].name}`);
export const von = (id) => (id === 'venus' ? 'von der Venus' : id === 'erde' ? 'von der Erde' : MASK.includes(id) ? `vom ${BODIES[id].name}` : `von ${BODIES[id].name}`);

/** Himmelskörper, die für Kundschaft schon in Frage kommen: alles Besuchte und der nächste Schritt. */
function reach(S) {
  const l = ['erde'];
  if (S.done.orbit) l.push('mond');
  if (S.done.mond) l.push('mars');
  if (S.done.mars) l.push('merkur', 'ceres', 'phobos', 'deimos');
  if (S.tech.includes('nuklear')) l.push('europa', 'ganymed', 'kallisto', 'io');
  if (S.done.jupiter) l.push('titan', 'enceladus', 'miranda');
  return [...new Set([...l, ...Object.keys(S.visited)])].filter((id) => BODIES[id]?.landable);
}
const DIST = { erde: 1, mond: 2.4, mars: 6.5, venus: 8, merkur: 9, ceres: 8.5, phobos: 7, deimos: 7, io: 15, europa: 14, ganymed: 14, kallisto: 13, titan: 18, enceladus: 20, miranda: 27, triton: 34, pluto: 40 };
export const distOf = (id) => DIST[id] ?? 12;
const deadline = (S, id) => S.ut + DAY * (60 + 45 * distOf(id) ** 1.45);

const KINDS = {
  hoehe(S) {
    if (S.done.orbit) return null;
    const km = pick([15, 22, 28, 50, 80]), n = pick(CLIENTS.hoehe);
    return { icon: 'hoehe', client: n, title: `Auf ${km} km Höhe`, text: `Bringen Sie eine Besatzung auf mindestens ${km} km und zurück.`, goal: { alt: km * 1e3 }, eur: 2.5 + km * 0.05, fp: 2 };
  },
  tempo(S) {
    if (S.done.orbit) return null;
    const v = pick([600, 800, 1000]);
    return { icon: 'tempo', client: pick(CLIENTS.hoehe), title: `${fmt0(v)} m/s, bitte`, text: `Erreichen Sie eine Geschwindigkeit von ${fmt0(v)} m/s.`, goal: { speed: v }, eur: 2 + v / 320, fp: 2 };
  },
  sat(S) {
    if (!S.tech.includes('sonden')) return null;
    const b = pick(reach(S).filter((x) => x !== 'venus')), k = distOf(b);
    return { icon: 'satellit', client: pick(CLIENTS.sat), title: `Satellit ${um(b)}`, text: `Setzen Sie einen Satelliten in einer Umlaufbahn ${um(b)} aus.`, body: b, goal: { sat: b }, eur: 6 + k * 5, fp: Math.round(2 + k * 1.6) };
  },
  probe(S) {
    const l = reach(S).filter((x) => x !== 'erde'); if (!l.length) return null;
    const b = pick(l), n = pick([2, 3, 4, 5]), k = distOf(b);
    return { icon: 'stein', client: pick(CLIENTS.probe), title: `${n} Proben ${von(b)}`, text: `Bringen Sie ${n} Gesteinsproben ${von(b)} zur Erde. Welche genau, ist egal, Hauptsache echt.`, body: b, goal: { samples: b, n }, have: 0, eur: 7 + n * 1.6 + k * 5.5, fp: Math.round(3 + k * 2) };
  },
  gast(S) {
    if (!S.done.space) return null;
    const l = [['weltraum', 'erde', 1, 'einmal in den Weltraum'], ...(S.done.orbit ? [['orbit', 'erde', 1.6, 'in eine Umlaufbahn um die Erde']] : []), ...(S.done.mond ? [['orbit', 'mond', 3.6, 'in eine Umlaufbahn um den Mond'], ['landung', 'mond', 5, 'auf den Mond']] : []), ...(S.done.mars ? [['landung', 'mars', 15, 'auf den Mars']] : [])];
    const [how, b, k, to] = pick(l), n = S.tech.includes('mehrsitzer') || S.tech.includes('landetechnik') ? pick([1, 1, 2]) : 1;
    return { icon: 'koffer', client: pick(CLIENTS.gast), title: `${n === 1 ? 'Ein Gast' : 'Zwei Gäste'} ${to}`, text: `Fliegen Sie ${n === 1 ? 'einen Gast' : 'zwei Gäste'} ${to} und heil wieder nach Hause. ${n === 1 ? 'Der Gast belegt' : 'Die Gäste belegen'} Sitzplätze in der Kapsel.`, body: b, goal: { guest: how, body: b, n }, eur: (5 + k * 6) * (n === 1 ? 1 : 1.7), fp: 1 };
  },
  messung(S) {
    const l = reach(S), b = pick(l), k = distOf(b);
    const ins = pick(['thermo', ...(S.tech.includes('messtechnik') ? ['kamera', 'spektro'] : [])]), where = pick(['boden', 'nah', ...(BODIES[b].atmo ? ['luft'] : [])]);
    if (b === 'erde' && where === 'boden') return null;
    const wn = { boden: `auf der Oberfläche ${des(b)}`, nah: `im niedrigen Orbit ${um(b)}`, luft: `in der Atmosphäre ${des(b)}` }[where], nn = { thermo: 'das Thermometer', kamera: 'die Kamera', spektro: 'das Spektrometer' }[ins];
    return { icon: 'thermo', client: pick(CLIENTS.messung), title: `Messung ${am(b)}`, text: `Benutzen Sie ${nn} ${wn}.`, body: b, goal: { sci: ins, body: b, where }, eur: 1 + k * (where === 'boden' ? 5.2 : 3), fp: Math.round(2 + k * 1.2) };
  },
  flagge(S) {
    const l = reach(S).filter((x) => x !== 'erde' && S.done.mond); if (!l.length) return null;
    const b = pick(l), k = distOf(b), c = pick(CLIENTS.flagge);
    return { icon: 'flagge', client: c, title: `Werbeflagge ${auf(b)}`, text: `Hissen Sie ${auf(b)} die Flagge des Auftraggebers und machen Sie ein ernstes Gesicht.`, body: b, goal: { flag: b }, eur: 6 + k * 5.5, fp: 2 };
  },
  fracht(S) {
    if (!S.bases.length || !S.tech.includes('basisbau')) return null;
    const b = pick(S.bases), k = distOf(b.body);
    return { icon: 'kiste', client: pick(CLIENTS.fracht), title: `Lieferung für ${b.name}`, text: `Entladen Sie an der Basis „${b.name}“ ein Frachtmodul.`, body: b.body, goal: { cargo: b.id }, eur: 8 + k * 6, fp: Math.round(2 + k) };
  },
};

export function rollOffers(S, n = 4, keep = []) {
  const out = [...keep], seen = new Set([...S.contracts, ...keep].map((c) => c.title));
  const kinds = Object.keys(KINDS);
  for (let i = 0; i < 60 && out.length < n; i++) {
    const kind = pick(kinds), c = KINDS[kind](S);
    if (!c || seen.has(c.title) || out.filter((o) => o.kind === kind).length > 1) continue;
    seen.add(c.title);
    out.push({ id: 'c' + S.seq++, kind, ...c, eur: Math.round(c.eur * (0.9 + Math.random() * 0.25) * 10) / 10, due: deadline(S, c.body ?? 'erde') });
  }
  S.offers = out; S.offerUt = S.ut;
  return out;
}

/** Prüft ein Ereignis gegen die laufenden Aufträge. Liefert die erfüllten. */
export function check(S, type, d) {
  const done = [];
  for (const c of [...S.contracts]) {
    const g = c.goal; let ok = false;
    if (g.alt && type === 'heim') ok = d.maxAlt >= g.alt && d.crew;
    else if (g.speed && type === 'tempo') ok = d.v >= g.speed;
    else if (g.sat && type === 'sat') ok = d.body === g.sat;
    else if (g.samples && type === 'proben') { c.have = (c.have ?? 0) + d.ids.filter((id) => SAMPLES[id]?.body === g.samples).length; ok = c.have >= g.n; }
    else if (g.sci && type === 'messung') ok = d.ins === g.sci && d.body === g.body && d.where === g.where;
    else if (g.flag && type === 'flagge') ok = d.body === g.flag;
    else if (g.cargo && type === 'fracht') ok = d.base === g.cargo;
    else if (g.guest && type === 'gast') ok = d.id === c.id && d.ok;
    if (ok) { S.contracts.splice(S.contracts.indexOf(c), 1); done.push(c); }
  }
  return done;
}
export const MAX_ACTIVE = 4;
