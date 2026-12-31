// Besatzung und Kundschaft, alles frei erfunden.
import { P } from '../core/tokens.js';
/** Es zählt jeweils die beste Person an Bord oder in der Basis. */
export const SKILLS = {
  flug: { name: 'Flug', desc: 'Die Rakete dreht bei Handsteuerung schneller, je Punkt um 10 %.' },
  forschung: { name: 'Forschung', desc: 'Mehr Forschungspunkte, je Punkt 8 % beim Messen und 5 % aus Proben.' },
  technik: { name: 'Technik', desc: 'Basen bauen schneller und leisten je Punkt 5 % mehr.' },
};

const FIRST = ['Mira', 'Jonte', 'Selma', 'Bela', 'Runa', 'Karl', 'Ayla', 'Henrik', 'Ida', 'Tarek', 'Lotte', 'Emil', 'Zeynep', 'Gustav', 'Nele', 'Anton', 'Femke', 'Matteo', 'Wilma', 'Oskar', 'Thea', 'Jaron', 'Frieda', 'Ilias', 'Greta', 'Piet', 'Samira', 'Hannes', 'Liv', 'Konstantin'];
const LAST = ['Sternke', 'Vollmond', 'Kaltenbach', 'Raumer', 'Hopfensack', 'Himmelreich', 'Yıldız', 'Krater', 'Schubert-Kraft', 'Orbitz', 'Lindqvist', 'Weitblick', 'Pfeffer', 'Morgenrot', 'Zischke', 'Osterkamp', 'Nebel', 'Blumenthal', 'Feuerstein', 'Klee', 'Windisch', 'Abendroth', 'Rakete', 'Sandmann', 'Eisenhut'];
const BIO = [
  'Hat die Aufnahmeprüfung bestanden, obwohl der Prüfer eingeschlafen ist.',
  'Sammelt Schneekugeln. Auf dem Mond zeigt sich, ob das eine gute Idee war.',
  'Kann im Schlaf einparken und tut das gelegentlich auch.',
  'War früher Schiedsrichter und lässt sich von nichts mehr beeindrucken.',
  'Behauptet, Schwerelosigkeit sei gut gegen Rückenschmerzen.',
  'Hat als Kind einen Staubsauger zum Fliegen gebracht. Kurz.',
  'Trinkt Tee nur bei exakt 96 Grad. Der Bordrechner hat das notiert.',
  'Spricht vier Sprachen und schweigt in allen.',
  'Wird beim Autofahren schlecht, in Raketen nie.',
  'Hat noch jede Gebrauchsanweisung gelesen. Freiwillig.',
  'Nimmt auf jede Reise einen Gummibaum mit. Er heißt Dieter.',
  'Hält den Kantinenrekord im Rückwärtszählen.',
  'Findet auf jedem Himmelskörper zuerst die Steckdose.',
  'Summt bei Gefahr Walzer. Die Kollegen sind inzwischen alarmiert, sobald es im Dreivierteltakt brummt.',
];

export const HAIR = [P.fels1, P.sand1, P.sand2, P.sand3, P.sand4, P.rost3, P.fels2, P.fels5];
export const SKIN = [P.haut5, P.rost5, P.rost4, P.haut3, P.gold1, P.sand5];

/** Vom gewürfelten Spruch aus der nächste, den bisher die wenigsten haben. So wiederholt sich keiner, solange der Vorrat reicht. */
function pickBio(i, used) { const count = (b) => used.filter((x) => x === b).length, least = Math.min(...BIO.map(count)); while (count(BIO[i]) > least) i = (i + 1) % BIO.length; return BIO[i]; }

/** taken: vergebene Namen, bios: Sprüche der übrigen Besatzung */
export function makePerson(r, seq, taken = new Set(), bios = []) {
  let name;
  for (let i = 0; i < 40; i++) { name = `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`; if (!taken.has(name)) break; }
  const keys = Object.keys(SKILLS), top = keys[Math.floor(r() * 3)], sk = {};
  for (const k of keys) sk[k] = k === top ? 2 + Math.floor(r() * 2) : 1 + Math.floor(r() * 1.6);
  return {
    id: 'a' + seq, name, skill: sk, xp: 0, trips: 0, days: 0, far: 0, at: 'erde', mood: 1,
    bio: pickBio(Math.floor(r() * BIO.length), bios),
    face: { hair: HAIR[Math.floor(r() * HAIR.length)], skin: SKIN[Math.floor(r() * SKIN.length)], cut: Math.floor(r() * 6), brow: Math.floor(r() * 3), glasses: r() < 0.22, beard: r() < 0.2 ? 1 + Math.floor(r() * 2) : 0 },
  };
}

export const CLIENTS = {
  sat: ['Funkhaus Süd-Süd-West', 'Wetterdienst Kachelofen', 'Fernsehen „Kanal 7,5“', 'Navigationsdienst Linksrum', 'Verband der Taubenzüchter', 'Gesellschaft für Pünktlichkeit'],
  probe: ['Museum für Dinge von weit weg', 'Institut für Steine und Ähnliches', 'Universität Bad Salzgraben', 'Sammlerverein Kieselfreunde e. V.', 'Ringlabor Hinterkirchen', 'Schmuckhaus Funkelstein'],
  gast: ['Reisebüro Weitweg', 'Hochzeitsplanung Siebter Himmel', 'Gewinnspiel der Molkerei Alpenglück', 'Kegelclub „Alle Neune“', 'Philosophischer Abendkreis', 'Schlagerstar Rico Rakete'],
  messung: ['Amt für Eichung und Ruhe', 'Klimainstitut Untertürken', 'Verein zur Förderung der Neugier', 'Kartografie Knick & Falz', 'Zeitschrift „Der Horizont“'],
  flagge: ['Limonadenfabrik Prickel', 'Möbelhaus Schwede & Schraube', 'Gemeinde Klein Großhausen', 'Matratzen Nimmermüd', 'Weltverband der Schachspieler', 'Bäckerei Krume'],
  fracht: ['Versorgungsamt Außenposten', 'Spedition Schwerelos', 'Großküche Eintopf & Söhne'],
  hoehe: ['Wetterballon-Fanclub', 'Physikkurs der 10b', 'Rekordbuch-Redaktion', 'Drachenverein Aufwind'],
};
