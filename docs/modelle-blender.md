# Modelle aus Blender

Stand: Pilot „Mondfalke“, 13 verschiedene Bauteile, 16 Stück an der Rakete. Bauweise und Aufruf stehen in [assets/blender/README.md](../assets/blender/README.md), der direkte Vergleich mit drehbarem Modell in [`modelle.html`](../modelle.html).

Das laufende Spiel zeigt weiterhin die Zeichnungen. Umgestellt wird erst, wenn alle Bauteile vorliegen, sonst stünden gezeichnete und plastische Teile nebeneinander.

## Vorlagen und Vergleich

Maßstab: 1 Zelle = 0,5 m. Vorlage ist jeweils die Zeichnung in `js/render/rocketart.js`. Zufallswerte gibt es an diesen Bauteilen keine. Deckung heißt: gemeinsame Fläche beider Umrisse geteilt durch ihre Gesamtfläche, in der Seitenansicht gemessen. Rund ein Prozent entfällt auf den weichen Rand der alten Zeichnung.

| Bauteil | Silhouette der Vorlage | Maße | Deckung | Befund |
|---|---|---|---:|---|
| Triebwerk Orkan | breiter Schubring, darunter schmaler Rahmen, drei Glocken | 3 × 2,5 m | 96,9 % | gleiches Objekt, besser gebaut. Die kürzere mittlere Glocke gibt es jetzt vorn und hinten |
| Triebwerk Mistral | flacher Ring, zwei goldene Kugeln, eine weite Glocke | 2 × 1,5 m | 97,5 % | gleiches Objekt, besser gebaut |
| Tank L-8 | Zylinder, Petrolband, Wappen, Leitung rechts | 3 × 4 m | 98,5 % | gleiches Objekt, besser gebaut |
| Tank M-4 | Zylinder, rotes Band | 2 × 2 m | 97,9 % | gleiches Objekt, besser gebaut |
| Tank M-2 | flacher Zylinder, rotes Band unten | 2 × 1 m | 98,1 % | gleiches Objekt, besser gebaut |
| Übergang L auf M | Kegelstumpf, rotes Band | 3 auf 2 m, 1 m hoch | 98,5 % | gleiches Objekt, besser gebaut |
| Trennring M | flacher Ring mit Warnband | 2 × 0,5 m | 99,4 % | gleiches Objekt, dazu acht Sprengbolzen |
| Hitzeschild M | nach unten eingezogene Schale | 2 × 0,5 m | 97,4 % | gleiches Objekt, Kacheln statt senkrechter Striche |
| Kapsel Spatz | Kegelstumpf, rundes Fenster, rotes Band | 2 auf 1 m, 1,5 m hoch | 98,2 % | gleiches Objekt, dazu eine Luke hinten |
| Fallschirm | gestreifte Haube | 1 auf 0,5 m, 0,5 m hoch | 98,1 % | gleiches Objekt, besser gebaut |
| Thermometer | Kasten am Halter, rote Säule | 0,5 × 0,5 m | 99,0 % | gleiches Objekt, besser gebaut |
| Steuerflosse | Trapez, heller Vorderrand, Ruder in Creme | 1,5 × 2,2 m | 98,8 % | gleiches Objekt, besser gebaut |
| Landebein, eingeklappt | rote Hülse, Stahlrohr, Teller | 0,5 × 1,5 m | 88,2 % | bewusste Abweichung, siehe unten |
| Landebein, ausgefahren | wie oben, 1,3 m nach außen, 1,7 m nach unten | | 75,7 % | bewusste Abweichung, siehe unten |
| Ganze Rakete | | 5,5 × 15,7 m | 96,9 % | |

**Landebein:** Die gezeichneten Rohre ändern ihre Länge beliebig. Drei echte Rohre passen nur ineinander, wenn sie etwa gleich lang sind. Eingeklappt ist deshalb mehr Rot und weniger Stahl zu sehen. Die Stütze müsste sich auf ein Zehntel verkürzen, stattdessen klappt ein Strebenpaar nach oben. Fuß, Gelenk und Endlage stimmen überein. Bei so schmalen Teilen kosten wenige Zentimeter viel Deckung.

## Budget

| Grenze | Ist |
|---|---|
| Hero unter 50.000 Dreiecke | 49.614 für die ganze Rakete, inklusive doppelter Teile |
| Anbauteile unter 10.000 | höchstens 7.248, nur das Triebwerk Orkan mit vier Glocken liegt bei 10.266 |
| Karten höchstens 2048 px | eingehalten, überall 200 Bildpunkte je Meter |
| Vielecke, überlappende Abwicklung | keine, geprüft bei jedem Bau und in `tests/blender.test.js` |

## Bestand

Alle Modelle, Karten und Skripte sind eigens für dieses Spiel erstellt, ohne fremde Vorlagen. Einzige Ausnahme ist die Schrift Michroma (SIL Open Font License) in den gebackenen Aufschriften.

<!-- tabelle -->
| Bauteil | Datei | Dreiecke | Karten (Farbe, Normalen; Verdeckung halb so groß) | kB | Klassen | Ersetzt | Bemerkung |
|---|---|---:|---|---:|---|---|---|
| Übergang L auf M | `build/models/alm.glb` | 2.100 | 2048 × 1024 | 745 | lack, metall | Zeichnung `alm` | Kegelstumpf aus acht Blechen |
| Landebein | `build/models/beins.glb` | 3.028 | 1024 × 512 | 276 | gummi, lack, metall | Zeichnung `beins` | Drei Rohre ineinander, damit das Bein wirklich in seine Länge passt. Animation: ausfahren |
| Trennring M | `build/models/dm.glb` | 2.268 | 2048 × 1024 | 558 | lack, metall | Zeichnung `dm` | Warnband gebacken, acht Sprengbolzen als Geometrie |
| Steuerflosse | `build/models/leitwerk.glb` | 636 | 1024 × 512 | 115 | lack, metall | Zeichnung `leitwerk` | Eine Hälfte gebaut, gespiegelt. Ruder mit echter Fuge |
| Triebwerk „Mistral“ | `build/models/mistral.glb` | 7.248 | 2048 × 1024 | 1.719 | metall | Zeichnung `mistral` | Kühlröhrchen gebacken, Spannringe und sechs Streben als Geometrie |
| Triebwerk „Orkan“ | `build/models/orkan.glb` | 10.266 | 2048 × 2048 | 3.001 | metall | Zeichnung `orkan` | Vier Glocken im Kreuz: links und rechts die großen, vorn und hinten die kürzeren aus der Mitte der Vorlage |
| Hitzeschild M | `build/models/schildm.glb` | 1.724 | 1024 × 1024 | 411 | gummi, metall | Zeichnung `schildm` | Vier Kränze aus Kacheln gebacken, Schale als Geometrie |
| Fallschirm | `build/models/schirm.glb` | 1.554 | 1024 × 512 | 114 | metall, stoff | Zeichnung `schirm` | Zwölf Bahnen, abwechselnd rot und creme, Nähte gebacken |
| Kapsel „Spatz“ | `build/models/spatz.glb` | 5.422 | 2048 × 1024 | 672 | glas, gummi, kunststoff, lack, metall | Zeichnung `spatz` | Fenster mit echtem Rahmen, Scheibe und Helm dahinter; Luke auf der Rückseite |
| Thermometer | `build/models/thermo.glb` | 764 | 512 × 256 | 100 | kunststoff, lack, metall | Zeichnung `thermo` | Skala und Säule auf beiden Seiten |
| Tank L-8 | `build/models/tl8.glb` | 3.548 | 2048 × 2048 | 1.091 | lack, metall | Zeichnung `tl8` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank M-2 | `build/models/tm2.glb` | 2.288 | 2048 × 1024 | 509 | lack, metall | Zeichnung `tm2` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank M-4 | `build/models/tm4.glb` | 2.836 | 2048 × 1024 | 641 | lack, metall | Zeichnung `tm4` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
<!-- /tabelle -->

## Noch offen

1. Übrige Bauteile, danach Basisgebäude und Props
2. Cockpit und Besatzung mit Skelett
3. Planeten mit drei Stufen
4. Einbau in Montagehalle, Flug und Cockpit, danach Messung der Bildrate
