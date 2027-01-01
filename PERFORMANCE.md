# Leistung

Messung, Baseline, Optimierungen und was verworfen wurde. Regel: erst messen, dann ändern, dann beweisen, dass das Bild gleich geblieben ist.

## Womit gemessen wird

| Werkzeug | Zweck |
| --- | --- |
| `?messung` an die Adresse hängen | Anzeige im Spiel, auf jedem Gerät: Bildrate, Bildzeit und Rechenzeit (p50/p95), Zeit der Grafikkarte (wo der Browser sie nennt), Zeichenaufrufe, Dreiecke, Netze und Texturen, Speicher, Aufräumpausen. In der Konsole liefert `messung.bericht()` die Tabelle gegen das Budget. Antippen kopiert die Zahlen. |
| `node tools/messen.mjs` | misst alle Ansichten eines beliebigen Stands (`--stand <commit>`) mit demselben Messgerät. `--profil` nennt die teuersten Funktionen, `--zaehlen` zählt Zeichenbefehle und übermalte Fläche. |
| `node tools/bildbeweis.mjs --gegen <commit>` | malt jede Ansicht in beiden Ständen mit fester Saat und Uhr und vergleicht Bildpunkt für Bildpunkt, ohne Toleranz. Derselbe Stand gegen sich selbst ergibt 0 abweichende Punkte. |
| `node tools/dauerlauf.mjs` | wandert minutenlang durch alle Räume und misst Speicher, Knoten und Horcher nach erzwungenem Aufräumen, danach 50 Wechsel zwischen Außensicht und Cockpit. |

Budget je Bild: 16,7 ms gesamt, davon höchstens 5 ms Rechenzeit, im Cockpit unter 100 Zeichenaufrufe (`BUDGET` in `js/messung.js`).

**Was diese Zahlen sagen und was nicht.** Gemessen wurde in einer Umgebung ohne Grafikkarte: 4 Prozessorkerne, Chromium mit SwiftShader, 1280 × 720, Grafik „hoch“. Dort malt der Prozessor auch alles, was sonst die Grafikkarte malt. Bildraten und Grafikkartenzeiten sind deshalb kein Maß für echte Geräte. Vergleichbar und aussagekräftig sind Rechenzeit, Zeichenaufrufe, übermalte Fläche, Speicher und Aufräumpausen, jeweils vorher gegen nachher auf derselben Maschine. Ob 60 Bilder je Sekunde auf einem bestimmten Gerät stehen, zeigt dort `?messung`.

`stats-gl` ist nicht dabei, weil das Spiel ohne Fremdpakete auskommt. Das Messgerät fragt dieselbe Quelle (`EXT_disjoint_timer_query_webgl2`). Statt des Leistungsreiters der Entwicklerwerkzeuge von Hand lesen die Werkzeuge dessen Datenquellen aus: Ablaufspur, Stichprobenprofil und Speicherprofil.

## Baseline (Commit `678311e`)

| Ansicht | Bilder/s ohne Grafikkarte | Rechenzeit p50 / p95 ms | Zeichenaufrufe | Abfall KB je Bild |
| --- | ---: | ---: | ---: | ---: |
| Raumfahrtzentrum, Nacht | 9,8 | 22,3 / 33,2 | 9 | 124 |
| Raumfahrtzentrum, Mittag | 9,1 | 18,4 / 24,5 | 9 | 103 |
| Raumfahrtzentrum, Abend | 8,5 | 24,0 / 33,7 | 9 | 117 |
| Montagehalle | 60 | 0,2 / 1,0 | 0 | 5 |
| Labor, Aufträge, Museum, Quartier | 60 | 0,2 / 0,3 | 0 | 2 |
| Basis | 26,7 | 7,9 / 13,6 | 8 | 63 |
| Kontrollzentrum | 60 | 0,2 / 2,6 | 0 | 8 |
| Sonnensystem | 60 | 0,2 / 2,5 | 0 | 9 |
| Startrampe | 7,1 | 26,8 / 38,0 | 9 | 256 |
| Aufstieg | 7,1 | 28,6 / 38,9 | 9 | 278 |
| Flug, auf dem Mond | 7,0 | 15,7 / 22,2 | 8 | 316 |
| Flug, Umlaufbahn | 12,3 | 8,7 / 40,9 | 9 | 59 |
| Karte | 59,9 | 0,8 / 6,4 | 0 | 36 |
| Cockpit, Umlaufbahn | 1,5 | 16,4 / 22,5 | 71, mit Schatten 112 | 303 |
| Cockpit, auf dem Mond | 1,4 | 15,9 / 35,8 | 72, mit Schatten 113 | 216 |
| Titelbild | 9,6 | 16,5 / 51,0 | 8 | 159 |

Cockpit: 61 Netze, 86 Texturen, 99 779 Dreiecke. Speicher im Dauerlauf: 17,3 MB nach einer Minute, 18,8 MB nach fünf Minuten (+9 %), dabei wuchsen die Seitenknoten von 1 617 auf 10 517 und die Ereignishorcher von 169 auf 1 290. 40 Wechsel zwischen Außensicht und Cockpit: Netze, Texturen und Programme unverändert (54 / 78 / 37), die vollen 50 prüft `tests/browser/kontext.spec.js`.

### Die fünf teuersten Stellen

| | Was | Wie teuer | Diagnose |
| --- | --- | --- | --- |
| 1 | 2D-Flächen über das ganze Fenster: Raumfahrtzentrum, Rampe, Titel | 18 bis 27 ms je Bild, sichtbar im Profil als `texImage2D`, weil die Leinwand erst beim Übergeben an den Filmdurchgang wirklich gemalt wird | Wetterspuren (7,7 ms), Wiese, Häuser, Hügel und Schichten entstehen in jedem Bild neu, obwohl sich nur Antennen, Lampen und Leute regen |
| 2 | Mondbasis: Himmel und Erdreich | 3,8 von 8,2 ms | Ein fertiges Bild wird in jedem Bild ganz kopiert, obwohl sich nur die Module in der Mitte bewegen |
| 3 | Cockpit: Schattendurchgang und Bildschirme | 41 zusätzliche Aufrufe zehnmal je Sekunde; `texSubImage2D` 8 bis 9 ms je Bild | Der Schatten wird auch dann neu gerechnet, wenn Sonne und Hebel stillstehen, und jedes Teil der Kabine zählt einzeln. Die Schirme werden neu übertragen, auch wenn dieselben Zahlen darauf stehen |
| 4 | Speicherabfall | 60 bis 410 KB je Bild, eine Aufräumpause etwa jede Sekunde, meist 1 bis 2 ms, einzelne bis 16 ms | Geländelinie aus tausend kleinen Listen, Teilchen, Farbtexte, Zwischenobjekte je Sprite |
| 5 | Lageinstrument im Flug | 0,2 bis 0,5 ms je Bild | fragt in jedem Bild die Breite ab und erzwingt so einen Seitenumbruch, malt das unveränderte Zifferblatt jedes Mal mit 36 Einzelstrichen |

Dazu kam ein Leck: Vorschaubilder, die noch auf ein Modell warten, hielten ganze verlassene Räume fest.
