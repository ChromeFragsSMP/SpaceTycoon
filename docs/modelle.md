# Modelle, Planeten und Karte: Feinheit im vorhandenen Stil

Links steht jeweils der alte Stand, rechts der neue. Gemessen wurde in Chromium mit Software-Grafik. Das zeigt Mengen und Verhältnisse, aber keine Bildrate einer echten Grafikkarte.

## Bestand

| Modell | Art | Datei |
|---|---|---|
| Rakete und alle Bauteile | 2D-Zeichnung mit Relief-Shader | `js/render/rocketart.js`, `material.js` |
| Cockpit, Pult, Hände | 3D-Netze | `js/ego/cockpit-scene.js` |
| Besatzung, Sitze | 3D-Netze | `js/ego/crew.js` |
| Triebwerksgondeln | 3D-Netze | `js/ego/autopilot.js` |
| Planeten im Cockpit | 3D-Netze und Himmelskuppel | `js/ego/planet.js`, `starfield.js` |
| Planeten auf Karte und Titel | gerechnetes Bild | `js/render/skygl.js` |
| Karte | 2D-Zeichnung | `js/render/mapview.js`, `zeichen.js` |

Alles entsteht im Code. GLTF-Dateien gibt es nicht, darum entfällt Draco.

## Schiff

![Rakete vorher und nachher](vergleich/schiff.jpg)

Neu sind Blechstöße, Wartungsklappen, Lüftungsschlitze, Glanzkanten an Nieten und Fugen sowie Kühlröhrchen an den Glocken. Der Shader liest daraus Relief und Verdeckung. In der Nähe gibt es eine Auflösungsstufe mehr (120 Bildpunkte je Zelle).

**Warum gleich:** Jedes neue Detail liegt innerhalb der alten Fläche und nutzt nur Kohle und Creme als Schatten und Licht.

## Cockpit und Besatzung

![Cockpit vorher und nachher](vergleich/cockpit.jpg)

![Besatzung vorher und nachher](vergleich/besatzung.jpg)

Neu sind Fasen an allen Bauteilen, eingelassene Klappen mit Schlitzen, abgesteppte Sitze, Gelenkringe, Schläuche, Knieschützer, Beschriftungen am Pult und eingebackene Verdeckung. Haltungen gehen weich ineinander über. Die Körper drehen sich mit dem Blick, deshalb können zwei Aufnahmen verschiedene Haltungen zeigen.

**Warum gleich:** Sitzplätze, Maße, Ruhehaltung und Lackfarben sind unverändert.

## Planet

![Erde und Mond vorher und nachher](vergleich/planet.jpg)

Neu sind Relief an der Schattengrenze, eine eigene Wolkenschale mit langsamer Drehung, ein schmaler Luftsaum, Stadtlichter und Ringe mit Planetenschatten. Das Rauschen wird über die Raumrichtung berechnet, es gibt also weder Naht noch Polverzerrung.

**Warum gleich:** Kontinente, Krater, Bänder und Farbrampen kommen aus denselben Startwerten.

**Eine Berichtigung:** Scheiben mit mehr als etwa 6 Grad Radius zeichnete die alte Formel zu groß, bei 17 Grad um rund 5 %. Jetzt stimmt die Größe mit der Kuppel überein. Bei der üblichen Größe in der Ferne ist der Durchmesser gleich (Mond 560 zu 564 Bildpunkte).

## Karte

![Karte auf drei Zoomstufen, vorher und nachher](vergleich/karte.jpg)

Neu sind drei Detailstufen, ein Zeichensatz im 24er-Raster, Schilder mit Kollisionsprüfung, Richtungspfeile, eine gepunktete Entfernungslinie und vier getrennt gemerkte Ebenen. Schilder weichen auch den Bedienfeldern aus.

**Warum gleich:** Grund, Bahnfarben, Planeten und Bedienung sind geblieben.

**Farbrollen berichtigt:** Die geplante Bahn war rot und ist nun Bernstein, der Startplatz war rot und ist nun Hellpetrol. Rot bedeutet laut Style Guide Gefahr.

## Silhouetten-Check

Frage: Erkennbar wie vorher, aber schärfer?

| Modell | Deckung alt zu neu | Urteil |
|---|---|---|
| Rakete Mondfalke | 100,0 % | ja |
| Rakete Marsvogel | 100,0 % | ja |
| Besatzung von vorn | 97,5 % | ja, Knieschützer und Schläuche ragen leicht vor |
| Besatzung von hinten | 98,1 % | ja |
| Triebwerksgondeln | 98,5 % | ja, Glocken sind jetzt rund |
| Cockpit | Sichtvergleich | ja, Pult und Fenster deckungsgleich |
| Planeten | Durchmesser | ja, siehe Berichtigung |

## Aufwand je Szene

| Szene | Dreiecke vorher | nachher | Budget |
|---|---|---|---|
| Cockpit in der Umlaufbahn | 125.000 | 194.000 | 250.000 |
| dazu Schatten, volle Besatzung | 191.000 | 347.000 | 400.000 |
| Person vorn | 18.200 | 44.000 | 45.000 |
| Planet nah, mittel, fern | 2.980 | 46.080, 8.000, 1.280 | 60.000 ohne Wolken und Luft |

| Kennzahl | vorher | nachher |
|---|---|---|
| Zeichenaufrufe ohne, mit Schatten | 122, 183 | 125, 205 |
| Texturen | 47 | 43 |
| Aufbau des Cockpits in Software-Grafik | 8,3 s | 13,1 s |
| Skriptzeit je Cockpitbild, Median und 95 % | 0,2 und 1,1 ms | 0,3 und 3,8 ms |
| Skriptzeit je Kartenbild, Mittel über fünf Ansichten | 1,7 ms | 1,1 bis 1,2 ms |
| Spitzen der Karte, 95 % | 0,7 bis 1,1 ms | 4 bis 8 ms, höchstens zehnmal je Sekunde |

Je Teilschritt in der Umlaufbahn: nach den Modellen 193.000 Dreiecke und 42 Texturen, nach Planeten und Karte 194.000 und 43. Mit Schatten dauerte ein Bild in Software-Grafik nach den Modellen etwa 15 bis 25 % länger als vorher.

Die Planetenstufen wechseln nachweislich mit der Größe im Bild: 46.080, 8.000 und 1.280 Dreiecke. Beim Verlassen des Cockpits bleibt nichts im Grafikspeicher zurück.
