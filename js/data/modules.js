// Bausteine für Basen. Werte pro Tag, Strom in kW, Massen in Tonnen, Kosten in Mio. €.
// ort: 'oben' nur auf der Oberfläche, 'unten' nur unter Tage, 'egal' beides.
import { P } from '../core/tokens.js';
export const MODULES = {
  zentrale: { name: 'Kommandozentrale', ort: 'oben', mat: 0, cost: 0, days: 0, kw: 12, beds: 2, store: 15, fix: true, desc: 'Herz der Basis: Funk, Luft, Kaffeemaschine. Lässt sich nicht abreißen, der Kaffee wäre schade.' },
  solar: { name: 'Solarfeld', ort: 'oben', mat: 1, cost: 0.8, days: 1, kw: 14, sun: true, desc: 'Strom aus Sonnenlicht. Je weiter draußen, desto symbolischer.' },
  quartier: { name: 'Wohnquartier', ort: 'unten', mat: 1.5, cost: 1, days: 2, kw: -3, beds: 4, desc: 'Vier Kojen, dicke Wände. Fenster gibt es nicht, dafür ein Poster von einem.' },
  lager: { name: 'Lager', ort: 'egal', mat: 1, cost: 0.4, days: 1, kw: -1, store: 40, desc: '40 t mehr Platz je Rohstoff. Wird erfahrungsgemäß trotzdem voll.' },
  labor: { name: 'Labor', ort: 'egal', mat: 2, cost: 2.5, days: 3, kw: -6, crew: 1, fp: 0.5, desc: 'Forscht vor Ort. Der Ertrag sinkt, je besser der Himmelskörper bekannt ist.' },
  eis: { name: 'Eisbohrer', ort: 'oben', mat: 2, cost: 2, days: 2, kw: -8, tech: 'eisabbau', make: { wasser: 0.3 }, ice: true, desc: 'Schmilzt Eis aus dem Boden. Nur dort sinnvoll, wo es welches gibt.' },
  gewaechs: { name: 'Gewächshaus', ort: 'egal', mat: 2, cost: 1.5, days: 3, kw: -6, tech: 'hydroponik', use: { wasser: 0.08 }, make: { vorrat: 0.06 }, desc: 'Ernährt sechs Personen. Tomaten vertragen Schwerelosigkeit besser als Kritik.' },
  mine: { name: 'Erzmine', ort: 'unten', mat: 2.5, cost: 2, days: 3, kw: -8, tech: 'metallurgie', make: { erz: 0.6 }, desc: 'Gräbt sich durch Gestein. Bei Wassereinbruch bitte jubeln.' },
  schmelze: { name: 'Schmelze und Druckerei', ort: 'unten', mat: 3, cost: 4, days: 4, kw: -12, tech: 'metallurgie', use: { erz: 0.6 }, make: { material: 0.4 }, desc: 'Macht aus Erz Bauteile. Druckt Wände, Ventile und auf Wunsch Schachfiguren.' },
  raffinerie: { name: 'Raffinerie', ort: 'egal', mat: 3, cost: 5, days: 4, kw: -14, tech: 'treibstoff', use: { wasser: 0.35 }, make: { treibstoff: 0.3 }, desc: 'Spaltet Wasser in Wasserstoff und Sauerstoff. Rauchen verboten, wie überall.' },
  rampe: { name: 'Startrampe', ort: 'oben', mat: 3, cost: 4, days: 4, kw: -2, tech: 'treibstoff', desc: 'Betankt gelandete Raketen aus den Vorräten der Basis.' },
  reaktor: { name: 'Kernreaktor', ort: 'unten', mat: 4, cost: 9, days: 6, kw: 80, tech: 'kernkraft', desc: 'Strom satt, auch in ewiger Nacht. Der rote Knopf ist tatsächlich wichtig.' },
  garage: { name: 'Rover-Garage', ort: 'oben', mat: 2.5, cost: 3.5, days: 3, kw: -4, tech: 'rover', desc: 'Schickt Expeditionen los, die Proben aus anderen Gegenden mitbringen.' },
  helium: { name: 'Helium-3-Sammler', ort: 'oben', mat: 3, cost: 7, days: 5, kw: -14, tech: 'helium', money: 0.11, only: ['mond', 'merkur'], desc: 'Siebt Mondstaub nach Fusionsbrennstoff und verkauft ihn zur Erde.' },
  hotel: { name: 'Hotel „Zur Aussicht“', ort: 'oben', mat: 4, cost: 9, days: 6, kw: -9, tech: 'tourismus', use: { vorrat: 0.03 }, money: 0.14, view: true, desc: 'Drei Sterne sind im Preis inbegriffen, der Rest ist durchs Fenster zu sehen.' },
  biergarten: { name: 'Biergarten', ort: 'oben', mat: 1, cost: 0.6, days: 1, kw: -2, tech: 'tourismus', mood: 0.1, desc: 'Alkoholfrei, unter einer Kuppel. Alle Module arbeiten 10 % besser, nur das erste zählt.' },
};
for (const [id, m] of Object.entries(MODULES)) m.id = id;
export const MODULE_LIST = Object.values(MODULES);

export const RES = {
  material: { name: 'Baumaterial', col: P.fels5 },
  vorrat: { name: 'Vorräte', col: P.moos4 },
  wasser: { name: 'Wasser', col: P.see5 },
  erz: { name: 'Erz', col: P.haut3 },
  treibstoff: { name: 'Treibstoff', col: P.gold3 },
};
export const GRID_X = 7, GRID_Y = 5; // Spalten -7..7, Ebenen 0 (oben) bis 5
export const EAT = 0.01; // Vorräte in t je Person und Tag
