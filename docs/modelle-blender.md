# Modelle aus Blender

Stand: alle 51 Bauteile des Baukastens, dazu fünf leere Nutzlasten und sieben Verkleidungen, zusammen 63 Modelle. Bauweise und Aufruf stehen in [assets/blender/README.md](../assets/blender/README.md), der direkte Vergleich mit drehbarem Modell in [`modelle.html`](../modelle.html).

Das laufende Spiel zeigt weiterhin die Zeichnungen. Umgestellt wird in einem eigenen Schritt, zusammen mit Cockpit, Besatzung und Planeten.

## Vorlagen und Vergleich

Maßstab: 1 Zelle = 0,5 m. Vorlage ist jeweils die Zeichnung in `js/render/rocketart.js`. Zufall steckt nur in den Knicken der Goldfolie (Biene, Spektrometer, Satellit), mit festem Startwert. Deckung heißt: gemeinsame Fläche beider Umrisse geteilt durch ihre Gesamtfläche, in der Seitenansicht gemessen. Rund ein Prozent entfällt auf den weichen Rand der alten Zeichnung.

**Steuerung**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Kapsel „Spatz“ | Kegelstumpf, rundes Fenster, rotes Band | 2 × 1,5 m | 98,2 % | gleiches Objekt, dazu eine Luke hinten |
| Landekabine „Biene“ | Kegelstumpf, zwei Dreieckfenster, unten Goldfolie mit Luke | 2 × 1,5 m | 98,5 % | gleiches Objekt, dazu Lagedüsen und ein Bullauge hinten |
| Kapsel „Adler“ | breiter Kegelstumpf, zwei runde Fenster, rotes Band mit Namen | 3 × 2,5 m | 98,5 % | gleiches Objekt, dazu eine Luke hinten |
| Steuerring „Fink“ | flacher Ring, fünf Lampen, Anzeigefeld | 2 × 0,5 m | 99,1 % | gleiches Objekt, besser gebaut |

**Tanks**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Tank S-2 | schmaler Zylinder, Petrolband unten | 1 × 1 m | 96,2 % | gleiches Objekt, besser gebaut |
| Tank S-4 | schmaler Zylinder, Petrolband | 1 × 2 m | 95,9 % | gleiches Objekt, besser gebaut |
| Tank M-2 | flacher Zylinder, rotes Band unten | 2 × 1 m | 98,1 % | gleiches Objekt, besser gebaut |
| Tank M-4 | Zylinder, rotes Band | 2 × 2 m | 97,9 % | gleiches Objekt, besser gebaut |
| Tank M-8 | hoher Zylinder, drei rote Bänder, Wappen | 2 × 4 m | 97,7 % | gleiches Objekt, besser gebaut |
| Tank L-4 | breiter Zylinder, Petrolband | 3 × 2 m | 98,6 % | gleiches Objekt, besser gebaut |
| Tank L-8 | Zylinder, Petrolband, Wappen, Leitung rechts | 3 × 4 m | 98,5 % | gleiches Objekt, besser gebaut |
| Übergang L auf M | Kegelstumpf, rotes Band | 3 × 1 m | 98,5 % | gleiches Objekt, besser gebaut |
| Übergang M auf S | Kegelstumpf, Petrolband | 2 × 1 m | 97,5 % | gleiches Objekt, besser gebaut |

**Antrieb**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Triebwerk „Föhn“ | Ring, Block mit zwei Pumpen, eine Glocke | 2 × 1,5 m | 98,0 % | gleiches Objekt, besser gebaut |
| Triebwerk „Zephir“ | Ring, kleiner Block, eine Glocke | 1 × 1 m | 98,6 % | gleiches Objekt, besser gebaut |
| Triebwerk „Mistral“ | flacher Ring, zwei goldene Kugeln, eine weite Glocke | 2 × 1,5 m | 97,5 % | gleiches Objekt, besser gebaut |
| Triebwerk „Bora“ | Ring mit Wappen, zwei Glocken, Pumpe dazwischen | 2 × 2 m | 98,2 % | gleiches Objekt, besser gebaut |
| Triebwerk „Orkan“ | breiter Schubring, darunter schmaler Rahmen, drei Glocken | 3 × 2,5 m | 96,9 % | gleiches Objekt. Die kürzere mittlere Glocke gibt es jetzt vorn und hinten |
| Triebwerk „Passat“ | flacher Ring, zwei goldene Kugeln, sehr weite Glocke | 3 × 2 m | 98,4 % | gleiches Objekt, besser gebaut |
| Atomtriebwerk „Polarlicht“ | Reaktor mit grünem Band, rote Rippen links und rechts, eine Glocke | 2 × 3 m | 98,4 % | gleiches Objekt, besser gebaut |
| Ionentriebwerk „Irrlicht“ | heller Rumpf mit Anzeige, blaue Düsen unten | 2 × 1 m | 95,2 % | gleiches Objekt, Düsen im Kreis statt in einer Reihe |
| Booster „Böller“ | roter Zylinder, goldene Bänder, helles Feld mit Funke | 1 × 4 m | 95,0 % | gleiches Objekt, besser gebaut |
| Booster „Kanonenschlag“ | wie Böller, größer, mit Schriftzug | 2 × 7 m | 97,5 % | gleiches Objekt, besser gebaut |

**Struktur**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Trennring M | flacher Ring mit Warnband | 2 × 0,5 m | 99,4 % | gleiches Objekt, dazu acht Sprengbolzen |
| Trennring S | wie Trennring M, schmaler | 1 × 0,5 m | 98,8 % | gleiches Objekt, dazu vier Sprengbolzen |
| Trennring L | wie Trennring M, breiter | 3 × 0,5 m | 99,6 % | gleiches Objekt, dazu zwölf Sprengbolzen |
| Seitentrenner | zwei Schienen, dazwischen Warnstreifen | 0,5 × 1 m | 99,0 % | gleiches Objekt, besser gebaut |
| Spitze M | gewölbte Spitze, oben rot, unten creme | 2 × 1,5 m | 97,5 % | gleiches Objekt, besser gebaut |
| Spitze S | wie Raketenspitze M, schlanker | 1 × 1 m | 95,4 % | gleiches Objekt, besser gebaut |
| Spitze L | wie Raketenspitze M, breiter | 3 × 2 m | 98,1 % | gleiches Objekt, besser gebaut |
| Steuerflosse | Trapez, heller Vorderrand, Ruder in Creme | 1,5 × 2,2 m | 98,8 % | gleiches Objekt, besser gebaut |
| Leitflosse | Trapez, heller Vorderrand, unten creme | 1 × 1,7 m | 98,4 % | gleiches Objekt, besser gebaut |
| Gitterträger | zwei Ringe, drei Pfosten, gekreuzte Streben | 2 × 1 m | 84,7 % | gleiches Objekt. Die Streben laufen jetzt räumlich, dadurch liegen dünne Linien leicht versetzt |

**Landung**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Fallschirm | gestreifte Haube | 1 × 0,5 m | 98,1 % | gleiches Objekt, besser gebaut |
| Großfallschirm | höhere, spitzere gestreifte Haube | 1 × 1 m | 98,4 % | gleiches Objekt, besser gebaut |
| Seitenfallschirm | stehende Trommel, rote Kappe | 0,5 × 1 m | 98,3 % | gleiches Objekt, besser gebaut |
| Hitzeschild M | nach unten eingezogene Schale | 2 × 0,5 m | 97,4 % | gleiches Objekt, Kacheln statt senkrechter Striche |
| Hitzeschild L | wie Hitzeschild M, breiter | 3 × 0,5 m | 97,5 % | gleiches Objekt, Kacheln statt senkrechter Striche |
| Landebein | rote Hülse, Stahlrohr, Teller | 0,5 × 1,5 m | 88,2 % | bewusste Abweichung, siehe unten |
| Landebein, ausgefahren | wie oben, 1,3 m nach außen, 1,7 m nach unten |  | 75,7 % | bewusste Abweichung, siehe unten |
| Schweres Landebein | wie Landebein, kräftiger | 0,5 × 2,5 m | 88,4 % | bewusste Abweichung, siehe unten |
| Schweres Landebein, ausgefahren | wie oben, 2 m nach außen, 2,7 m nach unten |  | 75,2 % | bewusste Abweichung, siehe unten |

**Messgeräte**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Thermometer | Kasten am Halter, rote Säule | 0,5 × 0,5 m | 99,0 % | gleiches Objekt, besser gebaut |
| Kamera | Gehäuse am Halter, runder Kopf mit Linse | 0,5 × 0,5 m | 91,8 % | gleiches Objekt, Kopf als Kugel mit Linse vorn und hinten |
| Spektrometer | goldener Kasten, heller Trichter nach außen | 0,5 × 1 m | 97,9 % | gleiches Objekt, besser gebaut |
| Kernbohrer | roter Motor an einer Schiene, Wendel, Spitze | 0,5 × 1,5 m | 87,3 % | gleiches Objekt. Die Wendel ist jetzt eine echte Schraube und breiter als die Striche der Vorlage |
| Probentresor | flacher Ring, Deckel mit dreiarmigem Griff, Schild | 2 × 0,5 m | 99,0 % | gleiches Objekt, besser gebaut |

**Nutzlast**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Satellit | goldener Würfel mit Linse im Gestell, Solarflügel links und rechts | 2 × 1,5 m | 92,0 % | gleiches Objekt. Die Antenne endet unter dem Deckring statt darin |
| Frachtmodul Baumaterial | sandfarbener Zylinder, helles Feld mit Hammer | 2 × 2 m | 98,9 % | gleiches Objekt, dazu Handgriffe |
| Frachtmodul Vorräte | grüner Zylinder, helles Feld mit Dose | 2 × 1,5 m | 99,0 % | gleiches Objekt, dazu Handgriffe. Die Dose hat ein grünes Etikett |
| Rover „Käfer“ | roter Geländewagen im Gestell | 2 × 1,5 m | 78,9 % | gleiches Objekt, steht 11 cm höher. Gezeichnet stecken die Räder im Bodenring |
| Basis-Bausatz | heller Zylinder, Schleuse, vier Klammern, rotes Band | 2 × 2,5 m | 98,9 % | gleiches Objekt, Klammern auf beiden Seiten |
| Stationskern „Nest“ | heller Zylinder, vier runde Fenster, Petrolband | 2 × 3 m | 98,9 % | gleiches Objekt, besser gebaut |

**Zustände und Verkleidungen**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Leeres Gestell | offenes Gestell, Satellit und Rover nach dem Abladen | 2 × 1,5 m | 93,1 % | gleiches Objekt |
| Frachtmodul Baumaterial, leer | Gestell mit dunkler Trommel und Aufschrift | 2 × 2 m | 96,7 % | gleiches Objekt, Aufschrift in zwei Zeilen |
| Frachtmodul Vorräte, leer | wie oben | 2 × 1,5 m | 96,9 % | wie oben |
| Basis-Bausatz, leer | wie oben | 2 × 2,5 m | 96,1 % | wie oben |
| Stationskern „Nest“, leer | wie oben | 2 × 3 m | 96,6 % | wie oben |
| Verkleidung 2 × 2 | heller Zylinder, drei Fugen, Schlitze oben | 1 × 0,82 m | 100,0 % | gleiches Objekt, besser gebaut |
| Verkleidung 4 × 2 | heller Zylinder, drei Fugen, Schlitze oben | 2 × 0,82 m | 100,0 % | gleiches Objekt, besser gebaut |
| Verkleidung 4 × 3 | heller Zylinder, drei Fugen, Schlitze oben | 2 × 1,32 m | 100,0 % | gleiches Objekt, besser gebaut |
| Verkleidung 4 × 4 | heller Zylinder, drei Fugen, Schlitze oben | 2 × 1,82 m | 100,0 % | gleiches Objekt, besser gebaut |
| Verkleidung 4 × 6 | heller Zylinder, drei Fugen, Schlitze oben | 2 × 2,83 m | 100,0 % | gleiches Objekt, besser gebaut |
| Verkleidung 6 × 4 | heller Zylinder, drei Fugen, Schlitze oben | 3 × 1,82 m | 100,0 % | gleiches Objekt, besser gebaut |
| Verkleidung 6 × 5 | heller Zylinder, drei Fugen, Schlitze oben | 3 × 2,33 m | 100,0 % | gleiches Objekt, besser gebaut |

**Ganze Raketen, Beine eingeklappt**

| Vorlage | Deckung |
|---|---:|
| Hüpfer | 95,9 % |
| Kiebitz | 95,9 % |
| Postbote | 95,5 % |
| Mondfalke | 97,2 % |
| Packesel | 97,3 % |
| Marsvogel | 97,3 % |
| Albatros | 97,6 % |

**Landebein:** Die gezeichneten Rohre ändern ihre Länge beliebig. Drei echte Rohre passen nur ineinander, wenn sie etwa gleich lang sind. Eingeklappt ist deshalb mehr Rot und weniger Stahl zu sehen. Die Stütze müsste sich auf ein Zehntel verkürzen, stattdessen klappt ein Strebenpaar nach oben. Fuß, Gelenk und Endlage stimmen überein. Bei so schmalen Teilen kosten wenige Zentimeter viel Deckung.

## Budget

| Grenze | Ist |
|---|---|
| Hero unter 50.000 Dreiecke | Mondfalke 49.914 für die ganze Rakete, inklusive doppelter Teile und Verkleidung |
| Anbauteile unter 10.000 | höchstens 9.052 (Station Nest), nur das Triebwerk Orkan mit vier Glocken liegt bei 10.136 |
| Karten höchstens 2048 px | eingehalten, 200 Bildpunkte je Meter, beim Orkan 170 |
| Vielecke, überlappende Abwicklung | keine, geprüft bei jedem Bau und in `tests/blender.test.js` |

| Vorlage | Dreiecke | Laden, einmalig |
|---|---:|---:|
| Hüpfer | 16.398 | 3,0 MB |
| Postbote | 40.940 | 5,8 MB |
| Kiebitz | 42.176 | 4,9 MB |
| Mondfalke | 49.914 | 9,9 MB |
| Packesel | 51.474 | 11,1 MB |
| Marsvogel | 54.370 | 10,2 MB |
| Albatros | 71.020 | 12,1 MB |

Die drei größten Raketen liegen als Ganzes über 50.000. Bei der Umstellung des Spiels bekommen die Teile dafür gröbere Entfernungsstufen. Bildraten sind noch nicht gemessen.

## Bestand

Alle Modelle, Karten und Skripte sind eigens für dieses Spiel erstellt, ohne fremde Vorlagen. Einzige Ausnahme ist die Schrift Michroma (SIL Open Font License) in den gebackenen Aufschriften.

<!-- tabelle -->
| Bauteil | Datei | Dreiecke | Karten (Farbe, Normalen; Verdeckung halb so groß) | kB | Klassen | Ersetzt | Bemerkung |
|---|---|---:|---|---:|---|---|---|
| Kapsel „Adler“ | `build/models/adler.glb` | 7.238 | 2048 × 2048 | 1.056 | glas, gummi, kunststoff, lack, metall | `adler` | Zwei Fenster mit Rahmen, Scheibe und Helm; Luke auf der Rückseite |
| Übergang L auf M | `build/models/alm.glb` | 2.100 | 2048 × 1024 | 745 | lack, metall | `alm` | Kegelstumpf aus acht Blechen |
| Übergang M auf S | `build/models/ams.glb` | 2.100 | 2048 × 1024 | 533 | lack, metall | `ams` | Kegelstumpf aus acht Blechen |
| Basis-Bausatz | `build/models/basis.glb` | 3.228 | 2048 × 2048 | 1.183 | lack, metall | `basis` | Schleuse und Klammern als Geometrie. Leer: basis_leer.glb |
| Basis-Bausatz, leer | `build/models/basis_leer.glb` | 1.672 | 2048 × 2048 | 521 | metall | `basis, leer` | Zustand nach dem Abladen |
| Schweres Landebein | `build/models/beinl.glb` | 3.020 | 1024 × 1024 | 343 | gummi, lack, metall | `beinl` | Drei Rohre ineinander, damit das Bein wirklich in seine Länge passt. Animation: ausfahren |
| Landebein | `build/models/beins.glb` | 3.028 | 1024 × 512 | 275 | gummi, lack, metall | `beins` | Drei Rohre ineinander, damit das Bein wirklich in seine Länge passt. Animation: ausfahren |
| Landekabine „Biene“ | `build/models/biene.glb` | 4.528 | 2048 × 1024 | 970 | glas, gummi, kunststoff, lack, metall | `biene` | Goldfolie zerknittert gebacken, Dreieckfenster und Luke als Geometrie |
| Booster „Böller“ | `build/models/boeller.glb` | 2.004 | 1024 × 1024 | 408 | lack, metall | `boeller` | Bänder, Feld, Funke und Schrift gebacken, Düse hohl |
| Kernbohrer | `build/models/bohrer.glb` | 1.276 | 512 × 512 | 180 | lack, metall | `bohrer` | Wendel als echte Schraubenfläche |
| Triebwerk „Bora“ | `build/models/bora.glb` | 7.334 | 2048 × 2048 | 1.868 | lack, metall | `bora` | Zwei Glocken, Pumpe und Leitungen dazwischen als Geometrie |
| Probentresor | `build/models/box.glb` | 3.508 | 2048 × 1024 | 601 | lack, metall | `box` | Deckel mit Griffkreuz als Geometrie, vorn und hinten gleich |
| Trennring L | `build/models/dl.glb` | 2.764 | 2048 × 2048 | 826 | lack, metall | `dl` | Warnband gebacken, 12 Sprengbolzen als Geometrie |
| Trennring M | `build/models/dm.glb` | 2.268 | 2048 × 1024 | 558 | lack, metall | `dm` | Warnband gebacken, 8 Sprengbolzen als Geometrie |
| Seitentrenner | `build/models/dr.glb` | 876 | 512 × 512 | 132 | lack, metall | `dr` | Zwei Schienen, dazwischen die Trennplatte mit vier Bolzen |
| Trennring S | `build/models/ds.glb` | 1.452 | 1024 × 512 | 266 | lack, metall | `ds` | Warnband gebacken, 4 Sprengbolzen als Geometrie |
| Steuerring „Fink“ | `build/models/fink.glb` | 3.324 | 2048 × 1024 | 538 | kunststoff, metall | `fink` | Lampen und Anzeige als Geometrie, vorn und hinten gleich |
| Leitflosse | `build/models/flosse.glb` | 268 | 512 × 512 | 64 | lack, metall | `flosse` | Eine Hälfte gebaut, gespiegelt. Starr, ohne Ruder |
| Triebwerk „Föhn“ | `build/models/foehn.glb` | 5.286 | 2048 × 1024 | 1.446 | metall | `foehn` | Turbopumpen und Leitungen als Geometrie |
| Leeres Gestell | `build/models/gestell.glb` | 1.576 | 2048 × 1024 | 340 | metall | `sat und rover, leer` | Zustand nach dem Abladen |
| Gitterträger | `build/models/gitter.glb` | 3.088 | 2048 × 1024 | 590 | metall | `gitter` | Offenes Fachwerk aus vier Pfosten und acht Streben |
| Verkleidung 2 × 2 | `build/models/huelle2x2.glb` | 256 | 1024 × 512 | 78 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 4 × 2 | `build/models/huelle4x2.glb` | 384 | 2048 × 1024 | 140 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 4 × 3 | `build/models/huelle4x3.glb` | 384 | 2048 × 1024 | 166 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 4 × 4 | `build/models/huelle4x4.glb` | 384 | 2048 × 1024 | 194 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 4 × 6 | `build/models/huelle4x6.glb` | 384 | 2048 × 2048 | 269 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 6 × 4 | `build/models/huelle6x4.glb` | 448 | 2048 × 1024 | 267 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 6 × 5 | `build/models/huelle6x5.glb` | 448 | 2048 × 2048 | 354 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Ionentriebwerk „Irrlicht“ | `build/models/irrlicht.glb` | 2.918 | 2048 × 1024 | 603 | kunststoff, lack, metall | `irrlicht` | Düsenkranz als Geometrie. Das Blau ist Lack, leuchten lässt es erst das Spiel |
| Kamera | `build/models/kamera.glb` | 2.160 | 512 × 256 | 101 | kunststoff, metall | `kamera` | Kugelkopf mit Linse nach vorn und hinten, damit sie an beiden Raketenseiten zu sehen ist |
| Booster „Kanonenschlag“ | `build/models/kanone.glb` | 2.956 | 2048 × 2048 | 886 | lack, metall | `kanone` | Bänder, Feld, Funke und Schrift gebacken, Düse hohl |
| Frachtmodul Baumaterial | `build/models/kiste.glb` | 2.772 | 2048 × 1024 | 727 | lack, metall | `kiste` | Feld mit Hammer als Schild, Griffe und Verschlüsse als Geometrie. Leer: kiste_leer.glb |
| Frachtmodul Baumaterial, leer | `build/models/kiste_leer.glb` | 1.672 | 2048 × 2048 | 503 | metall | `kiste, leer` | Zustand nach dem Abladen |
| Steuerflosse | `build/models/leitwerk.glb` | 636 | 1024 × 512 | 118 | lack, metall | `leitwerk` | Eine Hälfte gebaut, gespiegelt. Ruder mit echter Fuge |
| Triebwerk „Mistral“ | `build/models/mistral.glb` | 7.294 | 2048 × 1024 | 1.722 | metall | `mistral` | Kühlröhrchen gebacken, Spannringe und sechs Streben als Geometrie |
| Spitze L | `build/models/nasel.glb` | 2.684 | 2048 × 1024 | 475 | lack, metall | `nasel` | Farbgrenze, Fugen und Nieten gebacken, Fußring als Geometrie |
| Spitze M | `build/models/nasem.glb` | 2.300 | 2048 × 1024 | 346 | lack, metall | `nasem` | Farbgrenze, Fugen und Nieten gebacken, Fußring als Geometrie |
| Spitze S | `build/models/nases.glb` | 1.468 | 1024 × 512 | 182 | lack, metall | `nases` | Farbgrenze, Fugen und Nieten gebacken, Fußring als Geometrie |
| Triebwerk „Orkan“ | `build/models/orkan.glb` | 10.136 | 2048 × 2048 | 3.030 | metall | `orkan` | Vier Glocken im Kreuz: links und rechts die großen, vorn und hinten die kürzeren aus der Mitte der Vorlage |
| Triebwerk „Passat“ | `build/models/passat.glb` | 8.822 | 2048 × 2048 | 3.065 | metall | `passat` | Kugeltanks und acht Streben als Geometrie |
| Atomtriebwerk „Polarlicht“ | `build/models/polarlicht.glb` | 6.076 | 2048 × 2048 | 2.141 | lack, metall | `polarlicht` | Reaktor und Kühlrippen als Geometrie |
| Rover „Käfer“ | `build/models/rover.glb` | 8.504 | 2048 × 2048 | 1.515 | gummi, kunststoff, lack, metall | `rover` | Rover als eigener Knoten. Steht 0,1 m höher als gezeichnet, damit die Räder auf dem Boden stehen. Leer bleibt gestell.glb zurück |
| Satellit | `build/models/sat.glb` | 3.148 | 2048 × 1024 | 982 | kunststoff, lack, metall | `sat` | Folie zerknittert gebacken, Zellen der Solarflügel gebacken. Leer bleibt gestell.glb zurück |
| Hitzeschild L | `build/models/schildl.glb` | 2.012 | 2048 × 1024 | 665 | gummi, metall | `schildl` | Kacheln gebacken, Schale als Geometrie |
| Hitzeschild M | `build/models/schildm.glb` | 1.724 | 1024 × 1024 | 410 | gummi, metall | `schildm` | Kacheln gebacken, Schale als Geometrie |
| Fallschirm | `build/models/schirm.glb` | 1.554 | 1024 × 512 | 116 | metall, stoff | `schirm` | Zwölf Bahnen, abwechselnd rot und creme, Nähte gebacken |
| Großfallschirm | `build/models/schirmg.glb` | 1.554 | 1024 × 512 | 135 | metall, stoff | `schirmg` | Zwölf Bahnen, abwechselnd rot und creme, Nähte gebacken |
| Seitenfallschirm | `build/models/schirmr.glb` | 1.536 | 512 × 512 | 104 | lack, metall | `schirmr` | Trommel mit Klappdeckel, Spannband und Halter |
| Kapsel „Spatz“ | `build/models/spatz.glb` | 5.422 | 2048 × 1024 | 672 | glas, gummi, kunststoff, lack, metall | `spatz` | Fenster mit echtem Rahmen, Scheibe und Helm dahinter; Luke auf der Rückseite |
| Spektrometer | `build/models/spektro.glb` | 846 | 512 × 512 | 115 | glas, kunststoff, lack, metall | `spektro` | Goldfolie zerknittert gebacken, Trichter hohl |
| Stationskern „Nest“ | `build/models/station.glb` | 9.052 | 2048 × 2048 | 936 | glas, gummi, kunststoff, lack, metall | `station` | Acht Fenster mit Rahmen, Kupplung oben. Leer: station_leer.glb |
| Stationskern „Nest“, leer | `build/models/station_leer.glb` | 1.672 | 2048 × 2048 | 546 | metall | `station, leer` | Zustand nach dem Abladen |
| Thermometer | `build/models/thermo.glb` | 764 | 512 × 256 | 100 | kunststoff, lack, metall | `thermo` | Skala und Säule auf beiden Seiten |
| Tank L-4 | `build/models/tl4.glb` | 3.188 | 2048 × 2048 | 875 | lack, metall | `tl4` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank L-8 | `build/models/tl8.glb` | 3.548 | 2048 × 2048 | 1.091 | lack, metall | `tl8` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank M-2 | `build/models/tm2.glb` | 2.288 | 2048 × 1024 | 509 | lack, metall | `tm2` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank M-4 | `build/models/tm4.glb` | 2.836 | 2048 × 1024 | 641 | lack, metall | `tm4` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank M-8 | `build/models/tm8.glb` | 3.196 | 2048 × 2048 | 844 | lack, metall | `tm8` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank S-2 | `build/models/ts2.glb` | 1.404 | 1024 × 512 | 246 | lack, metall | `ts2` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank S-4 | `build/models/ts4.glb` | 1.772 | 1024 × 1024 | 299 | lack, metall | `ts4` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Frachtmodul Vorräte | `build/models/vorrat.glb` | 2.772 | 2048 × 1024 | 691 | lack, metall | `vorrat` | Feld mit Dose als Schild, Griffe als Geometrie. Leer: vorrat_leer.glb |
| Frachtmodul Vorräte, leer | `build/models/vorrat_leer.glb` | 1.672 | 2048 × 2048 | 471 | metall | `vorrat, leer` | Zustand nach dem Abladen |
| Triebwerk „Zephir“ | `build/models/zephir.glb` | 3.278 | 1024 × 512 | 588 | metall | `zephir` | Spannringe als Geometrie, Kühlröhrchen gebacken |
<!-- /tabelle -->

## Noch offen

1. Basisgebäude und Props
2. Cockpit und Besatzung mit Skelett
3. Planeten mit drei Stufen
4. Einbau in Montagehalle, Flug und Cockpit, danach Messung der Bildrate
