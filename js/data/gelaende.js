// Modelle für Raumfahrtzentrum, Proben und Fundstücke: Kennung, Umriss, Vorlage im Spiel. Aus dieser Liste lesen Blender-Skripte und Lader.
// Kasten [x0, y0, x1, y1] in der Einheit der Zeichnung, y nach oben: Meter bei Gebäuden, bei Proben und Fundstücken 1 = Halbmesser des Bildes.
import { CELL } from './parts.js';

export const GELAENDE = {};
/** dichte: Bildpunkte je Meter. Große Hallen stehen im Spiel weit hinten und kommen mit wenigen aus. */
const neu = (id, name, kasten, dichte, gruppe, quelle, vorlage) => { const [x0, y0, x1, y1] = kasten; GELAENDE[id] = { id, name, w: +((x1 - x0) / CELL).toFixed(3), h: +((y1 - y0) / CELL).toFixed(3), kasten, dichte, gruppe, quelle, vorlage, bau: true, gelaende: true }; };
const haus = (id, name, kasten, dichte, vorlage) => neu(id, name, kasten, dichte, 'zentrum', 'spaceport.js', vorlage);
haus('montagehalle', 'Montagehalle', [-24, 0, 24, 53.2], 20, 'hall()');
haus('startturm', 'Startturm', [-10.3, 0, 0.3, 32.6], 70, 'tower()');
haus('startplatte', 'Startplatte', [-36, -5, 36, 0.14], 26, 'pad()');
haus('flutlicht', 'Flutlicht', [-1.3, 0, 1.3, 14.4], 90, 'floodlight()');
haus('warnlicht', 'Warnlicht', [-0.5, -0.6, 0.5, 0.5], 150, 'lamp()');
haus('wasserturm', 'Wasserturm', [-5.2, 0, 5.2, 24.05], 40, 'waterTower()');
haus('kugeltank_o2', 'Kugeltank Sauerstoff', [-4, 0, 4, 9.4], 60, 'sphereTank()');
haus('kugeltank_rp1', 'Kugeltank Kerosin', [-4, 0, 4, 9.4], 60, 'sphereTank(), RP1');
haus('kontrollzentrum', 'Kontrollzentrum', [-22.1, 0, 22, 32.5], 25, 'control()');
haus('forschungslabor', 'Forschungslabor', [-20, 0, 20, 23.4], 28, 'lab()');
haus('auftragsbuero', 'Auftragsbüro', [-17, 0, 16.6, 18.2], 40, 'office()');
haus('raumfahrtmuseum', 'Raumfahrtmuseum', [-18, 0, 25.9, 22.5], 26, 'museum()');
haus('astronautenquartier', 'Astronautenquartier', [-18, 0, 23.2, 13.4], 32, 'quarters()');
haus('tieflader', 'Tieflader', [-9, 0, 6.6, 3.1], 80, 'street(), Tieflader mit Tank');
haus('dienstbus', 'Dienstbus', [-4, 0, 4.4, 2.6], 100, 'street(), Bus');
haus('laubbaum', 'Laubbaum, 10 m', [-4, 0, 4, 10.2], 50, 'tree()');
haus('tanne', 'Tanne, 10 m', [-2.5, 0, 2.5, 10.6], 60, 'fir()');
haus('kaktus', 'Kaktus, 4 m', [-1.2, 0, 1.3, 4.34], 120, 'cactus()');
const FORMEN = { brocken: 'Brocken', sand: 'Sand', kugel: 'Kugel', platte: 'Platten', kristall: 'Kristalle', eis: 'Eis', metall: 'Metall' };
for (const [form, name] of Object.entries(FORMEN)) neu('probe_' + form, 'Probe: ' + name, form === 'kristall' ? [-1, -0.7, 1, 0.9] : [-1, -0.8, 1, 0.8], 200, 'proben', 'itemart.js', `drawSample(), ${form}`);
const FUNDE = { schluessel: 'Autoschlüssel', golfball: 'Golfball', zwerg: 'Gartenzwerg', toaster: 'Toaster', tube: 'Sonnencreme', leine: 'Wäscheleine', schild: 'Wegweiser', zange: 'Grillzange', hocker: 'Angelhocker', zelle: 'Telefonzelle', kasten: 'Briefkasten', vorhang: 'Duschvorhang', zettel: 'Urkunde', brett: 'Sprungbrett', heizung: 'Heizkörper' };
for (const [form, name] of Object.entries(FUNDE)) neu('fund_' + form, name, [-1, -1, 1, 1], 200, 'funde', 'itemart.js', `drawFind(), ${form}`);
