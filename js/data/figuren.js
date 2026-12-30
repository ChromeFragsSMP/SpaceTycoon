// Modelle der Besatzung: Kennung, Maße in Zellen zu 0,5 m (von der Seite gesehen, Blick nach rechts), Vorlage im Spiel. Aus dieser Liste lesen Blender-Skripte und Lader.
export const FIGUREN = {};
const neu = (id, name, w, h, mehr) => { FIGUREN[id] = { id, name, w, h, figur: true, ...mehr }; };
/** achse: Lage der Körperachse vom linken Rand. posen: Bewegungen in der Reihenfolge der Datei, die erste läuft von selbst */
neu('anzug', 'Raumanzug', 1.9, 4.04, { achse: 1.16, quelle: 'render/people.js', vorlage: 'drawSuit()', posen: ['ruhe', 'gehen', 'greifen', 'schweben', 'sitzen'] });
neu('bewohner', 'Bewohner', 1.06, 3.7, { achse: 0.54, quelle: 'render/people.js', vorlage: 'drawIndoor() und drawPortrait()', posen: ['ruhe', 'gehen', 'sitzen', 'liegen', 'winken'] });
neu('bordanzug', 'Bordanzug mit offenem Helm', 1.8, 2.42, { achse: 0.58, quelle: 'ego/crew.js', vorlage: 'Crew.person(), Figur', posen: ['ruhe', 'tippen', 'schalter', 'fenster', 'spieler', 'halten'] });
neu('pilotensitz', 'Pilotensitz', 1.32, 2.36, { achse: 0.78, quelle: 'ego/crew.js', vorlage: 'Crew.person(), Sitz', posen: [] });
