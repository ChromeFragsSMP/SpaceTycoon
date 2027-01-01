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

## Phase 1: 2D-Leinwand

Vorher und nachher wurden direkt nacheinander auf derselben Maschine gemessen, je 6 Sekunden. Rechenzeit p50 / p95 in ms, Abfall in KB je Bild. „Keiner“ heißt: 0 abweichende Bildpunkte bei drei Zeitpunkten je Ansicht, geprüft mit `tools/bildbeweis.mjs`, ohne Toleranz und ohne Maske.

| Was | Gemessen an | Vorher | Nachher | Visueller Unterschied |
| --- | --- | ---: | ---: | --- |
| Beide Häuserreihen samt Wiese, Straße und Wetterspuren auf eigenen Ebenen, neu gemalt wird nur, was sich regt | Raumfahrtzentrum, Nacht | 20,4 / 28,1 | 11,2 / 14,6 | keiner |
| | Mittag | 18,4 / 24,5 | 8,3 / 10,4 | keiner |
| | Abend | 24,0 / 33,7 | 13,4 / 23,2 | keiner |
| In der Basis wird bei ruhigem Blick nur der Kasten um die Module neu gemalt | Basis | 6,6 / 14,6 | 4,2 / 10,2 | keiner |
| Landschaft des Titelbilds einmal gemalt, dann kopiert | Titel | 14,7 / 21,6 | 6,6 / 14,2 | keiner |
| Geländelinie in festen Zahlenfeldern, ein Umriss für alle Schichten, Wetterspuren nur in Spalten mit Gebäuden | Rampe, Nacht | 32,4 / 50,5 | 25,5 / 33,8 | keiner |
| | Rampe, Tag | 20,3 / 22,9 | 17,7 / 23,1 | keiner |
| | Aufstieg | 33,5 / 39,7 | 25,4 / 40,7 | keiner |
| | Flug, auf dem Mond | 16,8 / 22,8 | 14,4 / 16,7 | keiner |
| Dieselben festen Felder, dazu Teilchen aus einem Vorrat | Abfall Rampe, Nacht | 269 KB | 138 KB | keiner |
| | Abfall Mond | 363 KB | 145 KB | keiner |
| | Abfall Titel | 168 KB | 95 KB | keiner |
| Lageinstrument fragt die Breite nur nach Größenänderung ab und malt nur bei neuen Werten | Umlaufbahn | 5,5 / 7,3 | 5,1 / 6,6 | keiner |
| Wartende Vorschaubilder und geschlossene Fenster halten verlassene Räume nicht mehr fest (`atelier.js`, `dom.js`) | Seitenknoten nach 5 Minuten | 10 517 | 2 296 | keiner |

Der Gewinn liegt beim Malen. Die reine Rechenzeit, gemessen mit ins Leere laufenden Malbefehlen, war schon vorher niedrig und blieb gleich: im Mittel 0,1 ms (Karte), 2,0 ms (Basis) und 3,0 bis 3,6 ms (Zentrum, Rampe, Flug, Titel). Auf Geräten mit Grafikkarte übernimmt sie das Malen, dort zählt vor allem dieser Wert gegen das Budget von 5 ms.

## Phase 2: Cockpit

Aufrufe stehen für das teuerste Bild, also mit Schattendurchgang. Die Baseline kannte nur Flüge zu einer Person. Mit voller Mannschaft lag das Cockpit auf `main` weit über dem Budget, darum kam die Ansicht `cockpit-mannschaft` (fünf an Bord) hinzu.

| Was | Gemessen an | Vorher | Nachher | Visueller Unterschied |
| --- | --- | ---: | ---: | --- |
| Alles zusammen | Zeichenaufrufe, Umlaufbahn | 112 | 61 | keiner |
| | Zeichenaufrufe, auf dem Mond | 113 | 60 | keiner |
| | Zeichenaufrufe, fünf an Bord | 264 | 85 | keiner |
| | Netze / Texturen, fünf an Bord | 85 / 155 | 50 / 98 | keiner |
| Feste Kabinenteile werfen ihren Schatten als ein Netz auf eigener Ebene (`castOnce`) | Aufrufe im Schattendurchgang | 41 | 8 | keiner |
| Geschwister mit denselben Texturen werden ein Netz, Farbe, Rauheit und Metallanteil hängen ohne Übergang an den Ecken (`js/ego/einnetz.js`) | Aufrufe je Figur, Bild / Schatten | rund 20 / 19 | 5 / 2 | keiner |
| Figuren und Planeten werden außerhalb des Blickfelds aussortiert, vorher war das abgeschaltet | Aufrufe für einen Planeten hinter dem Kopf | 2 | 0 | keiner |
| Glas als zwei feste Netze statt eines, dessen Werkstoff three.js in jedem Bild zweimal umstellt | Abfall, fünf an Bord | 230 KB | 163 KB | keiner |
| Instrumente werden nur bei neuen Werten gemalt und übertragen | Übertragungen bei stehenden Werten | 7,5 je Sekunde | 0 | keiner |
| Entwurf, Probeflug und Reiseprüfung rechnen auf eigenem Strang (`js/game/rechner.js`) | Bildzeit p95 während eines Probeflugs | 48 ms | 19 ms | keiner |
| | Bilder je Sekunde dabei | 41 | 61 | keiner |

Im Cockpit flackert die Softwaregrafik an einzelnen Kantenpunkten von selbst: `main` gegen sich selbst weicht an denselben Stellen ab (956,9 und 317,648 sowie 183,518). Neu gegen alt waren es je Aufnahme 0 bis 4 von 921 600 Punkten. Außerhalb dieser Stellen lag kein Punkt um mehr als 1/255 daneben.

### Geprüft und schon in Ordnung

- **LOD greift.** Derselbe Planet kostet nah 54 080, mittel 8 000, fern 1 280 Dreiecke (`tests/browser/leistung.spec.js`).
- **Texturen und Netze:** Alle 366 Modelle sind Draco-komprimiert, keine Textur ist größer als 2048, jedes Modell hat einen eigenen Atlas.
- **Fester Zeitschritt:** Die Flugphysik rechnet mit 60 Schritten je Sekunde, gemalt wird mit Zwischenstellung (`TICK` in `js/sim/flight.js`).
- **Nullpunkt:** Das Auge des Piloten steht im Ursprung, Himmelskörper kommen mit festem Radius und passender Entfernung. Spielkoordinaten in Metern erreichen die Grafikkarte nicht.
- **Lichter:** eine Sonne, ein Himmelslicht, ein Instrumentenlicht. Das Instrumentenlicht steht fest.
- **Qualitätswahl:** Die Stufen „hoch“, „mittel“ und „sparsam“ gab es, ebenso das Zurücknehmen bei anhaltend langsamen Bildern. Beides ist unverändert, Standard bleibt volle Qualität.

## Verworfen

| Idee | Warum nicht |
| --- | --- |
| Fensterlicht des Zentrums als eigene Ebene | bis 4/255 Abweichung bei doppelter Punktdichte |
| Aufheben der Häuserreihen bei Grafik „sparsam“ | Dort sind Häuser Vektoren. Am Rand eines Kastens angeschnitten bekommen sie andere Kanten, bis 40/255. Diese Stufe malt weiter unmittelbar |
| Zifferblatt des Lageinstruments als Bild | bis 2/255 am Glanzrand, weil der Browser je nach Vorgeschichte der Leinwand anders rundet. Stattdessen wird nur bei neuen Werten gemalt |
| Karte auf 10 Bilder je Sekunde drosseln | Schiff, Monde und der Puls um das Schiff bewegen sich stetig und würden sichtbar ruckeln. Die Karte braucht je Bild 0,1 ms Rechenzeit ohne Malen, da ist nichts zu holen |
| Quadtree oder Raster für Klicks und Sichtprüfung | Es gibt 7 Häuser, eine Handvoll Basen, Fahnen und Rover. Ein Klick kostet 0,21 µs, eine Sichtprüfung 0,12 µs. Ein Index wäre langsamer als die Schleife |
| Autopilot im laufenden Flug in den Worker | Er rechnet in Scheiben von 9 ms. Ein Worker liefert sein Ergebnis zu einem anderen Zeitpunkt, der Flug verliefe dann nicht mehr gleich |
| Wirtschaft in den Worker | kostet rund 0,001 ms je Takt, allein das Verschicken des Spielstands 0,016 ms |
| SharedArrayBuffer | GitHub Pages sendet die nötigen Kopfzeilen nicht. Die Angaben sind wenige Kilobyte groß, Kopieren genügt |
| Logik mit 30 statt 60 Schritten | änderte die Flugergebnisse |
| Echtzeitschatten durch gebackene ersetzen | Die Sonne wandert beim Drehen des Schiffs durchs Cockpit, feste Schatten sähen anders aus. Verdeckung in Ecken ist längst gebacken |
| Schatten nur bei neuer Sonnenrichtung | Die Richtung ändert sich in jedem Bild um winzige Beträge. Mit Schwelle wären Kanten um 1 bis 2/255 verschoben, der Durchgang kostet nach dem Zusammenlegen nur 8 Aufrufe |
| Ein Atlas für alle Modelle zusammen | Die Modelle werden einzeln nach Bedarf geladen. Ein gemeinsamer Atlas lüde alles auf einmal oder müsste Texturen verkleinern |

## Phase 3: Beweis

| Prüfung | Umfang | Ergebnis |
| --- | --- | --- |
| Punktgenauer Vergleich gegen `main`, Grafik „hoch“ | 23 Ansichten, mehrere Zeitpunkte je Ansicht | 20 Ansichten ohne einen abweichenden Punkt. Die drei Cockpitansichten weichen an 1 bis 4 von 921 600 Punkten ab, siehe Flackern in Phase 2 |
| Derselbe Vergleich, Grafik „mittel“, doppelte Punktdichte | 8 Ansichten (Zentrum zu drei Tageszeiten, Basis, Rampe, Aufstieg, Mond, Titel) | alle ohne einen abweichenden Punkt |
| Screenshot-Regression gegen die Bilder aus Phase 0 | 29 Bilder, keines erneuert | bestanden |
| Browsertests / Logiktests | 138 / 201 | bestanden |
| Zehn Minuten Dauerlauf durch alle Räume | 272 Raumwechsel | 17,24 MB nach einer Minute, 18,07 MB am Ende (+4,8 %). Seitenknoten pendeln zwischen 1 284 und 2 314 |
| 50 Wechsel zwischen Außensicht und Cockpit | Netze / Texturen / Programme | 37 / 78 / 39 vor dem ersten und nach dem letzten Wechsel. Speicher 20,3 auf 21,8 MB bei den ersten zehn, danach 22,3 bis 22,5 MB |

Der punktgenaue Vergleich lief vor der letzten Änderung (`dom.js`, Fenster geben den Fokus frei). Diese Änderung malt nichts. Alle Tests samt Screenshot-Regression liefen danach.

Das Wachstum zählt ab der ersten Minute. In der ersten Minute lädt das Spiel Räume, Modelle und Bilder zum ersten Mal (10,8 auf 17,2 MB).

**Aufräumpausen.** Hier hat die Arbeit am wenigsten gebracht. Im Zentrum waren es in 40 Sekunden 35 Pausen auf `main` und 33 jetzt, zusammen rund 58 ms in beiden Fällen, die längste 15 und 13 ms. Eine Messung über 60 Sekunden ergab 35 und 51, so groß ist die Streuung. Weniger Abfall je Bild gibt es auf Rampe, Mond und Titel, im Zentrum kaum.

## Definition of Done

| Ziel | Stand |
| --- | --- |
| 60 Bilder je Sekunde, p95 unter 16,7 ms auf mittlerer Hardware | **offen.** Ohne Grafikkarte nicht messbar. Nachprüfen mit `?messung` auf einem echten Gerät |
| Rechenzeit unter 5 ms je Bild | im Mittel erfüllt (0,1 bis 3,6 ms ohne Malen), p95 **offen**, aus demselben Grund |
| Cockpit unter 100 Zeichenaufrufe | erfüllt, höchstens 85 mit fünf an Bord |
| 0 Aufräumpausen in 60 Sekunden | **nicht erreicht.** Selbst die Montagehalle mit 9 KB je Bild kommt auf 30 in der Minute, `main` auf 29. Ganz ohne Pausen ginge es nur, wenn in der ganzen Minute fast nichts angelegt würde, und schon die Browseraufrufe selbst legen Objekte an |
| Speicherwachstum unter 10 % in zehn Minuten | erfüllt, +4,8 % ab der ersten Minute |
| dispose()-Audit, 50 Wechsel ±5 % | erfüllt, 0 % |
| Screenshot-Regression | erfüllt |
| Spielverhalten unverändert | `js/sim`, `js/data` und `js/core` sind nicht angefasst, Logiktests bestanden |

## Verbleibende Risiken

- **Echte Grafikkarten sind ungeprüft.** Weniger Zeichenaufrufe und kleinere Malflächen helfen dort erfahrungsgemäß auch, der genaue Gewinn ist unbekannt. Die Rechenzeiten in Phase 1 enthalten Malarbeit, die auf echten Geräten die Grafikkarte übernimmt.
- **Andere Browser.** Gemessen und verglichen wurde nur in Chromium, nicht in Safari oder Firefox.
- **Mehr Ebenen, mehr Bildspeicher.** Die vorgezeichneten Ebenen liegen als Leinwände außerhalb des JavaScript-Speichers und tauchen in den Zahlen oben nicht auf. Auf schwachen Tablets mit hoher Punktdichte ist das die erste Stelle zum Nachsehen.
- **Neue Modelle im Cockpit.** `einNetz` fasst Geschwister mit gleichen Texturen zusammen. Wer ein Teil einzeln bewegen will, gibt ihm im Modell eine eigene Gruppe, so wie Hebel und Knopf sie haben. Der Test mit voller Mannschaft schlägt ab 100 Aufrufen an.
- **Worker.** Startet er nicht, rechnet das Spiel wie früher auf dem Hauptstrang. Das Ergebnis ist gleich, nur ruckelt ein Probeflug dann wieder.
