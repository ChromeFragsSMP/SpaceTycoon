# Modelle aus Blender

Jedes Modell hat ein eigenes Skript: Raketenteile in `raketen/`, Basen, Orbitalstation und Satellit in `bauten/`, Menschen und Pilotensitz in `besatzung/`. Es baut das Modell vollständig auf, wickelt es ab, bäckt die Karten und schreibt:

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

**In Blender:** Reiter „Scripting“, „Öffnen“, Skript aus `raketen/`, `bauten/` oder `besatzung/` wählen, ausführen. Achtung: Die offene Szene wird dabei geleert.

| Schalter | Wirkung |
|---|---|
| `--schnell` | nur Form und Abwicklung, keine Karten |
| `--ziel <ordner>` | anderer Ausgabeordner |
| `--ohne-blend` | keine `.blend` schreiben |

Blender auf Kommandozeile bäckt mit dem Prozessor. Ein Bauteil braucht je nach Größe wenige Sekunden bis gut zwei Minuten, eine Figur etwa fünf.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `stil.json` | Palette, Werkstoffklassen und Maße, erzeugt aus `js/core/tokens.js`, `js/data/parts.js`, `js/data/bauten.js` und `js/data/figuren.js` mit `npm run stil` |
| `werk.py` | Werkbank: Formen, Modifier, Nähte, Packen, Backen, Prüfen, Export |
| `muster.py` | wiederkehrende Baugruppen: Bleche, Nieten, Klappe, Leitung, Fenster, Schilder, Goldfolie, dazu Bauteilreihen in mehreren Größen wie Tank, Trennring, Spitze, Hitzeschild, Landebein, Triebwerk, Verkleidung, Traggestell |
| `raketen/*.py` | je ein Modell. `<id>_leer` und `gestell` sind abgeladene Nutzlasten, `huelle<Breite>x<Höhe>` die Verkleidungen um Triebwerke, unter denen noch eine Stufe hängt |
| `bauwerk.py` | Werkzeugkasten für Gebäude: rechnet in den Koordinaten der Zeichnung (x von links, y von oben), dazu Tiefe in Metern. Raumhülle, aufgeschnittene Kuppel, Glaskuppel, Kiste, Pult, Schirm, Labor, Beete, Raffinerie, Stationsmodul |
| `bauten/*.py` | je ein Gebäude, Verbindungsstück oder Stationsteil. `<id>_unten` ist die Fassung unter Tage |
| `figur.py` | Werkzeugkasten für Menschen: Glieder mit Stofffalten, Kopf und Frisuren in den Koordinaten des Porträts, Hände, Skelett, Bewegungen |
| `besatzung/*.py` | Raumanzug, Bewohner, Bordanzug mit offenem Helm, Pilotensitz |

Reihenfolge je Bauteil:

1. Einzelteile mit Modifiern: Fase, Rundung, Hülle, Reihe, Spiegel.
2. Stapel anwenden, doppelte Ecken zusammenlegen, Kanten über 38 Grad hart, Rest weich, dann „Weighted Normal“.
3. Nähte an Körperkanten und auf der Rückseite, Abwicklung, überall 200 Bildpunkte je Meter, bei Gebäuden 100, bei Menschen 460. Der eigene Packer legt Inseln auch in die Lücken anderer.
4. Feines Netz mit Blechen, Nieten, Schrift und Lamellen bauen. Mit Käfig auf das grobe Netz backen: Normalen, Farbe, Verdeckung.
5. Prüfen: keine Vielecke, keine doppelt belegten Bildpunkte.
6. Export als `.glb` mit Draco.

## Figuren

- **Skelett:** `huefte`, `rumpf`, `kopf`, `augen`, dazu je Seite (`_l`, `_r`) `oberarm`, `unterarm`, `schenkel`, `wade`, `fuss`. Im `.glb` haben alle Gelenke in Ruhe die Drehung 0. Drehen um X schwingt ein Glied: negativ nach vorn, positiv nach hinten. Die Figur schaut nach +Z.
- **Bewegungen:** Die erste heißt immer `ruhe`. Winkel und Takt stammen aus den Zeichenfunktionen des Spiels.
- **Farben:** Haut, Haare und Streifen in der Berufsfarbe sind in Papierweiß gebacken und eigene Knoten (`_haut`, `_haar0` bis `_haar5`, `_braue0` bis `_braue2`, `_bart1`, `_bart2`, `_farbe`). `Modelle.figur()` färbt sie und blendet passend zu `person.face` ein und aus. So genügt eine Datei für alle Gesichter.
- **Cockpit:** `js/ego/crew.js` kann die Knochen `kopf`, `augen`, `oberarm_*` und `unterarm_*` des Bordanzugs auch einzeln stellen, statt Bewegungen abzuspielen. `fenster` und `spieler` drehen den Kopf wie auf dem Platz vorn rechts.

## Abweichungen von der Vorgabe

- **Fasen:** 0,05 m passt nur zu großen Kanten. An dünnen Ringen und Klappen sind es 0,004 bis 0,03 m. Das feine Netz hat 2 bis 3 Segmente, das grobe dort nur eines, wo der Unterschied unter drei Bildpunkten liegt.
- **Rundung (Subdivision):** nur an Kugeltanks und Landeteller. Zylinder und Glocken sind Drehkörper mit genug Segmenten und brauchen sie nicht.
- **Farbe** ist gebacken, weil Schrift, Wappen und Streifen sonst eigene Netze bräuchten. Es kommen nur Palettenfarben und Mischungen zweier Palettenfarben vor, wie im Spiel.
- **Rauheit und Metall** sind keine Karten, sondern feste Werte je Klasse aus `KLASSE`.

## Neues Bauteil

Vorhandenes Skript kopieren, Kennung aus `js/data/parts.js`, `js/data/bauten.js` oder `js/data/figuren.js` eintragen, Maße in Rasterzellen (1 Zelle = 0,5 m) angeben. Ursprung ist unten in der Mitte, bei Anbauteilen unten an der Befestigung. Danach `npm test` und den Vergleich in `modelle.html` ansehen.

Schrift: Michroma, SIL Open Font License, siehe `schrift/`.
