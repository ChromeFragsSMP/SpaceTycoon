// Alles, was man aufheben kann: Gesteinsproben je Himmelskörper und je ein Fundstück.
// Probe: [id, Name, Seltenheit 1-3, Farbe hell, Farbe dunkel, Form, Biome ('*' = überall), Text]
import { P as FARBE } from '../core/tokens.js';
import { BODIES } from './bodies.js';

const P = {
  erde: [
    ['kiesel', 'Kieselstein', 1, FARBE.stein, FARBE.fels3, 'brocken', '*', 'Ein Stein. Von hier. Der Wert ist rein ideell.'],
    ['kronkorken', 'Kronkorken', 2, FARBE.rot3, FARBE.rot2, 'platte', '*', 'Zeugnis einer frühen Hochkultur, geschätzt auf letzten Samstag.'],
    ['ammonit', 'Ammonit', 3, FARBE.sand4, FARBE.sand2, 'kugel', '*', '180 Millionen Jahre alt und trotzdem gut gelaunt.'],
  ],
  merkur: [
    ['regolith', 'Gebackener Regolith', 1, FARBE.fels4, FARBE.schiefer, 'sand', '*', 'Bei 430 Grad vorgeheizt. Außen kross, innen auch.'],
    ['basalt', 'Glatter Basalt', 1, FARBE.fels3, FARBE.fels2, 'brocken', 'ebene caloris', 'Lava, die es eilig hatte.'],
    ['graphit', 'Urkruste aus Graphit', 2, FARBE.schiefer, FARBE.stahl1, 'platte', 'krater', 'Reste eines Ozeans aus Magma, auf dem Graphit schwamm. Schreibt noch.'],
    ['schatteneis', 'Schatteneis', 3, FARBE.see6, FARBE.see5, 'eis', 'pol', 'Eis auf dem heißesten Pflaster des Sonnensystems. Es liegt im ewigen Schatten und ist stolz darauf.'],
    ['hohlgestein', 'Hohlgestein', 3, FARBE.see5, FARBE.stahl3, 'kristall', 'caloris', 'Bläulich schimmernd und voller Löcher. Niemand weiß genau, wer daran knabbert.'],
  ],
  venus: [
    ['plattenbasalt', 'Plattenbasalt', 1, FARBE.haut3, FARBE.haut1, 'platte', '*', 'Liegt da wie frisch gefliest.'],
    ['schwefelkies', 'Schwefelkies', 2, FARBE.gold3, FARBE.sand2, 'kristall', 'tiefland vulkan', 'Glänzt wie Gold, riecht wie Eier.'],
    ['metallschnee', 'Metallschnee', 3, FARBE.stahl5, FARBE.stahl3, 'metall', 'tessera', 'Auf den Bergen der Venus schneit es Bleisulfid. Schneeschieber bitte aus Titan.'],
    ['pillowlava', 'Pfannkuchenlava', 2, FARBE.haut2, FARBE.rost1, 'kugel', 'vulkan', 'Kreisrund ausgelaufen. Ahornsirup wurde nicht gefunden.'],
  ],
  mond: [
    ['mondstaub', 'Mondstaub', 1, FARBE.fels4, FARBE.fels3, 'sand', '*', 'Fein wie Mehl, scharf wie Glas, riecht nach Schießpulver. Kommt in jede Ritze.'],
    ['marebasalt', 'Mare-Basalt', 1, FARBE.fels3, FARBE.fels2, 'brocken', 'mare', 'Dunkle Lava, dreieinhalb Milliarden Jahre abgekühlt. Jetzt handwarm.'],
    ['anorthosit', 'Anorthosit', 1, FARBE.papier, FARBE.fels4, 'brocken', 'hochland tycho pol', 'Ein Stück der ersten Mondkruste. Älter als alles, was Sie je verlegt haben.'],
    ['orangeglas', 'Oranges Vulkanglas', 2, FARBE.rot4, FARBE.rost3, 'kugel', 'mare', 'Winzige Glasperlen aus einer Lavafontäne. Sehr dekorativ.'],
    ['impaktit', 'Impaktschmelze', 2, FARBE.schiefer, FARBE.stahl1, 'platte', 'tycho hochland', 'Entstanden, als etwas sehr Großes sehr plötzlich anhielt.'],
    ['poleis', 'Poleis', 2, FARBE.see6, FARBE.stahl4, 'eis', 'pol', 'Wasser auf dem Mond. Milliarden Jahre alt, bitte trotzdem abkochen.'],
    ['kreep', 'KREEP-Gestein', 3, FARBE.beere3, FARBE.beere2, 'kristall', 'mare tycho', 'Kalium, seltene Erden, Phosphor. Klingt gruselig, ist aber nur selten.'],
  ],
  mars: [
    ['rostsand', 'Rostsand', 1, FARBE.rost4, FARBE.haut2, 'sand', '*', 'Der ganze Planet rostet. Eine Garantie gab es nicht.'],
    ['marsbasalt', 'Marsbasalt', 1, FARBE.haut2, FARBE.rost1, 'brocken', 'ebene olympus canyon', 'Grundsolides Vulkangestein mit Reiselust: Manche Stücke fliegen von selbst zur Erde.'],
    ['blaubeeren', 'Hämatit-Blaubeeren', 2, FARBE.stahl3, FARBE.stahl2, 'kugel', 'ebene duenen', 'Kleine graue Kugeln, die nur im Wasser entstehen. Zum Kuchen ungeeignet.'],
    ['opal', 'Marsopal', 2, FARBE.papier, FARBE.fels4, 'kristall', 'canyon delta', 'Schillert in allen Farben und verrät, dass es hier einmal nass war.'],
    ['tonstein', 'Tonstein aus dem Delta', 3, FARBE.haut4, FARBE.sand2, 'platte', 'delta', 'Schlamm aus einem Fluss, der vor drei Milliarden Jahren versiegte. Mit verdächtigen Flecken.'],
    ['trockeneis', 'Kohlendioxid-Eis', 2, FARBE.creme, FARBE.stahl5, 'eis', 'polkappe', 'Verschwindet, sobald man es ansieht. Bitte zügig einpacken.'],
    ['olivin', 'Olympus-Olivin', 3, FARBE.moos4, FARBE.moos3, 'kristall', 'olympus', 'Grüne Kristalle vom höchsten Berg des Sonnensystems. Die Seilbahn ist noch in Planung.'],
  ],
  phobos: [
    ['phobosstaub', 'Phobosstaub', 1, FARBE.fels4, FARBE.fels2, 'sand', '*', 'Einen Meter tief. Wer stolpert, schwebt.'],
    ['marsauswurf', 'Marsauswurf', 2, FARBE.rost4, FARBE.rost2, 'brocken', 'rillen', 'Ein Stück Mars, das hierher geschleudert wurde. Spart den Weg nach unten.'],
    ['chondrit', 'Dunkler Chondrit', 3, FARBE.fels3, FARBE.stahl1, 'kugel', 'stickney', 'Baustoff aus der Zeit vor den Planeten. Resterampe der Schöpfung.'],
  ],
  deimos: [
    ['deimosstaub', 'Puderstaub', 1, FARBE.fels4, FARBE.sand2, 'sand', '*', 'So fein, dass Fußspuren erst nächste Woche verschwinden.'],
    ['kohlenstoffbrocken', 'Kohlenstoffbrocken', 2, FARBE.schiefer, FARBE.fels1, 'brocken', '*', 'Dunkel, leicht, ein wenig melancholisch.'],
  ],
  ceres: [
    ['cereston', 'Ammoniumton', 1, FARBE.stahl3, FARBE.fels2, 'sand', '*', 'Riecht beim Auftauen nach Fensterreiniger.'],
    ['ceressalz', 'Occator-Salz', 2, FARBE.creme, FARBE.fels5, 'kristall', 'occator', 'Die berühmten hellen Flecken. Es ist Soda. Der Backofen steht im Nachbarmodul.'],
    ['kryolava', 'Kryolava', 3, FARBE.stahl5, FARBE.stahl3, 'eis', 'ahuna', 'Lava aus Salzwasser. Der Vulkan dazu ist aus Eis, das Leben ist seltsam.'],
  ],
  io: [
    ['schwefel', 'Schwefelblüte', 1, FARBE.gold4, FARBE.gold2, 'kristall', '*', 'Leuchtend gelb und von einem Duft, der bleibt.'],
    ['silikatlava', 'Frische Silikatlava', 2, FARBE.rot4, FARBE.rost2, 'brocken', 'loki pele', 'Noch warm. Sehr noch.'],
    ['schwefelfrost', 'Schwefeldioxid-Frost', 2, FARBE.gold5, FARBE.sand4, 'eis', 'schwefel', 'Schnee von Vulkanen. Rodeln auf eigene Gefahr.'],
    ['roterring', 'Peles roter Staub', 3, FARBE.rot3, FARBE.rot2, 'sand', 'pele', 'Aus einem Ring von tausend Kilometern Durchmesser. Pele hinterlässt Eindruck.'],
  ],
  europa: [
    ['meereis', 'Meereis', 1, FARBE.creme, FARBE.see5, 'eis', '*', 'Darunter: hundert Kilometer Ozean. Darüber: Sie.'],
    ['bittersalz', 'Bittersalz', 2, FARBE.papier, FARBE.sand3, 'kristall', 'chaos risse', 'Schmeckt vermutlich so, wie es heißt.'],
    ['rotschlamm', 'Rotbrauner Rissschlamm', 2, FARBE.haut3, FARBE.rost2, 'sand', 'risse', 'Kommt von unten. Was ihn rot färbt, will niemand als Erster erraten.'],
    ['schwebeteilchen', 'Seltsame Schwebeteilchen', 3, FARBE.petrol5, FARBE.petrol3, 'kugel', 'chaos', 'Sie bewegen sich. Das Labor hat um Ruhe gebeten.'],
  ],
  ganymed: [
    ['furcheneis', 'Furcheneis', 1, FARBE.stahl5, FARBE.fels4, 'eis', '*', 'Gepresst, gefaltet, gestaucht. Der Mond hat viel erlebt.'],
    ['altkruste', 'Alte Dunkelkruste', 1, FARBE.fels3, FARBE.sand1, 'brocken', 'dunkel', 'Vier Milliarden Jahre ohne Renovierung.'],
    ['magnetit', 'Magnetit', 3, FARBE.stahl3, FARBE.stahl1, 'metall', 'furchen dunkel', 'Ganymed hat als einziger Mond ein eigenes Magnetfeld. Bitte Scheckkarten fernhalten.'],
  ],
  kallisto: [
    ['krusteneis', 'Schmutziges Eis', 1, FARBE.fels4, FARBE.fels2, 'eis', '*', 'Halb Eis, halb Dreck, seit jeher unentschieden.'],
    ['valhallafrost', 'Valhalla-Frost', 2, FARBE.papier, FARBE.fels4, 'eis', 'valhalla', 'Helles Eis aus der Mitte des größten Ringbeckens. Keine Götter gesichtet.'],
    ['urstaub', 'Unveränderter Urstaub', 3, FARBE.fels3, FARBE.sand1, 'sand', 'krater', 'So alt wie die Sonne und genauso wenig interessiert an Ihnen.'],
  ],
  enceladus: [
    ['pulverschnee', 'Pulverschnee', 1, FARBE.creme, FARBE.see6, 'sand', '*', 'Der frischeste Schnee des Sonnensystems. Skilifte fehlen noch.'],
    ['geysireis', 'Geysireis', 2, FARBE.see6, FARBE.see5, 'eis', 'tiger', 'Kam mit 1.300 km/h aus dem Boden. Riecht nach Meer.'],
    ['kieselkugeln', 'Hydrothermale Kieselkugeln', 3, FARBE.sand5, FARBE.sand3, 'kugel', 'tiger', 'Entstehen nur an heißen Quellen. Da unten läuft also irgendwo die Heizung.'],
  ],
  titan: [
    ['tholin', 'Tholin-Sand', 1, FARBE.gold2, FARBE.gold1, 'sand', '*', 'Sand aus Plastik, von der Natur persönlich hergestellt.'],
    ['wassereis', 'Steinhartes Wassereis', 1, FARBE.fels5, FARBE.fels3, 'eis', 'xanadu duenen', 'Hier ist Wasser ein Gestein und Methan das Wetter.'],
    ['methanprobe', 'Flüssiges Methan', 2, FARBE.sand2, FARBE.haut1, 'kugel', 'kraken xanadu', 'Ein halber Liter See. Für Heizungen geeignet, für Bäder weniger.'],
    ['azotosom', 'Azotosomen-Schlick', 3, FARBE.petrol5, FARBE.moos2, 'kugel', 'kraken', 'Membranen, die in flüssigem Methan stabil wären. Vielleicht Chemie. Vielleicht jemand.'],
  ],
  miranda: [
    ['mirandaeis', 'Zerborstenes Eis', 1, FARBE.stahl5, FARBE.fels4, 'eis', '*', 'Dieser Mond sieht aus, als hätte ihn jemand ohne Anleitung zusammengesetzt.'],
    ['klippensplitter', 'Splitter von Verona Rupes', 2, FARBE.creme, FARBE.stahl4, 'platte', 'verona', 'Von der höchsten Klippe des Sonnensystems, zwanzig Kilometer senkrecht.'],
    ['ammoniakhydrat', 'Ammoniakhydrat', 3, FARBE.see6, FARBE.petrol4, 'kristall', 'corona', 'Frostschutzmittel der Natur. Erklärt, warum hier einmal etwas floss.'],
  ],
  triton: [
    ['stickstoffeis', 'Stickstoffeis', 1, FARBE.papier, FARBE.beere3, 'eis', '*', 'Gefrorene Luft. Einfach aufwärmen und atmen, sofern man auch Sauerstoff mag.'],
    ['geysirruss', 'Geysirruß', 2, FARBE.fels2, FARBE.fels1, 'sand', 'eiskappe', 'Schwarze Fahnen aus acht Kilometer hohen Geysiren. Der Schornsteinfeger ist verständigt.'],
    ['kuipereis', 'Eingefangenes Kuiper-Eis', 3, FARBE.rot5, FARBE.beere2, 'kristall', 'melone', 'Triton stammt eigentlich von ganz woanders. Das hier ist sein Heimatandenken.'],
  ],
  pluto: [
    ['tholinkruste', 'Rote Tholinkruste', 1, FARBE.rost3, FARBE.haut1, 'brocken', 'cthulhu berge', 'Sonnenbrand nach vier Milliarden Jahren am äußersten Rand.'],
    ['herzeis', 'Eis aus dem Herzen', 2, FARBE.creme, FARBE.sand4, 'eis', 'sputnik', 'Aus der berühmten herzförmigen Ebene. Kalt, aber es zählt die Geste.'],
    ['wasserberg', 'Gipfeleis', 2, FARBE.see6, FARBE.stahl4, 'platte', 'berge', 'Berge aus Wassereis, so hoch wie die Alpen. Die Hütte ist geschlossen.'],
    ['neuntesstueck', 'Beweisstück Nr. 9', 3, FARBE.gold3, FARBE.gold2, 'kristall', 'sputnik cthulhu', 'Ein auffällig rundes Kristallgefüge. Pluto möchte damit in Berufung gehen.'],
  ],
};

export const RARITY = [null, { name: 'gewöhnlich', col: FARBE.fels5, fp: 4, eur: 0.25 }, { name: 'selten', col: FARBE.see5, fp: 10, eur: 0.7 }, { name: 'einzigartig', col: FARBE.gold3, fp: 26, eur: 2 }];

export const SAMPLES = {}, SAMPLES_OF = {};
for (const [body, rows] of Object.entries(P)) {
  SAMPLES_OF[body] = rows.map(([id, name, rar, c1, c2, form, bio, text]) => {
    const s = { id: `${body}.${id}`, body, name, rar, c1, c2, form, bio: bio === '*' ? null : bio.split(' '), text };
    SAMPLES[s.id] = s;
    return s;
  });
}

/** Wert einer Probe bei Rückkehr. n = wie viele davon das Museum schon hat. */
export function sampleValue(s, n) {
  const r = RARITY[s.rar], m = BODIES[s.body].mult;
  return { fp: Math.max(n < 4 ? 1 : 0, Math.round(r.fp * m * [1, 0.5, 0.25, 0.12][Math.min(n, 3)] * (n > 3 ? 0 : 1))), eur: r.eur * m };
}

// Je Himmelskörper liegt irgendwo ein Fundstück, das dort nicht hingehört. deg = Lage in Grad ab oben.
export const FINDS = {
  erde: { deg: 0.16, name: 'Autoschlüssel', text: 'Seit Jahren vermisst. Das Auto dazu wurde inzwischen verschrottet.', form: 'schluessel' },
  mond: { deg: 21.4, name: 'Golfball', text: 'Einer der beiden, die 1971 hier geschlagen wurden. „Meilen um Meilen“ waren am Ende 37 Meter.', form: 'golfball' },
  mars: { deg: 338, name: 'Gartenzwerg', text: 'Steht da, als wäre es sein Grundstück. Er hat vermutlich recht.', form: 'zwerg' },
  venus: { deg: 47, name: 'Toaster', text: 'Nicht angeschlossen und trotzdem fertig.', form: 'toaster' },
  merkur: { deg: 212, name: 'Sonnencreme, Faktor 50.000', text: 'Leer. Die Vorsicht war also berechtigt.', form: 'tube' },
  phobos: { deg: 255, name: 'Wäscheleine', text: 'Daran hängen zwei Socken, beide links.', form: 'leine' },
  deimos: { deg: 90, name: 'Anhalter-Schild', text: 'Darauf steht: „Mars, notfalls Phobos“.', form: 'schild' },
  ceres: { deg: 141, name: 'Wegweiser', text: 'Innenstadt 414 Millionen Kilometer. Parkplätze knapp.', form: 'schild' },
  io: { deg: 133, name: 'Grillzange', text: 'Die Glut wäre jedenfalls ideal.', form: 'zange' },
  europa: { deg: 162, name: 'Angelhocker mit Eisloch', text: 'Der Köder ist weg.', form: 'hocker' },
  ganymed: { deg: 188, name: 'Telefonzelle', text: 'Das Gespräch wird gerade gehalten. Seit 1987.', form: 'zelle' },
  kallisto: { deg: 281, name: 'Briefkasten', text: 'Nächste Leerung: dienstags.', form: 'kasten' },
  enceladus: { deg: 181, name: 'Duschvorhang', text: 'Direkt neben dem Geysir montiert. Jemand hat mitgedacht.', form: 'vorhang' },
  titan: { deg: 116, name: 'Tankquittung', text: 'Methan, 40 Liter, bar bezahlt. Der Kilometerstand ist unleserlich.', form: 'zettel' },
  miranda: { deg: 163, name: 'Sprungbrett', text: 'An der höchsten Klippe des Sonnensystems. Sprungturm leider unbeaufsichtigt.', form: 'brett' },
  triton: { deg: 204, name: 'Heizkörper', text: 'Steht auf Stufe eins. Es hilft nicht.', form: 'heizung' },
  pluto: { deg: 143, name: 'Planetenurkunde', text: 'Das Wort „Planet“ ist durchgestrichen und mit Bleistift wieder hingeschrieben.', form: 'zettel' },
};
for (const [body, f] of Object.entries(FINDS)) { f.body = body; f.id = 'fund.' + body; }
