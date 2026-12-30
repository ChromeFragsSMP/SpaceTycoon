// Modelle des Cockpits: Kennung, Maße, Vorlage im Spiel. Aus dieser Liste lesen Blender-Skripte, Lader und Vergleichsseite.
// Alle Modelle haben denselben Ursprung wie die Szene in js/ego/cockpit-scene.js: das Auge des Piloten. x rechts, y oben, -z voraus, 1 Einheit = 1 m.
export const KABINE = {};
/** kasten: Raum, den das Modell einnimmt, [x0, y0, z0, x1, y1, z1] in m. dichte: Bildpunkte je m. blick: Drehung und Neigung der Kamera im Vergleich */
const neu = (id, name, kasten, dichte, vorlage, mehr) => { const [x0, y0, , x1, y1] = kasten; KABINE[id] = { id, name, w: +((x1 - x0) * 2).toFixed(3), h: +((y1 - y0) * 2).toFixed(3), kasten, dichte, kabine: true, blick: [0, 0], quelle: 'ego/cockpit-scene.js', vorlage, ...mehr }; };
/** Raum und Einbauten sieht man aus über einem Meter Abstand, Bedienteile hat man vor der Nase */
const RAUM = 400, NAH = 700, SCHRIFT = 4000;
neu('kanzel', 'Fensterrahmen der Kanzel', [-1.45, -0.39, -1.84, 1.45, 1.07, 0.2], RAUM, 'buildRoom(), Holme');
neu('scheiben', 'Scheiben der Kanzel', [-1.4, -0.34, -1.8, 1.4, 1.02, 0.15], 100, 'buildRoom(), Glas');
neu('bordwand', 'Seitenwände und Brüstung', [-1.4, -1.2, -1.8, 1.4, 0.98, 1.45], RAUM, 'buildRoom(), Wände');
neu('decke', 'Decke und Dachschrägen', [-1.12, 0.62, -1.62, 1.12, 1.02, 1.45], RAUM, 'buildRoom(), Decke', { blick: [0, -1] });
neu('boden', 'Boden aus Trittblech', [-1.42, -1.2, -1.75, 1.42, -1.2, 1.45], RAUM, 'buildRoom(), Boden', { blick: [0, 1] });
neu('schott', 'Rückwand', [-1.42, -1.2, 1.43, 1.42, 1.02, 1.45], RAUM, 'buildRoom(), Schott', { blick: [Math.PI, 0] });
neu('luke', 'Rundluke mit Handrad', [-0.505, -0.625, 1.296, 0.505, 0.385, 1.465], RAUM, 'buildRoom(), Luke', { blick: [Math.PI, 0] });
neu('staufaecher', 'Staufächer', [-1.38, -1.17, 0.1, 1.38, -0.67, 1.4], RAUM, 'buildRoom(), Staufächer', { blick: [Math.PI / 2, 0] });
neu('leitungen', 'Leitungen und Haltegriffe', [-1.4, -0.545, -1.02, 1.4, 0.26, 1.42], RAUM, 'buildRoom(), Rohre', { blick: [Math.PI / 2, 0] });
neu('notkasten', 'Notfallkasten und Bordapotheke', [-1.32, -0.01, 0.9, 1.32, 0.25, 1.32], RAUM, 'buildRoom(), Kästen an der Wand', { blick: [Math.PI / 2, 0] });
neu('deckenpult', 'Deckenpult', [-0.39, 0.9, -0.59, 0.39, 1.03, 0.06], NAH, 'buildRoom(), Deckenpult', { blick: [0, -1] });
neu('pult', 'Hauptpult', [-0.69, -1.21, -1.75, 0.69, -0.27, -0.9], NAH, 'buildDash(), Pult');
neu('pultschilder', 'Gravuren am Pult', [-0.62, -0.655, -1.04, 0.64, -0.51, -0.96], SCHRIFT, 'buildSigns()');
neu('seitenpulte', 'Seitenpulte', [-1.34, -1.2, -1.82, 1.34, -0.34, -1.22], NAH, 'buildDash(), Seitenpulte');
neu('kommandantensitz', 'Sitz des Kommandanten', [-0.43, -1.2, -0.67, 0.43, 0.01, 0.46], NAH, 'buildDash(), Sitz und Armlehnen');
neu('schubhebel', 'Schubhebel mit Handschuh', [-0.46, -0.67, -0.69, -0.27, -0.44, -0.2], NAH, 'buildDash(), Schubhebel');
neu('steuerknueppel', 'Steuerknüppel mit Handschuh', [0.28, -0.66, -0.69, 0.46, -0.44, -0.2], NAH, 'buildDash(), Steuerknüppel');
neu('meldelampe', 'Meldelampe', [-0.01, -0.0065, -0.004, 0.01, 0.0065, 0.004], SCHRIFT, 'buildLamps()', { einzeln: true });
neu('kippschalter', 'Kippschalter', [-0.005, -0.015, -0.005, 0.005, 0.015, 0.005], SCHRIFT, 'buildSwitches()', { einzeln: true });
neu('gondeln', 'Triebwerksgondeln außen', [-1.68, -0.6, -3.28, 1.68, -0.31, -2.63], RAUM, 'Motion.podMeshes()', { quelle: 'ego/autopilot.js' });

// ---------- Was es nur einmal als Modell gibt und das Spiel vervielfältigt ----------
export const TILT = Math.atan2(0.23, 0.44);
/** Punkt auf der schrägen Pultfläche: x quer, v von der Oberkante abwärts, lift davor */
export const pultpunkt = (x, v, lift = 0) => [x, -0.3 - v * Math.cos(TILT) + lift * Math.sin(TILT), -1.15 + v * Math.sin(TILT) + lift * Math.cos(TILT)];
/** Plätze der Meldelampen als [x, y, z, rx, ry], Drehfolge YXZ: erst 28 Balken, dann 16 Merker, 32 an den Seitenpulten, 45 Sicherungen an der Decke */
export function lampen() {
  const l = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) l.push([...pultpunkt(-0.515 + (c - 3) * 0.034, 0.27 + r * 0.032, 0.006), -TILT, 0]);
  for (let r = 0; r < 4; r++) for (const c of [0, 1, 5, 6]) l.push([...pultpunkt(0.515 + (c - 3) * 0.034, 0.27 + r * 0.032, 0.006), -TILT, 0]);
  for (const s of [-1, 1]) for (let c = 0; c < 8; c++) for (let r = 0; r < 2; r++) l.push([s * (1.02 + (r - 0.5) * 0.025) + (c - 3.5) * 0.0396, -0.533 - (r - 0.5) * 0.018, -1.47 + (r - 0.5) * 0.06 + s * (c - 3.5) * 0.0216, -1.2, -s * 0.5]);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) l.push([(c - 4) * 0.072, 0.934 - (r - 2) * 0.009, -0.28 + (r - 2) * 0.09, 1.67, 0]); return l;
}
/** Plätze der Kippschalter als [x, y, z, rx]: zwölf am Pult, 32 an der Decke. rx ist die Neigung der Fläche, dazu kommt im Spiel die Stellung des Schalters */
export function schalter() {
  const l = []; for (let c = 0; c < 12; c++) l.push([...pultpunkt((c < 6 ? -0.64 : 0.4) + (c % 6) * 0.046, 0.44, 0.012), -TILT]);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) l.push([(c - 3.5) * 0.072, 0.93 - (r - 1.5) * 0.009, -0.28 + (r - 1.5) * 0.09, 1.67]); return l;
}
/** Gravuren am Pult: [Text, x, v, Breite], Höhe ein Achtel der Breite */
export const SCHILDER = [...['TREIBSTOFF', 'SCHUB', 'HITZE', 'LUFT'].map((t, i) => [t, -0.569, 0.254 + i * 0.032, 0.09]), ...['KONRAD', 'GELANDET', 'TRIEBWERK', 'LAST'].map((t, i) => [t, 0.43, 0.254 + i * 0.032, 0.066]), ...['ROUTE', 'LUFT', 'HITZE', 'TANK LEER'].map((t, i) => [t, 0.6, 0.254 + i * 0.032, 0.066]), ['STUFE', 0.53, 0.393, 0.066]];
