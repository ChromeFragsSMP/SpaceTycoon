# Modelle aus Blender

Stand: alle 51 Bauteile des Baukastens, fünf leere Nutzlasten und sieben Verkleidungen, dazu 35 Modelle für Basen, Orbitalstation und Kleinsatellit, vier für die Besatzung, 20 fürs Cockpit, 21 Himmelskörper, 18 fürs Raumfahrtzentrum, sieben Proben und 15 Fundstücke, zusammen 183. Bauweise und Aufruf stehen in [assets/blender/README.md](../assets/blender/README.md), der direkte Vergleich mit drehbarem Modell in [`modelle.html`](../modelle.html).

Das Spiel zeigt diese Modelle, siehe „Einbau ins Spiel“. Die Zeichnungen bleiben als Rückfall.

## Vorlagen und Vergleich

Maßstab: 1 Zelle = 0,5 m. Vorlage ist jeweils die Zeichnung in `js/render/rocketart.js`, bei Basen und Station in `js/render/baseart.js`, bei Menschen in `js/render/people.js`, beim Raumfahrtzentrum in `js/render/spaceport.js`, bei Proben und Fundstücken in `js/render/itemart.js`. Bordanzug und Sitz ersetzen das bisherige Körpermodell aus `js/ego/crew.js`, die Teile des Cockpits die Netze aus `js/ego/cockpit-scene.js`. Zufall steckt nur in den Knicken der Goldfolie (Biene, Spektrometer, Satellit, Kleinsatellit) und im Gestein der Mine, mit festem Startwert. Deckung heißt: gemeinsame Fläche beider Umrisse geteilt durch ihre Gesamtfläche, in der Seitenansicht gemessen. Rund ein Prozent entfällt auf den weichen Rand der alten Zeichnung.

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

**Basis, über Tage**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Kommandozentrale | aufgeschnittene Kuppel mit rotem Band, Pulte, Schirme, Schüssel | 5 × 4 m | 99,1 % | gleiches Objekt, vordere Hälfte der Kuppel fehlt wie im Querschnitt |
| Solarfeld | zwei gekippte Tafeln auf Pfosten | 5 × 4 m | 91,5 % | gleiches Objekt, die Tafeln sind 2,3 m tief |
| Lager | Wellblechhalle, offenes Tor, drei Kisten | 5 × 4 m | 99,7 % | gleiches Objekt, besser gebaut |
| Labor | aufgeschnittene Kuppel, Arbeitstisch mit Kolben, Schirm | 5 × 4 m | 99,6 % | gleiches Objekt, besser gebaut |
| Eisbohrer | Bohrturm, roter Kopf, Schnecke, blauer Tank | 5 × 4 m | 86,1 % | gleiches Objekt. Vier Beine statt zwei, dazu Fußplatten |
| Gewächshaus | Glaskuppel, zwei Etagen Beete | 5 × 4 m | 98,8 % | gleiches Objekt, besser gebaut |
| Raffinerie | Kugeltank, zwei Kolonnen, Leitungen | 5 × 4 m | 97,7 % | gleiches Objekt, besser gebaut |
| Startrampe | Platte mit Warnstreifen, Gittermast mit Arm, Tank | 5 × 4 m | 88,3 % | gleiches Objekt. Mast mit vier Beinen, dazu Plattform und Zuleitung |
| Rover-Garage | Halle mit Rolltor, rotes Band | 5 × 4 m | 99,9 % | gleiches Objekt. Den Rover liefert `rover.glb` |
| Helium-3-Sammler | rotes Kettenfahrzeug, zwei Tanks, Schaufel | 5 × 4 m | 96,3 % | gleiches Objekt, besser gebaut |
| Hotel „Zur Aussicht“ | Haus mit neun Fenstern, rotes Dach, kleine Glaskuppel | 5 × 4 m | 99,3 % | gleiches Objekt, besser gebaut |
| Biergarten | Baum und zwei Tische unter Glas, Lichterkette | 5 × 4 m | 97,0 % | gleiches Objekt, der Baum überragt das Glas, siehe unten |

**Basis, unter Tage**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Wohnquartier | vier Kojen, Leiter, Bild | 5 × 4 m | 99,3 % | gleiches Objekt, besser gebaut |
| Lager unter Tage | zwei Regalböden mit Kisten | 5 × 4 m | 99,3 % | gleiches Objekt. Jede Kiste hat festen Platz, das Spiel blendet drei Gruppen ein |
| Labor unter Tage | Arbeitstisch mit Kolben, Schirm, Pult | 5 × 4 m | 99,3 % | gleiches Objekt, besser gebaut |
| Gewächshaus unter Tage | zwei Etagen Beete | 5 × 4 m | 99,3 % | gleiches Objekt, besser gebaut |
| Erzmine | Stollen, Holzausbau, Erzadern, Lore auf Schienen | 5 × 4 m | 95,7 % | gleiches Objekt, besser gebaut |
| Schmelze und Druckerei | Ofen mit Kamin, Drucker mit Werkstück | 5 × 4 m | 99,3 % | gleiches Objekt, besser gebaut |
| Raffinerie unter Tage | wie über Tage, im Raum | 5 × 4 m | 99,3 % | gleiches Objekt, besser gebaut |
| Kernreaktor | Kessel mit vier Stäben, zwei Kühlleitungen, Strahlenzeichen | 5 × 4 m | 99,3 % | gleiches Objekt, besser gebaut |

**Verbindungen und Baustelle**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Verbindungsrohr | helles Rohr | 1,2 × 0,75 m | 97,3 % | gleiches Objekt, besser gebaut |
| Durchgang unter Tage | heller Rahmen, innen dunkel | 0,5 × 1,45 m | 99,9 % | gleiches Objekt, besser gebaut |
| Einstiegsschacht | zwei helle Wangen, innen dunkel | 0,9 × 1,2 m | 100,0 % | gleiches Objekt, besser gebaut |
| Schacht mit Leiter | wie oben, dazu goldene Sprossen | 0,9 × 0,75 m | 88,1 % | gleiches Objekt, die Sprossen haben jetzt Holme |
| Baugerüst | goldene Stangen, Tafel mit Balken | 5 × 4 m | 98,6 % | gleiches Objekt, dazu eine hintere Stangenreihe |

**Orbit**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Stationsmodul 1 | liegende Tonne, petrolfarbenes Band, zwei Fenster | 3,4 × 2,7 m | 98,9 % | gleiches Objekt, Fenster auch hinten |
| Stationsmodul 2 | liegende Tonne, rotes Band, zwei Fenster | 4,6 × 3,5 m | 99,1 % | gleiches Objekt, Fenster auch hinten |
| Stationsmodul 3 | liegende Tonne, goldenes Band, zwei Fenster | 3,4 × 2,7 m | 98,9 % | gleiches Objekt, Fenster auch hinten |
| Stationsmodul 4 | liegende Tonne, petrolfarbenes Band, zwei Fenster | 4,6 × 3,5 m | 99,1 % | gleiches Objekt, Fenster auch hinten |
| Stationsmodul 5 | liegende Tonne, rotes Band, zwei Fenster | 3,4 × 2,7 m | 98,9 % | gleiches Objekt, Fenster auch hinten |
| Andockstutzen | Stahlkasten | 1,4 × 1,3 m | 92,8 % | bewusste Abweichung: rund statt eckig, mit Fangtrichter |
| Stationsgang | Stahlkasten | 0,6 × 1,2 m | 100,0 % | gleiche Maße, runder Faltenbalg |
| Positionslicht | rote Leuchte | 0,36 × 0,36 m | 92,9 % | gleiches Objekt, besser gebaut |
| Stationsflügel | Mast mit zwei blauen Tafeln | 4,2 × 11 m | 98,2 % | gleiches Objekt, besser gebaut |
| Kleinsatellit | goldener Würfel, zwei blaue Flügel, Radom mit Antenne | 7,8 × 2,92 m | 97,3 % | gleiches Objekt, besser gebaut |

**Raumfahrtzentrum**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Montagehalle | helle Halle, hohes Rolltor, rotes Feld mit Wappen, Kran auf dem Dach | 48 × 53,2 m | 99,2 % | gleiches Objekt, besser gebaut. Tor aus einzelnen Lamellen, Halle dahinter begehbar tief |
| Startturm | rotes Gitter, drei Arme, Aufzug, Dachkran | 10,6 × 32,6 m | 77,9 % | gleiches Objekt. Zwei Gitterebenen, dazu Leiter und Geländer. Das Spiel stapelt so viele Felder, wie die Rakete hoch ist |
| Startplatte | flache Platte, dunkler Flammengraben | 72 × 5,14 m | 98,9 % | gleiches Objekt, besser gebaut |
| Flutlicht | Mast, Kasten mit zwei Lampen | 2,6 × 14,4 m | 88,6 % | gleiches Objekt, dazu Steigbolzen und Fußplatte |
| Warnlicht | roter Punkt | 1 × 1,1 m | 89,4 % | gleiches Objekt, dazu ein Sockel. Blinkt auf Halle, Turm und Antenne |
| Wasserturm | Kugel mit rotem Band und Wappen auf Beinen | 10,4 × 23,7 m | 91,4 % | gleiches Objekt. Sechs Beine mit Verspannung, Mannloch oben |
| Kugeltank Sauerstoff | Kugel auf Beinen, petrolfarbenes Band, Aufschrift O2 | 8 × 9,4 m | 96,3 % | gleiches Objekt, dazu Fußplatten und Ablaufrohr |
| Kugeltank Kerosin | wie oben, rotes Band, Aufschrift RP1 | 8 × 9,4 m | 96,3 % | wie oben |
| Kontrollzentrum | zwei Geschosse, Fensterband, große und kleine Schüssel, Antenne | 44,1 × 32,5 m | 98,0 % | gleiches Objekt, besser gebaut |
| Forschungslabor | zwei Fensterreihen, Sternwarte mit Fernrohr, drei Reagenzgläser | 40 × 23,4 m | 96,4 % | gleiches Objekt, besser gebaut |
| Auftragsbüro | Haus mit rotem Walmdach, Leuchttafel, Rohrpost, Briefkasten | 33,6 × 18,2 m | 97,2 % | gleiches Objekt, besser gebaut. Im Sandbox-Modus steht „ERFOLGE“ auf der Tafel |
| Raumfahrtmuseum | Tempel mit sechs Säulen, Giebel mit Wappen, Rakete davor | 43,9 × 22,5 m | 98,4 % | gleiches Objekt, besser gebaut |
| Astronautenquartier | flacher Bau, Zentrifuge am Ausleger | 41,2 × 13,4 m | 91,8 % | gleiches Objekt. Die Zentrifuge dreht sich jetzt wirklich, statt nur schmaler zu werden |
| Tieflader | Zugmaschine mit Tank, rotes Band | 15,6 × 3,1 m | 95,6 % | gleiches Objekt. Tank rund, Fahrerhaus mit schräger Scheibe |
| Dienstbus | gelber Bus, Fensterband | 8,4 × 2,6 m | 95,3 % | gleiches Objekt, einzelne Fenster, Zierstreifen |
| Laubbaum, 10 m | Stamm, vier runde Kronen | 8 × 10,2 m | 96,6 % | gleiches Objekt, Laubballen statt Kreise |
| Tanne, 10 m | vier Etagen, Stamm | 5 × 10,6 m | 94,3 % | gleiches Objekt, gezackter Rand |
| Kaktus, 4 m | Säule mit zwei Armen | 2,5 × 4,34 m | 92,3 % | gleiches Objekt, dazu Rippen und Blüten |

**Proben**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Brocken | Kantiger Stein mit Körnern | Bild | 87,8 % | gleiches Objekt, unregelmäßige Bruchflächen |
| Sand | Haufen mit dunkler Flanke | Bild | 95,4 % | gleiches Objekt, besser gebaut |
| Kugel | Kugel mit Ringen, dunkle Seite unten rechts | Bild | 99,0 % | gleiches Objekt, besser gebaut |
| Platten | drei versetzte Platten | Bild | 78,3 % | gleiches Objekt, besser gebaut, um 36 Grad zum Betrachter geneigt |
| Kristalle | drei Kristalle auf dunklem Grund | Bild | 85,6 % | gleiches Objekt, sechskantig |
| Eis | kantiger Eisbrocken mit hellen Adern | Bild | 81,0 % | gleiches Objekt, unregelmäßige Bruchflächen |
| Metall | kantiger Brocken, helle Linien | Bild | 79,3 % | gleiches Objekt, Linienmuster wie bei Eisenmeteoriten |

**Fundstücke**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Autoschlüssel | Schlüssel mit Ring | Bild | 90,5 % | gleiches Objekt, besser gebaut |
| Golfball | Kugel mit Punkten | Bild | 98,8 % | gleiches Objekt, echte Dellen |
| Gartenzwerg | Zipfelmütze, Bart, Spaten | Bild | 81,3 % | gleiches Objekt, dazu Arme, Gürtel und Brauen |
| Toaster | Kasten, rotes Band, zwei Scheiben | Bild | 97,7 % | gleiches Objekt, dazu Hebel und Füße |
| Sonnencreme | schräge Tube, rote Kappe, 50000 | Bild | 98,5 % | gleiches Objekt, besser gebaut |
| Wäscheleine | zwei Pfosten, zwei Socken | Bild | 71,6 % | gleiches Objekt, schmalere Pfosten mit Fuß, dafür Socken mit Ferse |
| Wegweiser | Pfeiltafel auf Pfahl | Bild | 96,8 % | gleiches Objekt, besser gebaut |
| Grillzange | zwei Arme, Bratgut | Bild | 87,7 % | gleiches Objekt, dazu gummierte Griffe |
| Angelhocker | Klapphocker, Angel, Eisloch | Bild | 81,2 % | gleiches Objekt, dazu Pose und Rolle |
| Telefonzelle | gelbe Zelle mit Hörer | Bild | 98,2 % | gleiches Objekt, dazu Aufschrift TELEFON |
| Briefkasten | gelber Kasten auf Fuß | Bild | 98,1 % | gleiches Objekt, besser gebaut |
| Duschvorhang | gestreifter Vorhang an Stange | Bild | 98,4 % | gleiches Objekt, echte Falten |
| Urkunde | schräges Blatt mit Zeilen | Bild | 99,8 % | gleiches Objekt, dazu ein Siegel |
| Sprungbrett | Sockel, Brett, Geländer | Bild | 84,3 % | gleiches Objekt. Geländer hat jetzt zwei Pfosten, dazu eine Leiter |
| Heizkörper | sechs Rippen, roter Griff | Bild | 92,8 % | gleiches Objekt, dazu Füße und Querrohre |

**Besatzung**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Raumanzug | weißer Anzug, runder Helm mit goldenem Visier, Tornister, Antenne, Streifen in der Berufsfarbe | 0,95 × 2,02 m | 93,5 % | gleiches Objekt. Das Brustgerät sitzt jetzt vorn und steht 4 cm vor |
| Bewohner | großer runder Kopf, Hemd in der Berufsfarbe, dunkle Hose | 0,53 × 1,85 m | 89,9 % | gleiches Objekt, dazu zweiter Arm, Hände und Schuhe |
| Bordanzug mit offenem Helm | sitzende Figur im weißen Anzug, vorn offener Helm, hochgeklapptes Visier | 0,9 × 1,21 m | 89,8 % | gleiches Objekt, Stoff mit Falten, Beine aus einem Guss |
| Pilotensitz | Sitz mit vier Lehnenpolstern, Kopfstütze, Griffstange | 0,66 × 1,18 m | 91,7 % | gleiches Objekt, dazu Träger und Stangen, siehe unten |

**Cockpit**

| Bauteil | Silhouette der Vorlage | Breite × Höhe | Deckung | Befund |
|---|---|---|---:|---|
| Fensterrahmen der Kanzel | zwanzig dunkle Holme mit Nieten, vorn Fensterkreuz | 2,9 × 1,46 m | 99,4 % | gleiches Objekt, dazu Stoßfugen |
| Scheiben der Kanzel | sechs Scheiben zwischen den Holmen | 2,8 × 1,36 m | 100,0 % | gleiches Objekt |
| Seitenwände und Brüstung | helle Wände, Streifen in Petrol, dunkle Brüstung, Tafeln mit Schlitzen | 2,8 × 2,18 m | 99,8 % | gleiches Objekt, besser gebaut |
| Decke und Dachschrägen | flache Mitte, zwei Schrägen, vorn spitz zulaufend | 2,24 × 0,4 m | 99,9 % | gleiches Objekt, besser gebaut |
| Boden aus Trittblech | Trittblech mit Rauten | 2,84 × 0 m | 100,0 % | gleiches Objekt, besser gebaut |
| Rückwand | helle Rückwand, zwei Tafeln mit Schlitzen | 2,84 × 2,22 m | 100,0 % | gleiches Objekt, besser gebaut |
| Rundluke mit Handrad | Stahlwulst, Deckel in Petrol, zwölf Schrauben, Messingrad | 1,01 × 1,01 m | 99,4 % | gleiches Objekt, das Rad dreht sich |
| Staufächer | dunkler Kasten, drei Klappen, Stahlleiste | 2,76 × 0,5 m | 100,0 % | gleiches Objekt, besser gebaut |
| Leitungen und Haltegriffe | Messingrohr, Stahlrohr, roter Haltebügel | 2,72 × 0,8 m | 85,4 % | gleiches Objekt, dazu Rohrschellen, siehe unten |
| Notfallkasten und Bordapotheke | roter Kasten mit Riegel, daneben ein heller | 2,64 × 0,26 m | 100,0 % | gleiches Objekt, dazu Klappenfuge und Scharniere |
| Deckenpult | dunkler Kasten mit Lampen und Schaltern, Stahlleiste | 0,78 × 0,13 m | 100,0 % | gleiches Objekt, jede Lampe hat eine Fassung |
| Hauptpult | Blendschutz, schräge Front mit drei Bildschirmen, roter Knopf im Messingring, dunkler Sockel | 1,38 × 0,94 m | 99,8 % | gleiches Objekt, Lampen in Fassungen, Bildschirme eingelassen |
| Gravuren am Pult | dreizehn dunkle Schilder mit heller Schrift | 1,26 × 0,13 m | 96,6 % | gleiches Objekt, Schrift erhaben |
| Seitenpulte | Platte in Petrol auf dunklem Fuß, kleiner Bildschirm | 2,68 × 0,86 m | 100,0 % | gleiches Objekt, der Bildschirm hat jetzt einen Hals |
| Sitz des Kommandanten | Lehne aus vier Polstern, zwei Armlehnen auf Stützen | 0,86 × 1,21 m | 86,3 % | gleiches Objekt, dazu Fuß und Rückenschale, siehe unten |
| Schubhebel mit Handschuh | Stange mit rotem Quergriff, schwarzer Handschuh, heller Ärmel mit rotem Bund | 0,19 × 0,23 m | 97,9 % | gleiches Objekt, besser gebaut |
| Steuerknüppel mit Handschuh | wie oben, rechte Hand | 0,18 × 0,22 m | 97,8 % | gleiches Objekt, besser gebaut |
| Meldelampe | kleine gefaste Linse | 0,02 × 0,01 m | 100,0 % | gleiches Objekt, dazu Rippen |
| Kippschalter | schlanker Knebel mit Kopf | 0,01 × 0,03 m | 98,9 % | gleiches Objekt, besser gebaut |
| Triebwerksgondeln außen | kurze Glocke mit Flügel, zwei Schlitze | 3,36 × 0,29 m | 99,5 % | gleiches Objekt, besser gebaut |

**Himmelskörper**

Vorlage ist hier das Netz, das `js/ego/planet.js` im Cockpit rechnet. Alle sind Kugeln, deshalb sagt der Umriss wenig. Zusätzlich steht der mittlere Farbunterschied je Bildpunkt dabei, 0 % wäre identisch, gemessen bei gleichem Blick und gleicher Sonne ohne Luftsaum. Befund bei allen: gleiches Objekt, besser gebaut.

| Welt | Merkmale der Vorlage | Deckung nah / mittel / fern | Farbunterschied |
|---|---|---:|---:|
| Merkur | grau, dicht verkratert, helles Becken Caloris | 99,9 / 99,9 / 99,7 % | 2,4 % |
| Venus | sandfarbene Dunststreifen | 99,9 / 99,9 / 99,7 % | 3,7 % |
| Erde | Meere, grüne und gelbe Länder, weiße Pole, Wolken | 99,8 / 99,8 / 99,7 % | 3,1 % |
| Mond | hellgrau, dunkle Maria, dicht verkratert | 99,9 / 99,9 / 99,8 % | 2,3 % |
| Mars | rostrot, helle Dünen, dunkler Canyon | 99,9 / 99,9 / 99,8 % | 3,0 % |
| Phobos | braungrau, tief verkratert | 100,0 / 99,9 / 99,6 % | 3,0 % |
| Deimos | sandfarben, sanfte Krater | 100,0 / 99,9 / 99,7 % | 2,5 % |
| Ceres | grau, einzelne große Krater, Salzfleck | 99,9 / 99,9 / 99,7 % | 2,5 % |
| Jupiter | rostrote und helle Bänder, Großer Roter Fleck | 99,9 / 99,9 / 99,6 % | 3,5 % |
| Io | schwefelgelb, dunkle Vulkanfelder | 99,9 / 99,9 / 99,8 % | 2,0 % |
| Europa | weißes Eis, rotbraune Risse, braunes Feld | 99,9 / 99,9 / 99,7 % | 2,2 % |
| Ganymed | hellgrau, Furchen, Polkappen | 99,9 / 99,9 / 99,7 % | 2,3 % |
| Kallisto | grau, übersät mit Kratern | 99,9 / 99,9 / 99,7 % | 3,5 % |
| Saturn | blasse Bänder, breite Ringe mit Lücke | 99,6 / 99,6 / 99,6 % | 1,5 % |
| Enceladus | schneeweiß, blaue Streifen | 99,9 / 99,9 / 99,8 % | 1,8 % |
| Titan | orangefarbener Dunst | 99,9 / 100,0 / 99,8 % | 3,6 % |
| Uranus | weißblau, weiche grüne Bänder | 99,9 / 99,9 / 99,6 % | 3,2 % |
| Miranda | grau, Risse und Krater | 99,9 / 99,9 / 99,8 % | 2,4 % |
| Neptun | kräftig blau, helle Streifen | 99,9 / 99,9 / 99,6 % | 3,5 % |
| Triton | hellgrau, große weiße Polkappe | 100,0 / 99,9 / 99,7 % | 2,1 % |
| Pluto | braun, heller Fleck Sputnik Planitia | 99,9 / 99,9 / 99,7 % | 2,5 % |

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

**Ganze Anlagen**

| Anlage | Deckung |
|---|---:|
| Musterbasis, zehn Module mit Gängen und Schächten | 99,1 % |
| Orbitalstation, voll ausgebaut | 98,6 % |
| Cockpit, Blick des Piloten | 100,0 % |
| Besatzung im Cockpit, mit Sitz | 91,4 % |

**Haltungen der Besatzung**

| Haltung | Deckung |
|---|---:|
| Raumanzug, geht | 77,4 % |
| Raumanzug, hebt auf | 69,8 % |
| Raumanzug, schwebt | 91,6 % |
| Raumanzug, sitzt im Rover | 92,3 % |
| Bewohner, geht | 73,6 % |
| Bewohner, sitzt | 84,8 % |
| Bewohner, greift im Stand | 87,8 % |
| Bordanzug, tippt | 89,0 % |
| Bordanzug, schaut zum Fenster | 89,7 % |

**Landebein:** Die gezeichneten Rohre ändern ihre Länge beliebig. Drei echte Rohre passen nur ineinander, wenn sie etwa gleich lang sind. Eingeklappt ist deshalb mehr Rot und weniger Stahl zu sehen. Die Stütze müsste sich auf ein Zehntel verkürzen, stattdessen klappt ein Strebenpaar nach oben. Fuß, Gelenk und Endlage stimmen überein. Bei so schmalen Teilen kosten wenige Zentimeter viel Deckung.

**Räume und Kuppeln:** Das Spiel zeigt Basen im Querschnitt. Räume unter Tage sind deshalb vorn offen, Kommandozentrale und Labor haben eine aufgeschnittene Kuppel mit dicker Schnittkante. Die Tiefe beträgt 2,4 m, die Besatzung läuft in der Mitte.

**Biergarten:** Der Baum ragt wie gezeichnet über die Glaskuppel hinaus. In der Seitenansicht fällt das nicht auf, von schräg oben steckt er im Glas. Soll er hineinpassen, müsste er ein Viertel kleiner werden.

**Bewegliche und leuchtende Teile** sind eigene Knoten: `_licht` für alles, was nur eingeschaltet leuchtet, dazu Schüssel, Solartafeln, Bohrer, Lore, Druckkopf, Werkstück, Kistenstapel und Fortschrittsbalken. Das Gestein der Mine ist ebenfalls getrennt, damit das Spiel es je nach Himmelskörper einfärben kann.

**Besatzung:** Gezeichnet ist nur die Seitenansicht, dazu das Porträt von vorn. Schultern, Hände und Rücken sind daraus abgeleitet. Alle sechs Frisuren, drei Brauen, zwei Bärte und die Brille aus dem Porträt gibt es als eigene Knoten.

- Beim Aufheben sinkt die gezeichnete Figur samt Füßen in den Boden. Das Modell geht in die Knie.
- Beim Gehen hebt und senkt sich die Hüfte, damit immer ein Fuß den Boden berührt.
- Liegende sind mit dem Gesicht nach unten gezeichnet. Das Modell liegt auf dem Rücken.
- Die Düsenflamme bleibt Sache des Spiels, sie sitzt an den zwei Düsen unter dem Tornister.
- Kopfstütze und Lehne des Pilotensitzes schwebten bisher. Sie hängen jetzt an Stangen und Träger.

**Cockpit:** Die Vergleichsseite baut den heutigen Raum mit dem Code des Spiels und zerlegt ihn in dieselben Teile. Alle Modelle haben das Auge des Piloten als Ursprung und passen unverschoben in die Szene.

![Cockpit: links heute, rechts die Modelle aus Blender](vergleich/cockpit-blender.jpg)

- **Geteilt** ist nach Aufgabe: sechs Teile Raum, fünf Einbauten, vier Pulte mit Schildern, Sitz, zwei Hebel, Lampe, Schalter, Gondeln. So lädt später nur nach, was gebraucht wird.
- **Eigene Knoten** haben Stufenknopf, Schubhebel, Steuerknüppel, Handschuhe und das Rad der Luke.
- **Bleibt beim Spiel:** Bilder auf den Schirmen, Farbe der 121 Lampen, Stellung der 44 Schalter, Namensschilder, Strahl der Gondeln.
- **Tafeln** haben dieselben Fugen am selben Ort wie die gemalte Vorlage, jetzt mit echter Tiefe. Schmutzflecken und Kratzer der Vorlage gibt es nicht mehr, nur abgestoßene Kanten. Unter aufgesetzten Tafeln liefen die gemalten Fugen durch, das ist behoben.
- **Rohre und Sitz** schwebten. Die Rohre halten jetzt Schellen, der Sitz steht auf einem Fuß wie bei der Besatzung. Das kostet Deckung, vom Piloten aus sieht man es kaum.
- **Roter Kasten und Bügel** trugen Stoffmuster. Der Kasten ist jetzt lackiert, Bügel und Griffe sind aus Gummi, wie es der Leitfaden für Griffe vorsieht.

**Himmelskörper:** Startwerte, Zonen und Farbrampen sind die des Spiels, deshalb liegt jedes Merkmal am alten Ort.

- **Relief:** Krater und Berge stehen jetzt wirklich im Netz. Die kleinsten Krater hatten bisher nur Farbe, jetzt auch Tiefe in der Normalkarte. An der Schattengrenze wirkt die Oberfläche dadurch schärfer.
- **Stufen:** alle drei teilen sich die Karten, beim Wechsel ändert sich nur der Umriss.
- **Shader geblieben** sind Luftsaum, Dunst am Rand, Stadtlichter und der Schatten auf den Ringen.
- **Farbton:** Dunkle, satte Farben wirken eine Spur kräftiger, am deutlichsten bei Pluto und Neptun. Der Shader im Spiel rechnet Palettenfarben nur ungefähr in Licht um, der Lader genau.
- **Erde und Europa** haben im Spiel denselben Startwert. Das bleibt so, sonst lägen Kontinente oder Risse woanders. Zonen und Farben unterscheiden sie deutlich.
- **Grenze:** Eine Karte hat höchstens 2048 Bildpunkte, das sind 680 je Würfelseite. Ganz nah am Boden rechnet das Spiel heute 1024 je Seite. Für den Blick aus der Ferne genügen die Karten, für den Tiefflug sollte beim Einbau die gerechnete Himmelskuppel bleiben.

## Budget

| Grenze | Ist |
|---|---|
| Hero unter 50.000 Dreiecke | Mondfalke 49.914 für die ganze Rakete, inklusive doppelter Teile und Verkleidung |
| Anbauteile unter 10.000 | höchstens 9.052 (Station Nest), nur das Triebwerk Orkan mit vier Glocken liegt bei 10.136 |
| Gebäude unter 10.000 | höchstens 5.188 (Stationsmodul 2), die Musterbasis mit zehn Modulen hat 28.874, die volle Orbitalstation 31.084 |
| Raumfahrtzentrum, Proben, Fundstücke unter 10.000 | höchstens 4.346 (Forschungslabor) und 2.744 (Probe: Kugel) |
| Besatzung, eigene Grenze 20.000 | Raumanzug 13.086, Bewohner 13.004 (davon je Person 8.000 bis 9.400 sichtbar), Bordanzug 18.070, Pilotensitz 3.616 |
| Cockpit | 59.780 Dreiecke für alles mit 121 Lampen und 44 Schaltern, bisher 104.446. Größtes Teil ist der Fensterrahmen mit 7.100. Laden einmalig 7,2 MB |
| Himmelskörper, feinste Stufe unter 60.000 | höchstens 45.934, mittlere Stufe 8.734, gröbste 1.794. Ecken im gleichen Schritt: 22.969, 4.369, 899. Gasriesen 21.544. Dazu 5.840 für die Wolken der Erde und 288 für die Ringe |
| Karten höchstens 2048 px | eingehalten, 200 Bildpunkte je Meter, beim Orkan 170, bei Gebäuden 100, im Raumfahrtzentrum 16 bis 150 je nach Größe, bei der Besatzung 400 bis 560, im Cockpit 400 für den Raum, 700 in Griffnähe und 4000 für Schrift, Lampe und Schalter, bei Scheiben 100, bei Himmelskörpern 7,6 je Grad, bei den kleinen 5,7 |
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

Eine Welt lädt 0,9 bis 7,3 MB, alle 21 zusammen 105 MB. Das Spiel braucht höchstens drei zugleich.

Die drei größten Raketen liegen als Ganzes über 50.000. In der Seitenansicht zählt das nicht, dort entsteht aus jedem Teil einmal ein Bild.

## Bestand

Himmelskörper: Dreiecke je Stufe nah / mittel / fern. Alle Modelle, Karten und Skripte sind eigens für dieses Spiel erstellt, ohne fremde Vorlagen. Einzige Ausnahme sind die Schriften Michroma und B612 (beide SIL Open Font License) in den gebackenen Aufschriften.

<!-- tabelle -->
| Bauteil | Datei | Dreiecke | Karten (Farbe, Normalen; Verdeckung halb so groß) | kB | Klassen | Ersetzt | Bemerkung |
|---|---|---:|---|---:|---|---|---|
| Kapsel „Adler“ | `build/models/adler.glb` | 7.238 | 2048 × 2048 | 1.056 | glas, gummi, kunststoff, lack, metall | `adler` | Zwei Fenster mit Rahmen, Scheibe und Helm; Luke auf der Rückseite |
| Übergang L auf M | `build/models/alm.glb` | 2.100 | 2048 × 1024 | 745 | lack, metall | `alm` | Kegelstumpf aus acht Blechen |
| Übergang M auf S | `build/models/ams.glb` | 2.100 | 2048 × 1024 | 533 | lack, metall | `ams` | Kegelstumpf aus acht Blechen |
| Raumanzug | `build/models/anzug.glb` | 13.086 | 2048 × 2048 | 2.055 | gummi, kunststoff, lack, metall, stoff | `drawSuit()` | Skelett mit 13 Gelenken. Streifen in der Berufsfarbe sind ein eigener Knoten |
| Astronautenquartier | `build/models/astronautenquartier.glb` | 2.452 | 2048 × 2048 | 1.064 | gummi, kunststoff, lack, metall | `quarters()` | Zentrifuge dreht sich um die Hochachse. Buchstaben stehen auf einer Attika |
| Auftragsbüro | `build/models/auftragsbuero.glb` | 1.796 | 2048 × 2048 | 1.152 | glas, gummi, kunststoff, lack, metall | `office()` | Zwei Schilder: AUFTRÄGE und für den freien Modus ERFOLGE. Rohrpost aus Glas, Kapsel eigener Knoten |
| Basis-Bausatz | `build/models/basis.glb` | 3.228 | 2048 × 2048 | 1.183 | lack, metall | `basis` | Schleuse und Klammern als Geometrie. Leer: basis_leer.glb |
| Basis-Bausatz, leer | `build/models/basis_leer.glb` | 1.672 | 2048 × 2048 | 521 | metall | `basis, leer` | Zustand nach dem Abladen |
| Schweres Landebein | `build/models/beinl.glb` | 3.020 | 1024 × 1024 | 343 | gummi, lack, metall | `beinl` | Drei Rohre ineinander, damit das Bein wirklich in seine Länge passt. Animation: ausfahren |
| Landebein | `build/models/beins.glb` | 3.028 | 1024 × 512 | 275 | gummi, lack, metall | `beins` | Drei Rohre ineinander, damit das Bein wirklich in seine Länge passt. Animation: ausfahren |
| Bewohner | `build/models/bewohner.glb` | 13.004 | 2048 × 2048 | 2.338 | gummi, kunststoff, metall, stoff | `drawIndoor() und drawPortrait()` | Skelett mit 14 Gelenken. Sechs Frisuren, drei Brauen, zwei Bärte und Brille als eigene Knoten |
| Landekabine „Biene“ | `build/models/biene.glb` | 4.528 | 2048 × 1024 | 970 | glas, gummi, kunststoff, lack, metall | `biene` | Goldfolie zerknittert gebacken, Dreieckfenster und Luke als Geometrie |
| Biergarten | `build/models/biergarten.glb` | 4.878 | 2048 × 2048 | 1.153 | glas, gummi, kunststoff, lack, metall, stoff | `biergarten` | Kuppel aus Glas, Lichterkette getrennt schaltbar |
| Boden aus Trittblech | `build/models/boden.glb` | 2 | 2048 × 2048 | 934 | metall | `buildRoom(), Boden` | Die Rauten sind gebacken, das Netz ist eine Fläche |
| Booster „Böller“ | `build/models/boeller.glb` | 2.004 | 1024 × 1024 | 408 | lack, metall | `boeller` | Bänder, Feld, Funke und Schrift gebacken, Düse hohl |
| Kernbohrer | `build/models/bohrer.glb` | 1.276 | 512 × 512 | 180 | lack, metall | `bohrer` | Wendel als echte Schraubenfläche |
| Triebwerk „Bora“ | `build/models/bora.glb` | 7.334 | 2048 × 2048 | 1.868 | lack, metall | `bora` | Zwei Glocken, Pumpe und Leitungen dazwischen als Geometrie |
| Bordanzug mit offenem Helm | `build/models/bordanzug.glb` | 18.070 | 2048 × 2048 | 1.998 | glas, gummi, kunststoff, metall, stoff | `Crew.person(), Figur` | Skelett mit 8 Gelenken, sitzt immer. Kopf, Augen und Arme lassen sich auch einzeln stellen wie in crew.js |
| Seitenwände und Brüstung | `build/models/bordwand.glb` | 712 | 2048 × 2048 | 657 | lack, metall | `buildRoom(), Wände` | Nur von innen gebaut. Unter den aufgesetzten Tafeln ist die Wand offen |
| Probentresor | `build/models/box.glb` | 3.508 | 2048 × 1024 | 601 | lack, metall | `box` | Deckel mit Griffkreuz als Geometrie, vorn und hinten gleich |
| Ceres | `build/models/ceres.glb` | 45.662 / 8.694 / 1.688 | 1536 × 1056 | 4.217 | stoff | `Planet, ceres` | Salzflecken in der Farbkarte |
| Decke und Dachschrägen | `build/models/decke.glb` | 306 | 2048 × 1024 | 316 | lack, metall | `buildRoom(), Decke` | Nur von innen gebaut |
| Deckenpult | `build/models/deckenpult.glb` | 348 | 1024 × 1024 | 131 | lack, metall | `buildRoom(), Deckenpult` | Fassungen für 45 Meldelampen und 32 Kippschalter, beides setzt das Spiel ein |
| Deimos | `build/models/deimos.glb` | 45.810 / 8.708 / 1.694 | 1536 × 1056 | 4.221 | stoff | `Planet, deimos` | Halbe Kratertiefe, der Staub füllt sie |
| Dienstbus | `build/models/dienstbus.glb` | 1.800 | 2048 × 2048 | 728 | gummi, kunststoff, lack, metall | `street(), Bus` | Fenster, Räder und Lampen als Geometrie |
| Trennring L | `build/models/dl.glb` | 2.764 | 2048 × 2048 | 826 | lack, metall | `dl` | Warnband gebacken, 12 Sprengbolzen als Geometrie |
| Trennring M | `build/models/dm.glb` | 2.268 | 2048 × 1024 | 558 | lack, metall | `dm` | Warnband gebacken, 8 Sprengbolzen als Geometrie |
| Seitentrenner | `build/models/dr.glb` | 876 | 512 × 512 | 132 | lack, metall | `dr` | Zwei Schienen, dazwischen die Trennplatte mit vier Bolzen |
| Trennring S | `build/models/ds.glb` | 1.452 | 1024 × 512 | 266 | lack, metall | `ds` | Warnband gebacken, 4 Sprengbolzen als Geometrie |
| Eisbohrer | `build/models/eis.glb` | 2.256 | 1024 × 1024 | 662 | lack, metall | `eis` | Bohrkopf mit Schnecke als eigener Knoten, fährt 0,8 m auf und ab |
| Enceladus | `build/models/enceladus.glb` | 45.824 / 8.658 / 1.756 | 1536 × 1056 | 4.061 | stoff | `Planet, enceladus` | Streifen in Farbe und als Gräben |
| Erde | `build/models/erde.glb` | 45.658 / 8.652 / 1.710 | 2048 × 1408 | 5.867 | stoff, stoff_wolken | `Planet, erde` | Wolken als eigene Schale mit eigener Normalkarte, Meer glatter als Land. Stadtlichter rechnet das Spiel |
| Europa | `build/models/europa.glb` | 45.842 / 8.716 / 1.738 | 2048 × 1408 | 6.790 | stoff | `Planet, europa` | Risse in Farbe und als flache Gräben |
| Steuerring „Fink“ | `build/models/fink.glb` | 3.324 | 2048 × 1024 | 538 | kunststoff, metall | `fink` | Lampen und Anzeige als Geometrie, vorn und hinten gleich |
| Leitflosse | `build/models/flosse.glb` | 268 | 512 × 512 | 64 | lack, metall | `flosse` | Eine Hälfte gebaut, gespiegelt. Starr, ohne Ruder |
| Flutlicht | `build/models/flutlicht.glb` | 940 | 2048 × 1024 | 298 | gummi, kunststoff, metall | `floodlight()` | Strahler leuchten getrennt |
| Triebwerk „Föhn“ | `build/models/foehn.glb` | 5.286 | 2048 × 1024 | 1.446 | metall | `foehn` | Turbopumpen und Leitungen als Geometrie |
| Forschungslabor | `build/models/forschungslabor.glb` | 4.346 | 2048 × 2048 | 1.533 | glas, gummi, kunststoff, lack, metall | `lab()` | Fernrohr mit Kuppelspalt schwenkt. Tanks aus Glas, Füllung eigene Körper |
| Sprungbrett | `build/models/fund_brett.glb` | 340 | 1024 × 512 | 217 | gummi, lack, metall | `drawFind(), brett` | Sockel, federndes Brett, Geländer |
| Golfball | `build/models/fund_golfball.glb` | 1.020 | 1024 × 512 | 417 | kunststoff | `drawFind(), golfball` | Dellen gebacken |
| Heizkörper | `build/models/fund_heizung.glb` | 1.500 | 1024 × 1024 | 317 | kunststoff, lack, metall | `drawFind(), heizung` | Sechs Rippen, Rohr und Ventil |
| Angelhocker | `build/models/fund_hocker.glb` | 736 | 1024 × 512 | 233 | kunststoff, metall, stoff | `drawFind(), hocker` | Klapphocker, Angel mit Schnur, Eisloch |
| Briefkasten | `build/models/fund_kasten.glb` | 384 | 1024 × 512 | 156 | lack, metall | `drawFind(), kasten` | Schlitz mit Klappe und Zeichen |
| Wäscheleine | `build/models/fund_leine.glb` | 304 | 1024 × 512 | 243 | stoff | `drawFind(), leine` | Zwei linke Socken, zwei Klammern, zwei Pfosten |
| Wegweiser | `build/models/fund_schild.glb` | 176 | 1024 × 512 | 113 | lack, stoff | `drawFind(), schild` | Pfeiltafel mit zwei Schriftzeilen auf Holzpfahl |
| Autoschlüssel | `build/models/fund_schluessel.glb` | 620 | 512 × 512 | 112 | metall | `drawFind(), schluessel` | Ring, Halm und Bart in einem Guss |
| Toaster | `build/models/fund_toaster.glb` | 580 | 1024 × 1024 | 366 | gummi, kunststoff, lack, metall, stoff | `drawFind(), toaster` | Zwei Scheiben, Hebel, Drehknopf |
| Sonnencreme | `build/models/fund_tube.glb` | 464 | 512 × 512 | 126 | kunststoff, lack | `drawFind(), tube` | Tube mit Falz und Schraubdeckel, Aufschrift 50000 |
| Duschvorhang | `build/models/fund_vorhang.glb` | 1.536 | 1024 × 1024 | 464 | kunststoff, metall, stoff | `drawFind(), vorhang` | Echte Falten, Ringe an der Stange |
| Grillzange | `build/models/fund_zange.glb` | 686 | 512 × 512 | 160 | gummi, metall, stoff | `drawFind(), zange` | Zwei Arme mit Gelenk, Griffe gummiert |
| Telefonzelle | `build/models/fund_zelle.glb` | 316 | 1024 × 1024 | 452 | kunststoff, lack | `drawFind(), zelle` | Scheiben, Hörer und Dach als Geometrie |
| Urkunde | `build/models/fund_zettel.glb` | 392 | 512 × 512 | 53 | stoff | `drawFind(), zettel` | Gewölbtes Papier, Schrift und Unterschrift gebacken |
| Gartenzwerg | `build/models/fund_zwerg.glb` | 2.152 | 1024 × 1024 | 488 | gummi, kunststoff, lack, metall, stoff | `drawFind(), zwerg` | Zipfelmütze, Rauschebart, Spaten |
| Verbindungsrohr | `build/models/gang.glb` | 284 | 512 × 256 | 31 | lack | `drawBase(), Gang oben` | Liegendes Rohr mit Rippen, verbindet zwei Bodenplatten |
| Durchgang unter Tage | `build/models/gang_unten.glb` | 196 | 1024 × 512 | 225 | lack, metall | `drawBase(), Gang unten` | Durchgehender Kasten durch beide Seitenwände, Türnischen links und rechts |
| Ganymed | `build/models/ganymed.glb` | 45.728 / 8.650 / 1.736 | 2048 × 1408 | 7.074 | stoff | `Planet, ganymed` | Furchen als Gräben, dazu Krater |
| Rover-Garage | `build/models/garage.glb` | 186 | 2048 × 1024 | 273 | kunststoff, lack, metall, stoff | `garage` | Offenes Tor als echte Nische. Der Rover kommt aus rover.glb, bei Ausfahrt steht dort eine Kiste |
| Baugerüst | `build/models/geruest.glb` | 892 | 1024 × 512 | 270 | kunststoff, lack, metall | `drawModule(), Baustelle` | Balken als eigener Knoten mit Drehpunkt links: Breite 1 entspricht fertig |
| Leeres Gestell | `build/models/gestell.glb` | 1.576 | 2048 × 1024 | 340 | metall | `sat und rover, leer` | Zustand nach dem Abladen |
| Gewächshaus | `build/models/gewaechs.glb` | 4.072 | 2048 × 2048 | 1.149 | glas, kunststoff, lack, metall, stoff | `gewaechs` | Kuppel aus Glas als eigener Knoten, Pflanzenlicht getrennt schaltbar |
| Gewächshaus unter Tage | `build/models/gewaechs_unten.glb` | 2.540 | 2048 × 2048 | 892 | kunststoff, lack, metall, stoff | `gewaechs, unter Tage` | Raum vorn offen, Pflanzenlicht getrennt schaltbar |
| Gitterträger | `build/models/gitter.glb` | 3.088 | 2048 × 1024 | 590 | metall | `gitter` | Offenes Fachwerk aus vier Pfosten und acht Streben |
| Triebwerksgondeln außen | `build/models/gondeln.glb` | 3.984 | 1024 × 1024 | 240 | lack, metall | `Motion.podMeshes()` | Beide Gondeln in einer Datei. Den Strahl zeichnet das Spiel |
| Helium-3-Sammler | `build/models/helium.glb` | 3.004 | 2048 × 1024 | 748 | gummi, kunststoff, lack, metall | `helium` | Fährt als Ganzes hin und her |
| Hotel „Zur Aussicht“ | `build/models/hotel.glb` | 2.574 | 2048 × 2048 | 919 | glas, kunststoff, lack, metall, stoff | `hotel` | Fenster leuchten einzeln über drei Knoten, Kuppel aus Glas |
| Verkleidung 2 × 2 | `build/models/huelle2x2.glb` | 256 | 1024 × 512 | 78 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 4 × 2 | `build/models/huelle4x2.glb` | 384 | 2048 × 1024 | 140 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 4 × 3 | `build/models/huelle4x3.glb` | 384 | 2048 × 1024 | 166 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 4 × 4 | `build/models/huelle4x4.glb` | 384 | 2048 × 1024 | 194 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 4 × 6 | `build/models/huelle4x6.glb` | 384 | 2048 × 2048 | 269 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 6 × 4 | `build/models/huelle6x4.glb` | 448 | 2048 × 1024 | 267 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Verkleidung 6 × 5 | `build/models/huelle6x5.glb` | 448 | 2048 × 2048 | 354 | lack, metall | `shroud()` | Bleche, Fugen und Schlitze gebacken, innen offen |
| Io | `build/models/io.glb` | 45.802 / 8.734 / 1.716 | 2048 × 1408 | 6.617 | stoff | `Planet, io` | Schwache Krater, starke Verzerrung der Zonengrenzen |
| Ionentriebwerk „Irrlicht“ | `build/models/irrlicht.glb` | 2.918 | 2048 × 1024 | 603 | kunststoff, lack, metall | `irrlicht` | Düsenkranz als Geometrie. Das Blau ist Lack, leuchten lässt es erst das Spiel |
| Jupiter | `build/models/jupiter.glb` | 21.544 / 5.840 / 1.668 | 2048 × 1408, nur Farbe | 1.641 | stoff | `Planet, jupiter` | Gasriese: glatte Kugel ohne Normalkarte, Bänder und Fleck in der Farbe |
| Kaktus, 4 m | `build/models/kaktus.glb` | 1.104 | 1024 × 512 | 283 | stoff | `cactus()` | Rippen und Stacheln gebacken |
| Kallisto | `build/models/kallisto.glb` | 45.702 / 8.724 / 1.668 | 2048 × 1408 | 7.294 | stoff | `Planet, kallisto` | Volle Kratertiefe in drei Größen |
| Kamera | `build/models/kamera.glb` | 2.160 | 512 × 256 | 101 | kunststoff, metall | `kamera` | Kugelkopf mit Linse nach vorn und hinten, damit sie an beiden Raketenseiten zu sehen ist |
| Booster „Kanonenschlag“ | `build/models/kanone.glb` | 2.956 | 2048 × 2048 | 886 | lack, metall | `kanone` | Bänder, Feld, Funke und Schrift gebacken, Düse hohl |
| Fensterrahmen der Kanzel | `build/models/kanzel.glb` | 7.100 | 2048 × 2048 | 902 | lack, metall | `buildRoom(), Holme` | Holme mit Stoßfugen und Nieten, Scheiben liegen in scheiben.glb |
| Kippschalter | `build/models/kippschalter.glb` | 212 | 256 × 256 | 25 | kunststoff | `buildSwitches()` | Ein Modell für alle 44 Schalter, dreht um den Ursprung, y ist die Achse |
| Frachtmodul Baumaterial | `build/models/kiste.glb` | 2.772 | 2048 × 1024 | 727 | lack, metall | `kiste` | Feld mit Hammer als Schild, Griffe und Verschlüsse als Geometrie. Leer: kiste_leer.glb |
| Frachtmodul Baumaterial, leer | `build/models/kiste_leer.glb` | 1.672 | 2048 × 2048 | 503 | metall | `kiste, leer` | Zustand nach dem Abladen |
| Kleinsatellit | `build/models/kleinsat.glb` | 952 | 1024 × 512 | 210 | kunststoff, lack, metall | `drawSat()` | Folie zerknittert gebacken. Lämpchen als eigener Knoten |
| Sitz des Kommandanten | `build/models/kommandantensitz.glb` | 3.416 | 2048 × 2048 | 997 | lack, stoff | `buildDash(), Sitz und Armlehnen` | Dazu Rückenschale, Fuß und Träger, damit nichts schwebt |
| Kontrollzentrum | `build/models/kontrollzentrum.glb` | 4.162 | 2048 × 2048 | 2.116 | gummi, kunststoff, lack, metall | `control()` | Große Schüssel schwenkt, Eingang mit Vordach |
| Kugeltank Sauerstoff | `build/models/kugeltank_o2.glb` | 2.528 | 2048 × 1024 | 341 | lack, metall | `sphereTank()` | Band, Schrift und Schweißnähte gebacken, Leiter hinten |
| Kugeltank Kerosin | `build/models/kugeltank_rp1.glb` | 2.528 | 2048 × 1024 | 343 | lack, metall | `sphereTank(), RP1` | Band, Schrift und Schweißnähte gebacken, Leiter hinten |
| Labor | `build/models/labor.glb` | 2.158 | 2048 × 1024 | 646 | glas, kunststoff, lack, metall | `labor` | Aufgeschnittene Kuppel. Glas, Schirm und Lämpchen als eigene Knoten |
| Labor unter Tage | `build/models/labor_unten.glb` | 1.056 | 2048 × 2048 | 590 | glas, kunststoff, lack, metall | `labor, unter Tage` | Raum vorn offen. Glas, Schirm und Lämpchen als eigene Knoten |
| Lager | `build/models/lager.glb` | 256 | 2048 × 1024 | 388 | lack, metall, stoff | `lager` | Wellblech gebacken, Tor als echte Nische |
| Lager unter Tage | `build/models/lager_unten.glb` | 608 | 2048 × 2048 | 801 | kunststoff, lack, metall, stoff | `lager, unter Tage` | Kisten in drei Gruppen, die das Spiel je nach Füllstand zeigt |
| Laubbaum, 10 m | `build/models/laubbaum.glb` | 1.392 | 2048 × 1024 | 1.212 | stoff | `tree()` | Vier Kronen aus Laubballen |
| Leitungen und Haltegriffe | `build/models/leitungen.glb` | 4.520 | 1024 × 512 | 223 | gummi, lack, metall | `buildRoom(), Rohre` | Rohrschellen halten, was in der Vorlage frei an der Wand hing |
| Steuerflosse | `build/models/leitwerk.glb` | 636 | 1024 × 512 | 118 | lack, metall | `leitwerk` | Eine Hälfte gebaut, gespiegelt. Ruder mit echter Fuge |
| Rundluke mit Handrad | `build/models/luke.glb` | 4.828 | 1024 × 1024 | 273 | lack, metall | `buildRoom(), Luke` | Das Handrad ist ein eigener Knoten und dreht um seine z-Achse |
| Mars | `build/models/mars.glb` | 45.638 / 8.658 / 1.730 | 2048 × 1408 | 6.355 | stoff | `Planet, mars` | Wenige flache Krater, Polkappen in der Farbkarte |
| Meldelampe | `build/models/meldelampe.glb` | 108 | 256 × 256 | 18 | kunststoff | `buildLamps()` | Ein Modell für alle 121 Lampen, Mitte im Ursprung, z zeigt aus der Fläche. Farbe setzt das Spiel |
| Merkur | `build/models/merkur.glb` | 45.770 / 8.704 / 1.744 | 2048 × 1408 | 6.870 | stoff | `Planet, merkur` | Drei Kratergrößen als Relief, die beiden großen auch im Netz |
| Erzmine | `build/models/mine.glb` | 2.592 | 2048 × 1024 | 1.201 | gummi, kunststoff, lack, metall, stoff | `mine` | Stollenwand als eigener Knoten, damit das Spiel sie im Gestein der Welt einfärben kann. Lore rollt von links nach rechts |
| Miranda | `build/models/miranda.glb` | 45.776 / 8.678 / 1.762 | 1536 × 1056 | 4.268 | stoff | `Planet, miranda` | Risse und Krater als Relief |
| Triebwerk „Mistral“ | `build/models/mistral.glb` | 7.294 | 2048 × 1024 | 1.722 | metall | `mistral` | Kühlröhrchen gebacken, Spannringe und sechs Streben als Geometrie |
| Mond | `build/models/mond.glb` | 45.918 / 8.708 / 1.696 | 2048 × 1408 | 7.066 | stoff | `Planet, mond` | Drei Kratergrößen als Relief, die beiden großen auch im Netz |
| Montagehalle | `build/models/montagehalle.glb` | 2.190 | 2048 × 2048 | 1.181 | gummi, kunststoff, lack, metall | `hall()` | Tor aus zwei Lamellen, die das Spiel neunmal setzt. Halleninneres mit Trägern als eigener Knoten |
| Spitze L | `build/models/nasel.glb` | 2.684 | 2048 × 1024 | 475 | lack, metall | `nasel` | Farbgrenze, Fugen und Nieten gebacken, Fußring als Geometrie |
| Spitze M | `build/models/nasem.glb` | 2.300 | 2048 × 1024 | 346 | lack, metall | `nasem` | Farbgrenze, Fugen und Nieten gebacken, Fußring als Geometrie |
| Spitze S | `build/models/nases.glb` | 1.468 | 1024 × 512 | 182 | lack, metall | `nases` | Farbgrenze, Fugen und Nieten gebacken, Fußring als Geometrie |
| Neptun | `build/models/neptun.glb` | 21.544 / 5.840 / 1.668 | 2048 × 1408, nur Farbe | 1.728 | stoff | `Planet, neptun` | Gasriese: glatte Kugel ohne Normalkarte |
| Notfallkasten und Bordapotheke | `build/models/notkasten.glb` | 648 | 512 × 512 | 71 | lack, metall | `buildRoom(), Kästen an der Wand` | Beide Seiten in einer Datei |
| Stationsmodul 1 | `build/models/orbit1.glb` | 4.996 | 1024 × 1024 | 563 | gummi, kunststoff, lack, metall | `drawStation(), Modul 1` | Bleche, Griffstangen und Nieten gebacken. Fenster vorn und hinten |
| Stationsmodul 2 | `build/models/orbit2.glb` | 5.188 | 2048 × 1024 | 694 | gummi, kunststoff, lack, metall | `drawStation(), Modul 2` | Bleche, Griffstangen und Nieten gebacken. Fenster vorn und hinten |
| Stationsmodul 3 | `build/models/orbit3.glb` | 4.996 | 1024 × 1024 | 562 | gummi, kunststoff, lack, metall | `drawStation(), Modul 3` | Bleche, Griffstangen und Nieten gebacken. Fenster vorn und hinten |
| Stationsmodul 4 | `build/models/orbit4.glb` | 5.188 | 2048 × 1024 | 694 | gummi, kunststoff, lack, metall | `drawStation(), Modul 4` | Bleche, Griffstangen und Nieten gebacken. Fenster vorn und hinten |
| Stationsmodul 5 | `build/models/orbit5.glb` | 4.996 | 1024 × 1024 | 591 | gummi, kunststoff, lack, metall | `drawStation(), Modul 5` | Bleche, Griffstangen und Nieten gebacken. Fenster vorn und hinten |
| Stationsflügel | `build/models/orbit_fluegel.glb` | 576 | 2048 × 2048 | 528 | kunststoff, lack, metall | `drawStation(), Solarflügel` | Obere Hälfte, das Spiel setzt sie gespiegelt auch nach unten. Zellen vorn und hinten gebacken |
| Stationsgang | `build/models/orbit_gang.glb` | 252 | 512 × 256 | 18 | metall | `drawStation(), Gang` | Faltenbalg zwischen zwei Modulen |
| Positionslicht | `build/models/orbit_licht.glb` | 316 | 256 × 256 | 10 | kunststoff | `drawStation(), Blinklicht` | Ganzes Modell leuchtet, das Spiel lässt es blinken |
| Andockstutzen | `build/models/orbit_stutzen.glb` | 940 | 512 × 512 | 113 | lack, metall | `drawStation(), Stutzen` | Runder Stutzen mit Fangtrichter, Ursprung unten in der Mitte |
| Triebwerk „Orkan“ | `build/models/orkan.glb` | 10.136 | 2048 × 2048 | 3.030 | metall | `orkan` | Vier Glocken im Kreuz: links und rechts die großen, vorn und hinten die kürzeren aus der Mitte der Vorlage |
| Triebwerk „Passat“ | `build/models/passat.glb` | 8.822 | 2048 × 2048 | 3.065 | metall | `passat` | Kugeltanks und acht Streben als Geometrie |
| Phobos | `build/models/phobos.glb` | 45.934 / 8.708 / 1.720 | 1536 × 1056 | 4.164 | stoff | `Planet, phobos` | Rillen in Farbe und Relief |
| Pilotensitz | `build/models/pilotensitz.glb` | 3.616 | 1024 × 1024 | 542 | kunststoff, lack, metall, stoff | `Crew.person(), Sitz` | Gleicher Ursprung wie der Bordanzug. Schilder ohne Schrift, die Namen setzt das Spiel darauf |
| Pluto | `build/models/pluto.glb` | 45.646 / 8.708 / 1.704 | 2048 × 1408 | 6.680 | stoff | `Planet, pluto` | Wenige Krater, feine Risse |
| Atomtriebwerk „Polarlicht“ | `build/models/polarlicht.glb` | 6.076 | 2048 × 2048 | 2.141 | lack, metall | `polarlicht` | Reaktor und Kühlrippen als Geometrie |
| Probe: Brocken | `build/models/probe_brocken.glb` | 426 | 1024 × 512 | 294 | gummi | `drawSample(), brocken` | Fünf Körner eingeschlossen. Das Spiel dreht den Stein je Probe |
| Probe: Eis | `build/models/probe_eis.glb` | 196 | 1024 × 1024 | 365 | kunststoff | `drawSample(), eis` | Glatte Bruchflächen, helle Adern als dritter Knoten |
| Probe: Kristalle | `build/models/probe_kristall.glb` | 134 | 1024 × 1024 | 320 | gummi, kunststoff | `drawSample(), kristall` | Drei Sechskantkristalle auf dunklem Muttergestein |
| Probe: Kugel | `build/models/probe_kugel.glb` | 2.744 | 2048 × 1024 | 691 | kunststoff | `drawSample(), kugel` | Drei Wülste wie bei einem Ammoniten |
| Probe: Metall | `build/models/probe_metall.glb` | 42 | 1024 × 512 | 270 | metall | `drawSample(), metall` | Widmanstätten-Muster gebacken |
| Probe: Platten | `build/models/probe_platte.glb` | 200 | 1024 × 1024 | 233 | gummi | `drawSample(), platte` | Drei Schichten mit Bruchkanten |
| Probe: Sand | `build/models/probe_sand.glb` | 1.648 | 1024 × 512 | 332 | stoff | `drawSample(), sand` | Häufchen mit Rutschhang und Körnern |
| Hauptpult | `build/models/pult.glb` | 3.064 | 2048 × 2048 | 770 | gummi, kunststoff, lack, metall | `buildDash(), Pult` | Stufenknopf als eigener Knoten, seine y-Achse ist der Druckweg. Bildschirme, Lampen, Schalter und Schilder setzt das Spiel davor |
| Gravuren am Pult | `build/models/pultschilder.glb` | 494 | 1024 × 512 | 121 | kunststoff | `buildSigns()` | Dreizehn Schilder, Schrift erhaben. Eigene Datei wegen der feinen Karte: 4000 Bildpunkte je Meter |
| Wohnquartier | `build/models/quartier.glb` | 1.140 | 2048 × 2048 | 948 | kunststoff, lack, metall, stoff | `quartier` | Raum vorn offen. Vier Kojen, Leiter, Poster |
| Raffinerie | `build/models/raffinerie.glb` | 2.816 | 1024 × 1024 | 385 | kunststoff, lack, metall | `raffinerie` | Kugeltank, Kolonnen und Leitungen als Geometrie |
| Raffinerie unter Tage | `build/models/raffinerie_unten.glb` | 2.944 | 2048 × 2048 | 641 | kunststoff, lack, metall | `raffinerie, unter Tage` | Raum vorn offen, Anlage wie über Tage |
| Startrampe | `build/models/rampe.glb` | 1.728 | 1024 × 1024 | 468 | gummi, kunststoff, lack, metall | `rampe` | Vierbeiniger Mast, Arm und Schlauch als Geometrie |
| Raumfahrtmuseum | `build/models/raumfahrtmuseum.glb` | 2.368 | 2048 × 2048 | 955 | gummi, kunststoff, lack, metall | `museum()` | Säulen mit Kanneluren, Giebelfeld zurückgesetzt |
| Kernreaktor | `build/models/reaktor.glb` | 2.028 | 2048 × 2048 | 636 | kunststoff, lack, metall | `reaktor` | Brennstäbe leuchten getrennt |
| Rover „Käfer“ | `build/models/rover.glb` | 8.504 | 2048 × 2048 | 1.515 | gummi, kunststoff, lack, metall | `rover` | Rover als eigener Knoten. Steht 0,1 m höher als gezeichnet, damit die Räder auf dem Boden stehen. Leer bleibt gestell.glb zurück |
| Satellit | `build/models/sat.glb` | 3.148 | 2048 × 1024 | 982 | kunststoff, lack, metall | `sat` | Folie zerknittert gebacken, Zellen der Solarflügel gebacken. Leer bleibt gestell.glb zurück |
| Saturn | `build/models/saturn.glb` | 21.544 / 5.840 / 1.668 | 2048 × 1408, nur Farbe | 1.494 | stoff, stoff_ring | `Planet, saturn` | Gasriese mit eigener Ringscheibe. Den Schatten des Planeten auf den Ringen rechnet das Spiel |
| Einstiegsschacht | `build/models/schacht.glb` | 176 | 512 × 512 | 86 | lack, metall | `drawBase(), Schacht oben` | Vorn offener Schacht mit Sprossen an der Rückwand |
| Schacht mit Leiter | `build/models/schacht_unten.glb` | 144 | 512 × 256 | 94 | lack, metall | `drawBase(), Schacht und Leiter` | Liegt vor Boden und Decke beider Räume, Leiter in Gold |
| Scheiben der Kanzel | `build/models/scheiben.glb` | 132 | 512 × 256 | 14 | glas | `buildRoom(), Glas` | Sechs Scheiben, einseitig. Durchsicht setzt das Spiel: Deckkraft 0,05 |
| Hitzeschild L | `build/models/schildl.glb` | 2.012 | 2048 × 1024 | 665 | gummi, metall | `schildl` | Kacheln gebacken, Schale als Geometrie |
| Hitzeschild M | `build/models/schildm.glb` | 1.724 | 1024 × 1024 | 410 | gummi, metall | `schildm` | Kacheln gebacken, Schale als Geometrie |
| Fallschirm | `build/models/schirm.glb` | 1.554 | 1024 × 512 | 116 | metall, stoff | `schirm` | Zwölf Bahnen, abwechselnd rot und creme, Nähte gebacken |
| Großfallschirm | `build/models/schirmg.glb` | 1.554 | 1024 × 512 | 135 | metall, stoff | `schirmg` | Zwölf Bahnen, abwechselnd rot und creme, Nähte gebacken |
| Seitenfallschirm | `build/models/schirmr.glb` | 1.536 | 512 × 512 | 104 | lack, metall | `schirmr` | Trommel mit Klappdeckel, Spannband und Halter |
| Schmelze und Druckerei | `build/models/schmelze.glb` | 1.460 | 2048 × 2048 | 731 | kunststoff, lack, metall | `schmelze` | Druckkopf fährt, Werkstück wächst: Höhe 2 entspricht dem fertigen Stück |
| Rückwand | `build/models/schott.glb` | 254 | 2048 × 1024 | 291 | lack, metall | `buildRoom(), Schott` | Nur von innen gebaut |
| Schubhebel mit Handschuh | `build/models/schubhebel.glb` | 2.792 | 512 × 512 | 223 | gummi, metall, stoff | `buildDash(), Schubhebel` | Hebel und Handschuh sind eigene Knoten, der Handschuh hängt am Hebel. Drehpunkt ist der Fuß der Stange |
| Seitenpulte | `build/models/seitenpulte.glb` | 912 | 2048 × 2048 | 427 | lack, metall | `buildDash(), Seitenpulte` | Beide Pulte in einer Datei. Bild und Lampen setzt das Spiel davor |
| Solarfeld | `build/models/solar.glb` | 636 | 1024 × 1024 | 238 | gummi, kunststoff, lack, metall | `solar` | Zwei nachführbare Tafeln, Zellen gebacken. In Ruhe um 0,3 gekippt |
| Kapsel „Spatz“ | `build/models/spatz.glb` | 5.422 | 2048 × 1024 | 672 | glas, gummi, kunststoff, lack, metall | `spatz` | Fenster mit echtem Rahmen, Scheibe und Helm dahinter; Luke auf der Rückseite |
| Spektrometer | `build/models/spektro.glb` | 846 | 512 × 512 | 115 | glas, kunststoff, lack, metall | `spektro` | Goldfolie zerknittert gebacken, Trichter hohl |
| Startplatte | `build/models/startplatte.glb` | 676 | 2048 × 2048 | 503 | gummi, lack, metall | `pad()` | Flammengraben als echte Vertiefung mit Keil |
| Startturm | `build/models/startturm.glb` | 1.028 | 2048 × 2048 | 866 | kunststoff, lack, metall | `tower()` | Feld 3,2 m hoch zum Stapeln. Arm ist 4 m lang und wird vom Spiel gestreckt |
| Stationskern „Nest“ | `build/models/station.glb` | 9.052 | 2048 × 2048 | 936 | glas, gummi, kunststoff, lack, metall | `station` | Acht Fenster mit Rahmen, Kupplung oben. Leer: station_leer.glb |
| Stationskern „Nest“, leer | `build/models/station_leer.glb` | 1.672 | 2048 × 2048 | 546 | metall | `station, leer` | Zustand nach dem Abladen |
| Staufächer | `build/models/staufaecher.glb` | 1.188 | 1024 × 1024 | 323 | lack, metall | `buildRoom(), Staufächer` | Beide Seiten in einer Datei |
| Steuerknüppel mit Handschuh | `build/models/steuerknueppel.glb` | 2.684 | 512 × 512 | 202 | gummi, metall, stoff | `buildDash(), Steuerknüppel` | Hebel und Handschuh sind eigene Knoten, der Handschuh hängt am Hebel. Drehpunkt ist der Fuß der Stange |
| Tanne, 10 m | `build/models/tanne.glb` | 324 | 1024 × 1024 | 725 | stoff | `fir()` | Vier Etagen mit gezacktem Rand |
| Thermometer | `build/models/thermo.glb` | 764 | 512 × 256 | 100 | kunststoff, lack, metall | `thermo` | Skala und Säule auf beiden Seiten |
| Tieflader | `build/models/tieflader.glb` | 4.016 | 2048 × 2048 | 991 | gummi, kunststoff, lack, metall | `street(), Tieflader mit Tank` | Räder eigene Stücke, Schrift gebacken |
| Titan | `build/models/titan.glb` | 45.740 / 8.684 / 1.794 | 2048 × 1408 | 5.164 | stoff | `Planet, titan` | Dunst ist Teil der Farbkarte, Methanseen bleiben flach |
| Tank L-4 | `build/models/tl4.glb` | 3.188 | 2048 × 2048 | 875 | lack, metall | `tl4` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank L-8 | `build/models/tl8.glb` | 3.548 | 2048 × 2048 | 1.091 | lack, metall | `tl8` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank M-2 | `build/models/tm2.glb` | 2.288 | 2048 × 1024 | 509 | lack, metall | `tm2` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank M-4 | `build/models/tm4.glb` | 2.836 | 2048 × 1024 | 641 | lack, metall | `tm4` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank M-8 | `build/models/tm8.glb` | 3.196 | 2048 × 2048 | 844 | lack, metall | `tm8` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Triton | `build/models/triton.glb` | 45.732 / 8.732 / 1.744 | 2048 × 1408 | 6.442 | stoff | `Planet, triton` | Kappe beginnt schon bei 46 Grad Breite |
| Tank S-2 | `build/models/ts2.glb` | 1.404 | 1024 × 512 | 246 | lack, metall | `ts2` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Tank S-4 | `build/models/ts4.glb` | 1.772 | 1024 × 1024 | 299 | lack, metall | `ts4` | Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie |
| Uranus | `build/models/uranus.glb` | 21.544 / 5.840 / 1.668 | 1536 × 1056, nur Farbe | 880 | stoff | `Planet, uranus` | Gasriese: glatte Kugel ohne Normalkarte |
| Venus | `build/models/venus.glb` | 45.734 / 8.654 / 1.736 | 2048 × 1408 | 5.905 | stoff | `Planet, venus` | Dunst ist Teil der Farbkarte, Relief schwach darunter |
| Frachtmodul Vorräte | `build/models/vorrat.glb` | 2.772 | 2048 × 1024 | 691 | lack, metall | `vorrat` | Feld mit Dose als Schild, Griffe als Geometrie. Leer: vorrat_leer.glb |
| Frachtmodul Vorräte, leer | `build/models/vorrat_leer.glb` | 1.672 | 2048 × 2048 | 471 | metall | `vorrat, leer` | Zustand nach dem Abladen |
| Warnlicht | `build/models/warnlicht.glb` | 616 | 512 × 512 | 54 | kunststoff, metall | `lamp()` | Ein Modell für alle Blinklichter, das Spiel setzt die Größe |
| Wasserturm | `build/models/wasserturm.glb` | 3.274 | 2048 × 1024 | 711 | gummi, lack, metall | `waterTower()` | Band, Wappen und Schweißnähte gebacken |
| Kommandozentrale | `build/models/zentrale.glb` | 2.950 | 2048 × 1024 | 700 | kunststoff, lack, metall, stoff | `zentrale` | Aufgeschnittene Kuppel. Schüssel dreht sich, Schirme, Lämpchen und Blinklicht leuchten getrennt |
| Triebwerk „Zephir“ | `build/models/zephir.glb` | 3.278 | 1024 × 512 | 588 | metall | `zephir` | Spannringe als Geometrie, Kühlröhrchen gebacken |
<!-- /tabelle -->

## Einbau ins Spiel

**Leichte Fassung.** `python3 tools/spielfassung.py [ids]` schreibt `build/spiel`: dieselben Netze, Knoten und Bewegungen, die Karten als WebP. Aus 205 MB werden 64 MB. Geladen wird nur, was gerade zu sehen ist. Nach jedem neuen Export aus Blender muss das Werkzeug einmal laufen, `tests/spielfassung.test.js` meldet Abweichungen.

**Seitenansicht.** Das Spiel bleibt eine 2D-Zeichnung. `js/render/fotograf.js` nimmt ein Modell von vorn auf und liefert Farbe, Normalen und Werkstoff, `js/render/material.js` beleuchtet diese Karten mit der Sonne des Spiels. `js/render/atelier.js` hält fertige Bilder in sechs Größen bereit, `js/render/motive.js` legt fest, welches Modell zu welcher Zeichnung gehört. Die sechs Größen übernehmen die Aufgabe der Entfernungsstufen.

**Cockpit.** Raum, Pult, Hebel, Lampen, Sitze und Mitreisende kommen aus Blender. Hebel und Knopf bewegen sich über die Knoten `schubhebel_hebel`, `steuerknueppel_hebel` und `pult_knopf`, die Mitreisenden über ihre Knochen. Planeten laden, sobald ihr halber Sehwinkel 0,02 übersteigt, höchstens drei bleiben im Speicher. Licht und Luftsaum rechnet derselbe Shader wie zuvor.

**Rückfall.** Ohne WebGL, ohne Netz oder mit der Grafik „sparsam" bleiben die bisherigen Zeichnungen und Netze. Fehlen vier Modelle nacheinander, fragt das Spiel eine Minute lang nicht mehr. Die Adresse mit `?modelle=0` schaltet die Modelle zum Vergleich ab.

**Messung.** Gemessen ohne Grafikkarte, die Software rechnet jedes Bild auf dem Prozessor. Vergleichbar ist daher nur das Verhältnis, nicht die Bildrate auf einem echten Gerät.

| Cockpit in der Umlaufbahn, 1000 × 600 | bisher | mit Modellen |
| --- | --- | --- |
| Zeit je Bild | 255 ms | 124 ms |
| gezeichnete Dreiecke | 105.743 | 55.471 |

| Raumfahrtzentrum, 1366 × 768 | gezeichnet | mit Modellen |
| --- | --- | --- |
| Zeit je Bild | 67 ms | 49 ms |
| Laden beim ersten Besuch | 0 MB | 14 MB, danach aus dem Zwischenspeicher des Browsers |

**Raumfahrtzentrum.** Dieselben Modelle stehen im Zentrum und beim Start hinter der Rampe. Aus einzelnen Knoten setzt `js/render/spaceport.js` zusammen, was sich bewegt: Lamellen des Hallentors, Turmfelder nach Höhe der Rakete, Arme, Aufzug, Schüssel, Fernrohr, Rohrpost, Zentrifuge. Brennende Fenster malt weiterhin das Spiel, sie wechseln von Haus zu Haus.

**Proben und Fundstücke.** Sieben Formen genügen für alle Proben. Ihre zwei Farben sind als getrennte Knoten hell gebacken, das Spiel färbt sie je Probe ein. Brocken, Eis und Metall dreht es zusätzlich, damit nicht jeder Stein derselbe ist. Mit demselben Brocken liegen Steine im Gelände, in den Farben der Gegend.

## Noch offen

1. Planeten in Karte und Himmel der Seitenansicht: bleiben berechnet, dort sind sie nur wenige Bildpunkte groß
2. Gras, Fahnen, Vögel, Flammen, Rauch und Lichtkegel: bleiben gezeichnet, sie verformen sich in jedem Bild
3. Bildrate auf einem Gerät mit Grafikkarte messen
