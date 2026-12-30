# Modelle aus Blender

Jedes Modell hat ein eigenes Skript: Raketenteile in `raketen/`, Basen, Orbitalstation und Satellit in `bauten/`, Menschen und Pilotensitz in `besatzung/`, Raum und Armaturen des Cockpits in `cockpit/`, Himmelskörper in `planeten/`, das Raumfahrtzentrum samt Fahrzeugen und Pflanzen in `gelaende/`, Proben und Fundstücke in `funde/`. Es baut das Modell vollständig auf, wickelt es ab, bäckt die Karten und schreibt:

- `build/models/<id>.glb`: das fertige Modell fürs Spiel
- `build/models/models.json`: Verzeichnis mit Dreiecken, Karten, Werkstoffklassen und ersetzter Zeichnung
- `assets/blender/<id>.blend`: zum Ansehen. Die Sammlung „Aufbau (Modifier offen)“ enthält die Einzelteile mit lebendem Modifier-Stapel
- `assets/blender/karten/`: Zwischenstand der Karten, nicht im Repository

## Ausführen

Benötigt wird Blender 4.2 oder neuer von [blender.org](https://www.blender.org/download/). Fassungen aus Linux-Paketquellen haben oft keine Draco-Bibliothek. Das Skript warnt dann und schreibt unkomprimiert.

**Alles auf einmal**, mit Node.js:

```bash
BLENDER="/Applications/Blender.app/Contents/MacOS/Blender" npm run modelle
```

Nur einzelne Teile, oder nur die Form ohne Backen:

```bash
npm run modelle -- tl8 spatz
```

```bash
npm run modelle -- --schnell --ziel /tmp/probe --ohne-blend
```

**Ein Skript auf der Kommandozeile:**

```bash
blender --background --python assets/blender/raketen/tl8.py -- --ziel build/models
```

**In Blender:** Reiter „Scripting“, „Öffnen“, Skript aus `raketen/`, `bauten/`, `besatzung/`, `cockpit/`, `planeten/`, `gelaende/` oder `funde/` wählen, ausführen. Achtung: Die offene Szene wird dabei geleert.

| Schalter | Wirkung |
|---|---|
| `--schnell` | nur Form und Abwicklung, keine Karten |
| `--ziel <ordner>` | anderer Ausgabeordner |
| `--ohne-blend` | keine `.blend` schreiben |
| `--netz` | nur bei Himmelskörpern: Karten vom letzten Lauf behalten, nur die Netze neu bauen |

Blender auf Kommandozeile bäckt mit dem Prozessor. Ein Bauteil braucht je nach Größe wenige Sekunden bis gut zwei Minuten, eine Figur etwa fünf, ein Himmelskörper ein bis zwei.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `stil.json` | Palette, Werkstoffklassen und Maße, erzeugt aus `js/core/tokens.js`, `js/data/parts.js`, `js/data/bauten.js`, `js/data/figuren.js`, `js/data/kabine.js` und `js/data/gelaende.js` mit `npm run stil` |
| `planets.json` | je Himmelskörper Startwert, Oktaven, Farbrampe, Zonen und Merkmale, erzeugt aus `js/data/bodies.js` und `js/render/skygl.js` mit `npm run stil` |
| `werk.py` | Werkbank: Formen, Modifier, Nähte, Packen, Backen, Prüfen, Export |
| `muster.py` | wiederkehrende Baugruppen: Bleche, Nieten, Klappe, Leitung, Fenster, Schilder, Goldfolie, dazu Bauteilreihen in mehreren Größen wie Tank, Trennring, Spitze, Hitzeschild, Landebein, Triebwerk, Verkleidung, Traggestell |
| `raketen/*.py` | je ein Modell. `<id>_leer` und `gestell` sind abgeladene Nutzlasten, `huelle<Breite>x<Höhe>` die Verkleidungen um Triebwerke, unter denen noch eine Stufe hängt |
| `bauwerk.py` | Werkzeugkasten für Gebäude: rechnet in den Koordinaten der Zeichnung (x von links, y von oben), dazu Tiefe in Metern. Raumhülle, aufgeschnittene Kuppel, Glaskuppel, Kiste, Pult, Schirm, Labor, Beete, Raffinerie, Stationsmodul |
| `bauten/*.py` | je ein Gebäude, Verbindungsstück oder Stationsteil. `<id>_unten` ist die Fassung unter Tage |
| `figur.py` | Werkzeugkasten für Menschen: Glieder mit Stofffalten, Kopf und Frisuren in den Koordinaten des Porträts, Hände, Skelett, Bewegungen |
| `besatzung/*.py` | Raumanzug, Bewohner, Bordanzug mit offenem Helm, Pilotensitz |
| `kabine.py` | Werkzeugkasten fürs Cockpit: rechnet in den Achsen der Spielszene. Wände aus einzelnen Tafeln, aufgesetzte Tafeln mit Schlitzen, Holme, Rahmen, Rohre, Polster, Handschuh, Hebel |
| `cockpit/*.py` | Raum in sechs Teilen, Einbauten, Pulte, Sitz, Hebel, je eine Meldelampe und ein Kippschalter, Gondeln vor dem Fenster |
| `gelaende.py` | Werkzeugkasten fürs Raumfahrtzentrum: Häuser aus Wandtafeln, Fensterreihen, Gitter, Wappen, Schüssel, Kugeltank, Gestein. Koordinaten wie in der Zeichnung, 1 Einheit = 1 m, y nach unten |
| `gelaende/*.py` | Gebäude, Startturm, Platte, Lampen, Tanks, Fahrzeuge, Pflanzen. Seiten, die nie jemand sieht, sind offen und sparen Karte |
| `funde/*.py` | `probe_<Form>` in zwei einfärbbaren Knoten `_farbe1` und `_farbe2`, `fund_<Form>` je Fundstück. Halbmesser 1 wie in der Zeichnung |
| `planet.py` | Werkbank für Himmelskörper: Rauschen, Höhe, Farbe, Abwicklung, drei Stufen, Wolkenschale, Ringe |
| `planeten/*.py` | je ein Himmelskörper |

Reihenfolge je Bauteil:

1. Einzelteile mit Modifiern: Fase, Rundung, Hülle, Reihe, Spiegel.
2. Stapel anwenden, doppelte Ecken zusammenlegen, Kanten über 38 Grad hart, Rest weich, dann „Weighted Normal“.
3. Nähte an Körperkanten und auf der Rückseite, Abwicklung, überall 200 Bildpunkte je Meter, bei Gebäuden 100, im Raumfahrtzentrum nach `js/data/gelaende.js`, bei Menschen 460, im Cockpit 400 für den Raum und 700 für alles in Griffnähe. Der eigene Packer legt Inseln auch in die Lücken anderer.
4. Feines Netz mit Blechen, Nieten, Schrift und Lamellen bauen. Mit Käfig auf das grobe Netz backen: Normalen, Farbe, Verdeckung.
5. Prüfen: keine Vielecke, keine doppelt belegten Bildpunkte.
6. Export als `.glb` mit Draco.

## Cockpit

- **Ursprung** aller Modelle ist das Auge des Piloten: x rechts, y oben, -z voraus, wie in `js/ego/cockpit-scene.js`. Jedes `.glb` kommt unverschoben in die Szene.
- **Bewegliche Knoten:** `luke_rad` (dreht um z), `pult_knopf` (y ist der Druckweg), `schubhebel_hebel` und `steuerknueppel_hebel` (Drehpunkt am Fuß der Stange, der Handschuh hängt als Kind daran).
- **Einmal gebaut, oft gesetzt:** `meldelampe` und `kippschalter`. Die Plätze stehen in `js/data/kabine.js`, im Skript kommen sie aus `lampenplaetze()`.
- **Farben** sind Produkte zweier Palettenfarben. So färbt das Spiel seine Tafeln: gemaltes Bild mal Werkstofffarbe.
- **Wände** gibt es nur von innen. Verdeckung wird mit dem ganzen Raum drumherum gebacken (`raumschatten()`).
- **Schrift** der Gravuren ist B612 wie im Spiel, `schrift/B612-Bold.ttf`.

## Figuren

- **Skelett:** `huefte`, `rumpf`, `kopf`, `augen`, dazu je Seite (`_l`, `_r`) `oberarm`, `unterarm`, `schenkel`, `wade`, `fuss`. Im `.glb` haben alle Gelenke in Ruhe die Drehung 0. Drehen um X schwingt ein Glied: negativ nach vorn, positiv nach hinten. Die Figur schaut nach +Z.
- **Bewegungen:** Die erste heißt immer `ruhe`. Winkel und Takt stammen aus den Zeichenfunktionen des Spiels.
- **Farben:** Haut, Haare und Streifen in der Berufsfarbe sind in Papierweiß gebacken und eigene Knoten (`_haut`, `_haar0` bis `_haar5`, `_braue0` bis `_braue2`, `_bart1`, `_bart2`, `_farbe`). `Modelle.figur()` färbt sie und blendet passend zu `person.face` ein und aus. So genügt eine Datei für alle Gesichter.
- **Cockpit:** `js/ego/crew.js` kann die Knochen `kopf`, `augen`, `oberarm_*` und `unterarm_*` des Bordanzugs auch einzeln stellen, statt Bewegungen abzuspielen. `fenster` und `spieler` drehen den Kopf wie auf dem Platz vorn rechts.

## Himmelskörper

1. Ikosaeder in 327.680 Dreiecke unterteilen, Höhe je Ecke aus Rauschen über die Raumrichtung rechnen. Die Formeln sind dieselben wie in `js/ego/planet.js`, darum bleiben Kontinente, Krater und Bänder an ihrem Ort.
2. Modifier „Displace“ um die Höhe (höchstens 1,2 Prozent des Halbmessers), dann „Decimate“ auf drei Stufen. Flache Meere bekommen dabei große Dreiecke, Kraterränder kleine.
3. Netz entlang von zwölf Würfelkanten schneiden und in zwei Streifen abwickeln. Bildpunkte liegen in gleichen Winkeln, kein Pol wird gestaucht.
4. Karten rechnen, vier Stützstellen je Bildpunkt: Höhe, Farbe, Normalen, dazu Verdeckung (Rot) und Rauheit (Grün) in einer Karte. Wasser ist glatter als Land. Die Farbkarte hat 256 Farben, der mittlere Fehler liegt unter einer von 255 Stufen.
5. Export als eine Datei mit `<id>_LOD0`, `_LOD1`, `_LOD2`, bei der Erde `erde_wolken`, bei Saturn `saturn_ring`. Radius 1, Pol oben, das Spiel bringt die Größe mit.

- **Gleiches Licht auf allen Stufen:** Die Eckennormalen zeigen genau vom Mittelpunkt weg, das ganze Relief steht in der Normalkarte. Alle Stufen teilen sich Karten und Abwicklung, beim Wechsel ändert sich nur der Umriss.
- **Gasriesen** haben keinen Boden: glatte Kugeln ohne Normalkarte.
- **Nicht gebacken** sind Luftsaum, Dunst am Rand, Stadtlichter und der Schatten auf den Ringen. Sie hängen von Blick und Sonne ab und bleiben Shader (`Modelle.planet()` setzt sie ein).
- **Die Sonne** ist Licht und hat kein Modell.

## Abweichungen von der Vorgabe

- **Fasen:** 0,05 m passt nur zu großen Kanten. An dünnen Ringen und Klappen sind es 0,004 bis 0,03 m. Das feine Netz hat 2 bis 3 Segmente, das grobe dort nur eines, wo der Unterschied unter drei Bildpunkten liegt.
- **Rundung (Subdivision):** nur an Kugeltanks und Landeteller. Zylinder und Glocken sind Drehkörper mit genug Segmenten und brauchen sie nicht.
- **Farbe** ist gebacken, weil Schrift, Wappen und Streifen sonst eigene Netze bräuchten. Es kommen nur Palettenfarben und Mischungen zweier Palettenfarben vor, wie im Spiel.
- **Rauheit und Metall** sind keine Karten, sondern feste Werte je Klasse aus `KLASSE`.

## Neues Bauteil

Vorhandenes Skript kopieren, Kennung aus `js/data/parts.js`, `js/data/bauten.js` oder `js/data/figuren.js` eintragen, Maße in Rasterzellen (1 Zelle = 0,5 m) angeben. Ursprung ist unten in der Mitte, bei Anbauteilen unten an der Befestigung. Danach `npm test` und den Vergleich in `modelle.html` ansehen.

Schrift: Michroma, SIL Open Font License, siehe `schrift/`.
