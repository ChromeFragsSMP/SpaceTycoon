# Space Tycoon

Ein Raumfahrt-Tycoon für den Browser. Raketen aus Einzelteilen bauen, in den Weltraum fliegen, auf dem Mond, dem Mars und vierzehn weiteren Welten landen, dort Proben einsammeln und heil zurückkommen. Mit dem Verdienten entstehen Basen, Orbitalstationen und noch größere Raketen.

**Spielen: https://chromefragssmp.github.io/SpaceTycoon/**

Läuft auf Rechner, Tablet und Telefon. Keine Installation, keine Pflicht zur Anmeldung: Der Spielstand liegt im eigenen Browser. Ist ein Firebase-Projekt eingetragen, geht er mit einem Konto auf jedem Gerät weiter, siehe [docs/konten.md](docs/konten.md).

![Raumfahrtzentrum](docs/zentrum.jpg)

| Montagehalle | Landung auf dem Mond |
| --- | --- |
| ![Montagehalle](docs/halle.jpg) | ![Mond](docs/mond.jpg) |

| Bahnkarte | Mondbasis im Querschnitt |
| --- | --- |
| ![Bahnkarte](docs/karte.jpg) | ![Basis](docs/basis.jpg) |

## Worum es geht

1. **Bauen.** In der Montagehalle hängen 51 Bauteile bereit: Kapseln, Tanks, Triebwerke, Booster, Landebeine, Hitzeschilde, Rover, Satelliten. Ein angetipptes Teil liegt in der Hand, Plus-Knöpfe zeigen, wo es hinpasst. „KONRAD baut“ entwirft zu Ziel, Besatzung und Fracht (auch drei Personen samt Station) eine Rakete aus den erforschten Teilen und fliegt sie zur Probe, danach lässt sich alles ändern. „Probeflug rechnen“ prüft auch eigene Raketen. Wer es eilig hat, nimmt einen der sieben fertigen Entwürfe.
2. **Fliegen.** Selbst am Steuer oder mit KONRAD, dem Bordrechner mit Melone und Fliege. Er beherrscht Start, Umlaufbahn, Reisen zu anderen Planeten, Landung und Heimweg. Eingreifen ist jederzeit erlaubt.
   Auf der Rampe nennt man ihm ein Ziel: Planet, Mond, eigene Basis oder Station. Er sucht den passenden Starttag, wartet bis dahin am Boden und setzt neben der Basis auf oder legt an der Station an. Er fliegt die Strecke erst zur Probe und sagt, ob der Treibstoff für hin und zurück reicht, dann startet, reist und landet er. Danach schaltet er sich ab, den Heimweg beginnt erst „Zurückfliegen“.
3. **Landen und aussteigen.** Zu Fuß, mit Düsenrucksack oder im Rover Proben sammeln, Flaggen setzen, Fundstücke suchen.
4. **Zurückkommen.** Proben zählen erst, wenn sie auf der Erde sind. Dort bringen sie Geld, Forschungspunkte und einen Platz im Museum.
5. **Ausbauen.** Eine Basis wächst unter der Oberfläche in die Tiefe: Wohnraum, Treibhaus, Mine, Schmelze, Treibstoffwerk, Reaktor. Sie liefert Treibstoff, Material und eigene Proben.

## Der Anfang

- KONRAD nennt im Raumfahrtzentrum immer die nächste Etappe und den passenden Entwurf.
- Der „Hüpfer“ kommt bis an den Rand des Weltraums, der „Kiebitz“ in die Umlaufbahn, der „Postbote“ bringt Satelliten hinauf und kommt bis zum Mond, der „Mondfalke“ landet dort und kehrt zurück.
- Satelliten verdienen jeden Tag Geld und kartieren den Himmelskörper unter ihnen. Fertige Karten verraten, wo etwas Merkwürdiges liegt.
- Die Belegschaft bekommt Gehalt, je Person 0,01 Mio. € am Tag, bei „Schwer“ das Doppelte. Wer einen Auftrag zurückgibt oder verfallen lässt, zahlt ein Zehntel der Belohnung. Sinkt die Kasse auf 6 Mio. €, werden Gehälter gestundet. Alle Stellschrauben stehen in `js/data/wirtschaft.js`, die Sandbox bleibt davon frei.
- Im Labor führt die gelbe Umrandung zur nächsten nützlichen Technik.

## Landegebiet wählen

Nach dem Reiseziel fragt KONRAD, wo er landen soll, etwa an der Polkappe oder am Olympus Mons auf dem Mars. Wer keinen Wunsch hat, lässt ihn aussuchen. Dieselbe Wahl gibt es in der Umlaufbahn unter „Landegebiet wählen“. Ohne Luft setzt er auf wenige Meter genau auf, mit Luft meist auf einige hundert Meter.

## Schwierigkeit

Ein neues Spiel fragt nach der Stufe. In den Einstellungen lässt sie sich jederzeit wechseln: Angebote werden umgerechnet, angenommene Aufträge behalten ihren Preis. Forschungspunkte sind überall gleich, Lieferungen an Basen auch.

| | Leicht | Mittel | Schwer |
|---|---|---|---|
| Etappen und Aufträge rund um die Erde | 100 % | 100 % | 80 % |
| Etappen ab „Kurs Mond“, Aufträge jenseits der Erde | 100 % | 60 % | 45 % |
| Einnahmen der Satelliten | 100 % | 100 % | 50 % |
| Gehalt je Person und Tag | 0,01 Mio. € | 0,01 Mio. € | 0,02 Mio. € |
| Startgeld | 26 Mio. € | 26 Mio. € | 20 Mio. € |

Spielstände aus der Zeit davor laufen als „Leicht“ weiter, also wie bisher. Die Zahlen stehen als `GRADE` in `js/data/wirtschaft.js`.

## Wiederkommen

- **Abwesenheit:** Satelliten, Stationen und Basen verdienen weiter, solange das Spiel zu ist oder im Hintergrund liegt, ab einer Minute und für höchstens acht Stunden. Eine Stunde zählt wie 7,5 Tage Betrieb. Der Kalender steht still, es verfällt nichts.
- **Ausbaustufen:** Ab 5, 15, 40 und 100 fertigen Modulen einer Sorte, über alle Basen gezählt, leistet jedes das Doppelte. Der Verbrauch bleibt gleich.
- **Als Nächstes:** Die Basis zeigt das nächste gesperrte Gebäude als Schattenriss, samt Forschung und Fortschritt.
- **Neugründung:** Im Auftragsbüro lässt sich die Agentur freiwillig neu gründen. Dafür gibt es Ansehen, je Punkt fünf Prozent auf alle Einnahmen, auf Dauer. Was man gewinnt und was man aufgibt, steht vorher da.

Alle Zahlen dazu stehen in `js/data/anreize.js`.

## Sandbox

Auf dem Titelbild wartet neben dem normalen Spiel die Sandbox: Alles ist erforscht, das Geld geht nie aus. Gewonnen hat, wer alle 35 Erfolge schafft, also 16 Etappen und 19 Orden, in beliebiger Reihenfolge. Beide Spiele haben getrennte Spielstände.

## Steuerung

Auf dem Telefon liegen alle Funktionen als Knöpfe auf dem Bildschirm.

| Im Flug | Taste |
| --- | --- |
| Drehen | A und D, Pfeil links und rechts |
| Schub | W und S, Pfeil hoch und runter |
| Voller Schub, Schub aus | E, Q |
| Zünden und Stufe trennen | Leertaste |
| Ausrichten: vorwärts, rückwärts, halten, nach oben | 1, 2, 3, 4 |
| Landebeine, Fallschirm, Messen | L, P, T |
| Aussteigen, umgekipptes Schiff aufrichten | F, H |
| Karte, Bordrechner | M, K |
| Cockpit betreten und verlassen | Tabulator |
| Zeitraffer langsamer, schneller, anhalten | Komma, Punkt, 0 |

| Im Cockpit | Taste |
| --- | --- |
| Autopilot an und aus | A oder Klick auf die Karte |
| Drehen, Schub | Pfeiltasten |
| Zünden und Stufe trennen | Leertaste oder roter Knopf |
| Umsehen, heranholen | Maus ziehen, Mausrad |
| Maus einfangen | Doppelklick |
| Bildrate anzeigen | F2 oder `?debug` in der Adresse |

| Im Cockpit | Tablet |
| --- | --- |
| Umsehen, heranholen | Wischen, mit zwei Fingern aufziehen |
| Blick nach vorn | Doppeltipp |
| Drehen, Fluglage | Tasten links unten |
| Schub | Hebel rechts unten |
| Autopilot, Zünden | Tippen auf die Karte im Pult, roter Knopf oder untere Leiste |

Das Cockpit braucht ein Tablet oder einen Computer, WebGL 2 und mindestens eine Person an Bord. Auf Telefonen bleibt es bei der Außenansicht.

| Zu Fuß | Taste |
| --- | --- |
| Gehen | A und D |
| Springen, Düsen halten | Leertaste |
| Aufheben, ein- und aussteigen | E, F |
| Flagge hissen, Rover besteigen, Beutel leeren | G, R, B |

Auf der Karte setzt ein Klick auf die eigene Bahn ein Manöver. An den Griffen zieht man die Bahn größer, kleiner oder schiefer, „Manöver ausführen“ überlässt KONRAD die Zündung.

## Der Himmel

Das Sonnensystem ist etwa im Maßstab 1:20 nachgebaut, damit eine Reise Minuten statt Jahre dauert. Schwerkraft und Lufthülle stammen von den Vorbildern: Merkur, Venus, Mond, Mars mit Phobos und Deimos, Ceres, die Monde von Jupiter, Saturn, Uranus und Neptun, und Pluto, der hier selbstverständlich dazugehört. Bahnen folgen den Keplerschen Gesetzen, Stufen, Luftwiderstand, Hitze und Schwerpunkt werden gerechnet.

## Veröffentlichen mit GitHub Pages

Das Spiel besteht nur aus statischen Dateien und braucht keinen Bauvorgang.

1. Im Repository **Settings → Pages** öffnen.
2. Unter **Build and deployment** als Quelle **Deploy from a branch** wählen.
3. Zweig **main**, Ordner **/ (root)**, dann **Save**.

Nach ein bis zwei Minuten ist die Adresse oben erreichbar. Jeder weitere Push auf `main` aktualisiert sie.

## Entwicklung

```bash
npm start
```

startet einen kleinen Webserver auf http://localhost:8080. Jeder andere statische Server tut es auch, nur ein Doppelklick auf `index.html` genügt nicht, weil Browser Module nicht aus Dateien laden.

```bash
npm test
```

prüft erst Bahnmechanik, Autopilot und Spielregeln, dann das ganze Spiel im Browser: Unter anderem fliegt KONRAD dabei zum Mond und zurück, ein Zufallsspieler drückt wahllos Knöpfe, und jede Ansicht wird mit einem Vergleichsbild verglichen. Dafür braucht es einmalig `npm install` und `npx playwright install chromium`. Näheres in [tests/README.md](tests/README.md), gefundene Fehler in [BUGS.md](BUGS.md).

Wie flüssig es läuft, zeigt `?messung` an der Adresse: Bildrate, Rechenzeit, Zeichenaufrufe und Speicher, auf jedem Gerät. Messwerte, Optimierungen und die Werkzeuge dazu stehen in [PERFORMANCE.md](PERFORMANCE.md).

| Ordner | Inhalt |
| --- | --- |
| `js/core` | Hilfen, Klang und `tokens.js` mit allen Farben und Maßen |
| `js/data` | Himmelskörper, Bauteile, Technikbaum, Module, Proben, Texte |
| `js/sim` | Raketenmodell, Flugphysik, Bahnen, Reiseplanung, Autopilot |
| `js/game` | Geld, Forschung, Aufträge, Basen, Außeneinsätze, Spielstand |
| `js/render` | Himmel, Gelände, Raketen, Karte, Gebäude, Figuren |
| `js/ui` | Räume und Bedienung |
| `js/konto` | Anmeldung und Abgleich der Spielstände |
| `assets/blender`, `build/models` | Bauskripte für Blender und die fertigen Modelle, siehe [docs/modelle-blender.md](docs/modelle-blender.md) |
| `build/spiel` | leichte Fassung der Modelle, die das Spiel lädt, erzeugt mit `python3 tools/spielfassung.py` |
| `js/ego` | Cockpit in 3D, eigene Ebene über der 2D-Ansicht |
| `tests` | automatische Prüfungen |

### Optik

Farben, Maße, Schrift und Licht regelt [style-guide.md](style-guide.md). Die Werte stehen an einer Stelle, in `js/core/tokens.js`. Nach einer Änderung dort schreibt `npm run tokens` die Datei `css/tokens.css` neu. `tests/stil.test.js` meldet jede Farbe, die an der Palette vorbei gesetzt wird. Vergleichsbilder, Silhouetten-Check und Dreiecksbudget stehen in [docs/modelle.md](docs/modelle.md).

- `js/render/material.js`: Aus jeder Bauteilzeichnung entstehen Karten für Farbe, Wölbung, Metall und Rauheit. Ein Shader legt Kratzer, Schmutz und Abplatzer darauf und beleuchtet sie nach Sonnenstand. Das Ergebnis wird gemerkt und nur bei neuem Lichteinfall neu gerechnet.
- `js/render/film.js`: Bloom, Lichtstrahlen, nasse Flächen und Farbgebung über dem fertigen Bild.
- Einstellung „Grafik“: *schön* zeigt alles, *mittel* lässt Lichtstrahlen und Nässe weg, *sparsam* zeichnet ohne Filmdurchgang. Wird das Bild zäh, schaltet das Spiel selbst zurück. Ohne WebGL läuft es mit einfacher Zeichnung.

### Cockpit

Das Cockpit rechnet nichts selbst. `bridge.js` liest in jedem Bild den Zustand des laufenden Flugs, und Knöpfe im Cockpit rufen dieselben Funktionen wie die 2D-Konsole. Es gibt nur einen Takt: `App.tick` in `js/main.js`.

| Datei | Aufgabe |
| --- | --- |
| `bridge.js` | Datenbrücke und Umschalter |
| `cockpit-scene.js` | Raum, Licht, Kamera, Nachbearbeitung, Auf- und Abbau |
| `starfield.js` | Sterne, Nebel, Sonne, Planeten, Lufthülle |
| `autopilot.js` | Lage der Kanzel, Kamerabewegung, Düsenschein, Staub |
| `crew.js` | Besatzung und ihre Beschäftigungen |
| `hud-display.js` | Bildschirme im Armaturenbrett und DOM-HUD |
| `textures.js` | gezeichnete Werkstoffe |
| `pace.js` | wann eine Qualitätsstufe wegfällt |

`js/ego/vendor/three.js` ist ein gekürztes Bündel von Three.js 0.188 (MIT) und wird erst beim ersten Betreten geladen. Welche Teile darin stecken, steht in `eintrag.txt`. Neu bauen: die Datei als `eintrag.js` neben ein installiertes `three` legen und `npx esbuild eintrag.js --bundle --minify --format=esm --outfile=three.js` ausführen. `vendor/draco` enthält den Draco-Decoder von Google (Apache-2.0) aus den Beispielen von Three.js.

Reines JavaScript ohne Bauschritt. Einzige fremde Bibliothek ist Three.js für das Cockpit. Alle Zeichnungen und Geräusche entstehen zur Laufzeit im Browser. Die Musik „Interstellar“ von QuentinGaming liegt in `musik/`, in den Einstellungen lässt sie sich gegen erzeugte Klänge tauschen. Die Schriften [B612](https://github.com/polarsys/b612) und [Michroma](https://github.com/googlefonts/Michroma-font) stehen unter der SIL Open Font License.
