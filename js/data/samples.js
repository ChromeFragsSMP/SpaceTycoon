// Alles, was man aufheben kann: Gesteinsproben je Himmelskörper und je ein Fundstück.
// Probe: [id, Name, Seltenheit 1-3, Farbe hell, Farbe dunkel, Form, Biome ('*' = überall), Text]
import { BODIES } from './bodies.js';

const P = {
  erde: [
    ['kiesel', 'Kieselstein', 1, '#b7b2a6', '#77726a', 'brocken', '*', 'Ein Stein. Von hier. Der Wert ist rein ideell.'],
    ['kronkorken', 'Kronkorken', 2, '#e04c33', '#8e2a1d', 'platte', '*', 'Zeugnis einer frühen Hochkultur, geschätzt auf letzten Samstag.'],
    ['ammonit', 'Ammonit', 3, '#d8b98a', '#8a6a42', 'kugel', '*', '180 Millionen Jahre alt und trotzdem gut gelaunt.'],
  ],
  merkur: [
    ['regolith', 'Gebackener Regolith', 1, '#b3a596', '#6b6057', 'sand', '*', 'Bei 430 Grad vorgeheizt. Außen kross, innen auch.'],
    ['basalt', 'Glatter Basalt', 1, '#857a70', '#4b443e', 'brocken', 'ebene caloris', 'Lava, die es eilig hatte.'],
    ['graphit', 'Urkruste aus Graphit', 2, '#5a5a62', '#2c2c33', 'platte', 'krater', 'Reste eines Ozeans aus Magma, auf dem Graphit schwamm. Schreibt noch.'],
    ['schatteneis', 'Schatteneis', 3, '#d9f0f8', '#8fb8ca', 'eis', 'pol', 'Eis auf dem heißesten Pflaster des Sonnensystems. Es liegt im ewigen Schatten und ist stolz darauf.'],
    ['hohlgestein', 'Hohlgestein', 3, '#a9d2e0', '#5b7f8e', 'kristall', 'caloris', 'Bläulich schimmernd und voller Löcher. Niemand weiß genau, wer daran knabbert.'],
  ],
  venus: [
    ['plattenbasalt', 'Plattenbasalt', 1, '#a86a3a', '#5a3219', 'platte', '*', 'Liegt da wie frisch gefliest.'],
    ['schwefelkies', 'Schwefelkies', 2, '#e2c04a', '#8c6d1c', 'kristall', 'tiefland vulkan', 'Glänzt wie Gold, riecht wie Eier.'],
    ['metallschnee', 'Metallschnee', 3, '#dfe3e8', '#878f9a', 'metall', 'tessera', 'Auf den Bergen der Venus schneit es Bleisulfid. Schneeschieber bitte aus Titan.'],
    ['pillowlava', 'Pfannkuchenlava', 2, '#8a4a28', '#40200f', 'kugel', 'vulkan', 'Kreisrund ausgelaufen. Ahornsirup wurde nicht gefunden.'],
  ],
  mond: [
    ['mondstaub', 'Mondstaub', 1, '#a7a9ab', '#6b6e71', 'sand', '*', 'Fein wie Mehl, scharf wie Glas, riecht nach Schießpulver. Kommt in jede Ritze.'],
    ['marebasalt', 'Mare-Basalt', 1, '#6d7074', '#3a3d40', 'brocken', 'mare', 'Dunkle Lava, dreieinhalb Milliarden Jahre abgekühlt. Jetzt handwarm.'],
    ['anorthosit', 'Anorthosit', 1, '#ecebe4', '#aba99f', 'brocken', 'hochland tycho pol', 'Ein Stück der ersten Mondkruste. Älter als alles, was Sie je verlegt haben.'],
    ['orangeglas', 'Oranges Vulkanglas', 2, '#f08a3c', '#9c4a16', 'kugel', 'mare', 'Winzige Glasperlen aus einer Lavafontäne. Sehr dekorativ.'],
    ['impaktit', 'Impaktschmelze', 2, '#5d5f63', '#26282b', 'platte', 'tycho hochland', 'Entstanden, als etwas sehr Großes sehr plötzlich anhielt.'],
    ['poleis', 'Poleis', 2, '#cfeaf5', '#86aec1', 'eis', 'pol', 'Wasser auf dem Mond. Milliarden Jahre alt, bitte trotzdem abkochen.'],
    ['kreep', 'KREEP-Gestein', 3, '#c98fb0', '#6e3f5a', 'kristall', 'mare tycho', 'Kalium, seltene Erden, Phosphor. Klingt gruselig, ist aber nur selten.'],
  ],
  mars: [
    ['rostsand', 'Rostsand', 1, '#d97b4a', '#8a3f1d', 'sand', '*', 'Der ganze Planet rostet. Eine Garantie gab es nicht.'],
    ['marsbasalt', 'Marsbasalt', 1, '#7a4a3a', '#3c211a', 'brocken', 'ebene olympus canyon', 'Grundsolides Vulkangestein mit Migrationshintergrund: Manche Stücke fliegen von selbst zur Erde.'],
    ['blaubeeren', 'Hämatit-Blaubeeren', 2, '#7d86a0', '#3c4257', 'kugel', 'ebene duenen', 'Kleine graue Kugeln, die nur im Wasser entstehen. Zum Kuchen ungeeignet.'],
    ['opal', 'Marsopal', 2, '#f4e6d8', '#b99a86', 'kristall', 'canyon delta', 'Schillert in allen Farben und verrät, dass es hier einmal nass war.'],
    ['tonstein', 'Tonstein aus dem Delta', 3, '#c7a583', '#7c5a3d', 'platte', 'delta', 'Schlamm aus einem Fluss, der vor drei Milliarden Jahren versiegte. Mit verdächtigen Flecken.'],
    ['trockeneis', 'Kohlendioxid-Eis', 2, '#ffffff', '#c7d6dd', 'eis', 'polkappe', 'Verschwindet, sobald man es ansieht. Bitte zügig einpacken.'],
    ['olivin', 'Olympus-Olivin', 3, '#a5d05a', '#557a1e', 'kristall', 'olympus', 'Grüne Kristalle vom höchsten Berg des Sonnensystems. Die Seilbahn ist noch in Planung.'],
  ],
  phobos: [
    ['phobosstaub', 'Phobosstaub', 1, '#a08c7c', '#5e5047', 'sand', '*', 'Einen Meter tief. Wer stolpert, schwebt.'],
    ['marsauswurf', 'Marsauswurf', 2, '#c9714a', '#6e3418', 'brocken', 'rillen', 'Ein Stück Mars, das hierher geschleudert wurde. Spart den Weg nach unten.'],
    ['chondrit', 'Dunkler Chondrit', 3, '#6a6470', '#322e38', 'kugel', 'stickney', 'Baustoff aus der Zeit vor den Planeten. Resterampe der Schöpfung.'],
  ],
  deimos: [
    ['deimosstaub', 'Puderstaub', 1, '#b7a48f', '#73644f', 'sand', '*', 'So fein, dass Fußspuren erst nächste Woche verschwinden.'],
    ['kohlenstoffbrocken', 'Kohlenstoffbrocken', 2, '#5d574f', '#2b2824', 'brocken', '*', 'Dunkel, leicht, ein wenig melancholisch.'],
  ],
  ceres: [
    ['cereston', 'Ammoniumton', 1, '#8f8d89', '#4d4b48', 'sand', '*', 'Riecht beim Auftauen nach Fensterreiniger.'],
    ['ceressalz', 'Occator-Salz', 2, '#ffffff', '#c4ccd2', 'kristall', 'occator', 'Die berühmten hellen Flecken. Es ist Soda. Der Backofen steht im Nachbarmodul.'],
    ['kryolava', 'Kryolava', 3, '#b8d4e2', '#64879a', 'eis', 'ahuna', 'Lava aus Salzwasser. Der Vulkan dazu ist aus Eis, das Leben ist seltsam.'],
  ],
  io: [
    ['schwefel', 'Schwefelblüte', 1, '#f4df5a', '#b08a1a', 'kristall', '*', 'Leuchtend gelb und von einem Duft, der bleibt.'],
    ['silikatlava', 'Frische Silikatlava', 2, '#ff7a3a', '#7a2410', 'brocken', 'loki pele', 'Noch warm. Sehr noch.'],
    ['schwefelfrost', 'Schwefeldioxid-Frost', 2, '#fbf6d8', '#c9bd8a', 'eis', 'schwefel', 'Schnee von Vulkanen. Rodeln auf eigene Gefahr.'],
    ['roterring', 'Peles roter Staub', 3, '#e0483a', '#7a1a14', 'sand', 'pele', 'Aus einem Ring von tausend Kilometern Durchmesser. Pele hinterlässt Eindruck.'],
  ],
  europa: [
    ['meereis', 'Meereis', 1, '#eef8fb', '#a9cad6', 'eis', '*', 'Darunter: hundert Kilometer Ozean. Darüber: Sie.'],
    ['bittersalz', 'Bittersalz', 2, '#f3ead6', '#b7a27c', 'kristall', 'chaos risse', 'Schmeckt vermutlich so, wie es heißt.'],
    ['rotschlamm', 'Rotbrauner Rissschlamm', 2, '#c07a58', '#6b3a26', 'sand', 'risse', 'Kommt von unten. Was ihn rot färbt, will niemand als Erster erraten.'],
    ['schwebeteilchen', 'Seltsame Schwebeteilchen', 3, '#8be0c8', '#2f7f6b', 'kugel', 'chaos', 'Sie bewegen sich. Das Labor hat um Ruhe gebeten.'],
  ],
  ganymed: [
    ['furcheneis', 'Furcheneis', 1, '#dfe4e2', '#97a09e', 'eis', '*', 'Gepresst, gefaltet, gestaucht. Der Mond hat viel erlebt.'],
    ['altkruste', 'Alte Dunkelkruste', 1, '#7e7468', '#403930', 'brocken', 'dunkel', 'Vier Milliarden Jahre ohne Renovierung.'],
    ['magnetit', 'Magnetit', 3, '#6d7a8a', '#2c343f', 'metall', 'furchen dunkel', 'Ganymed hat als einziger Mond ein eigenes Magnetfeld. Bitte Scheckkarten fernhalten.'],
  ],
  kallisto: [
    ['krusteneis', 'Schmutziges Eis', 1, '#a89c8c', '#5e5347', 'eis', '*', 'Halb Eis, halb Dreck, seit jeher unentschieden.'],
    ['valhallafrost', 'Valhalla-Frost', 2, '#f0eadd', '#b0a48e', 'eis', 'valhalla', 'Helles Eis aus der Mitte des größten Ringbeckens. Keine Götter gesichtet.'],
    ['urstaub', 'Unveränderter Urstaub', 3, '#85776a', '#3b332b', 'sand', 'krater', 'So alt wie die Sonne und genauso wenig interessiert an Ihnen.'],
  ],
  enceladus: [
    ['pulverschnee', 'Pulverschnee', 1, '#ffffff', '#cfe0ea', 'sand', '*', 'Der frischeste Schnee des Sonnensystems. Skilifte fehlen noch.'],
    ['geysireis', 'Geysireis', 2, '#d6f2f8', '#7fb7c9', 'eis', 'tiger', 'Kam mit 1.300 km/h aus dem Boden. Riecht nach Meer.'],
    ['kieselkugeln', 'Hydrothermale Kieselkugeln', 3, '#f2e6c8', '#a8945e', 'kugel', 'tiger', 'Entstehen nur an heißen Quellen. Da unten läuft also irgendwo die Heizung.'],
  ],
  titan: [
    ['tholin', 'Tholin-Sand', 1, '#b57a34', '#5e3a12', 'sand', '*', 'Sand aus Plastik, von der Natur persönlich hergestellt.'],
    ['wassereis', 'Steinhartes Wassereis', 1, '#dcd3bf', '#938468', 'eis', 'xanadu duenen', 'Hier ist Wasser ein Gestein und Methan das Wetter.'],
    ['methanprobe', 'Flüssiges Methan', 2, '#8a6b3a', '#3d2c12', 'kugel', 'kraken xanadu', 'Ein halber Liter See. Für Heizungen geeignet, für Bäder weniger.'],
    ['azotosom', 'Azotosomen-Schlick', 3, '#7ec28c', '#2f6b3f', 'kugel', 'kraken', 'Membranen, die in flüssigem Methan stabil wären. Vielleicht Chemie. Vielleicht jemand.'],
  ],
  miranda: [
    ['mirandaeis', 'Zerborstenes Eis', 1, '#dfe5ea', '#97a1ab', 'eis', '*', 'Dieser Mond sieht aus, als hätte ihn jemand ohne Anleitung zusammengesetzt.'],
    ['klippensplitter', 'Splitter von Verona Rupes', 2, '#f3f7fa', '#a9b7c3', 'platte', 'verona', 'Von der höchsten Klippe des Sonnensystems, zwanzig Kilometer senkrecht.'],
    ['ammoniakhydrat', 'Ammoniakhydrat', 3, '#c4e8d8', '#6da38c', 'kristall', 'corona', 'Frostschutzmittel der Natur. Erklärt, warum hier einmal etwas floss.'],
  ],
  triton: [
    ['stickstoffeis', 'Stickstoffeis', 1, '#f6e4de', '#c3a49e', 'eis', '*', 'Gefrorene Luft. Einfach aufwärmen und atmen, sofern man auch Sauerstoff mag.'],
    ['geysirruss', 'Geysirruß', 2, '#4a4048', '#1f1a1f', 'sand', 'eiskappe', 'Schwarze Fahnen aus acht Kilometer hohen Geysiren. Der Schornsteinfeger ist verständigt.'],
    ['kuipereis', 'Eingefangenes Kuiper-Eis', 3, '#f0b8c4', '#a4606e', 'kristall', 'melone', 'Triton stammt eigentlich von ganz woanders. Das hier ist sein Heimatandenken.'],
  ],
  pluto: [
    ['tholinkruste', 'Rote Tholinkruste', 1, '#a35c3c', '#4f2414', 'brocken', 'cthulhu berge', 'Sonnenbrand nach vier Milliarden Jahren am äußersten Rand.'],
    ['herzeis', 'Eis aus dem Herzen', 2, '#fff4e6', '#d3bba0', 'eis', 'sputnik', 'Aus der berühmten herzförmigen Ebene. Kalt, aber es zählt die Geste.'],
    ['wasserberg', 'Gipfeleis', 2, '#e6eef2', '#9fb0ba', 'platte', 'berge', 'Berge aus Wassereis, so hoch wie die Alpen. Die Hütte ist geschlossen.'],
    ['neuntesstueck', 'Beweisstück Nr. 9', 3, '#f0c44c', '#9a6f12', 'kristall', 'sputnik cthulhu', 'Ein auffällig rundes Kristallgefüge. Pluto möchte damit in Berufung gehen.'],
  ],
};

export const RARITY = [null, { name: 'gewöhnlich', col: '#c9c2b2', fp: 4, eur: 0.25 }, { name: 'selten', col: '#6fc3e6', fp: 10, eur: 0.7 }, { name: 'einzigartig', col: '#f6c445', fp: 26, eur: 2 }];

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
