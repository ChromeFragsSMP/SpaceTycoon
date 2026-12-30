# Space Tycoon: Style Guide

Dieses Dokument legt fest, wie das Spiel aussieht. Die Werte selbst stehen genau einmal im Code, in `js/core/tokens.js`. Daraus erzeugt `npm run tokens` die Datei `css/tokens.css`. `tests/stil.test.js` prüft die harten Regeln.

## Richtung

Vorbild ist die Luftfahrt der Siebzigerjahre: lackierte Gehäuse, gefräste Tasten, Schilder mit gesperrten Versalien, Bernsteinanzeigen, Prüfberichte auf cremefarbenem Papier. Nichts leuchtet, was nicht eingeschaltet ist. Nichts ist verziert, was keine Aufgabe hat.

## Farbe

| Gruppe | Farben | Aufgabe |
|---|---|---|
| Akzent | Bernstein `gold3` | Hauptaktion, Auswahl, laufende Anzeige. Der einzige Akzent. |
| Primär | Petrol `petrol1` bis `petrol3` | Grund, Fläche, erhabene Fläche |
| Sekundär | Hellpetrol `petrol5` | Beschriftungen und Symbole auf Petrol |
| Neutral | `kohle`, `schiefer`, `stein`, `papier`, `creme` | Text, Mulden, Papier |
| Signal | `rot3` Gefahr, `moos4` Erfolg | nur mit Bedeutung |

Rollen in Code und CSS: `background`, `surface`, `raised`, `well`, `sheet`, `primary`, `secondary`, `accent`, `danger`, `success`, dazu `text`, `label`, `line`, `ink`, `ink-soft`, `danger-ink`, `success-ink`, `danger-text`.

**Rot** ist in der Oberfläche der Gefahr vorbehalten: Löschen, Trennen, Zünden, Warnlampen. Als Lack an Raketen darf es vorkommen, dort ist es ein Werkstoff.

**Welt und Werkstoffe** haben eigene Reihen, jeweils von dunkel (1) nach hell (5): `stahl`, `fels`, `sand`, `rost`, `see`, `moos`, `haut`, `beere`. Sie gelten für Zeichnungen, nie für Bedienelemente.

Jede Farbe kommt aus der Palette. Deckkraft entsteht mit `al(farbe, a)` oder im CSS über die Schleier `--kohle-40` und so weiter. Zwischentöne entstehen nur durch Beleuchtung oder Mischung zweier Palettenfarben.

### Helligkeit

Die Oberfläche hat drei Ebenen, jede heller als die darunter: `background` (Raum), `surface` (Tafel), `raised` (Taste). Dazu kommt `well`, die Mulde für Messwerte. Papier (`sheet`) steht für Dokumente: Aufträge, Ausweise, Prüfberichte, Dialoge.

### Kontrast

Text erreicht mindestens 4,5 : 1 (WCAG AA). Freigegebene Paare:

| Text | Grund | Verhältnis |
|---|---|---|
| `text` | `background` / `surface` / `raised` | 12,4 / 8,4 / 5,8 |
| `label` | `well` / `background` / `surface` | 9,1 / 6,9 / 4,7 |
| `ink` | `sheet` / `accent` | 14,4 / 9,9 |
| `ink-soft` | `sheet` | 5,5 |
| `danger-ink` / `success-ink` | `sheet` | 6,9 / 6,3 |
| `text` | `danger` | 4,9 |
| `accent` | `surface` | 5,1 |

Nicht als Text: `accent` auf `raised` (3,5), `danger-text` auf `surface` (3,5), `stein` auf `surface` (4,3). Gesperrte Elemente sind nach WCAG ausgenommen.

## Form

Weich-technisch, wie ein gefrästes Gehäuse:

- **Ein Eckenradius: 4 px**, überall. Volle Kreise nur bei runden Dingen: Lagekugel, Orden, Lampen, Himmelskörper.
- **Strich 2 px** für Symbole, Rahmen mit Bedeutung und Auswahl. **Haarlinie 1 px** für Trennungen. Auf der Karte liegt hinter Schrift und Zeichen ein dunkler Saum von 3 px. In gezeichneten Szenen stehen Strichstärken in Metern, weil sie zum Gegenstand gehören und mitwachsen.
- **Umriss an Zeichnungen:** Kohle, 2 px auf Symbolen, sonst entsteht die Kante aus Licht und Schatten.
- **Im Cockpit** hat jedes Bauteil eine Fase: 8 mm an Gehäusen, 4 mm an Bedienelementen.

Silhouette zuerst: Rakete, Gebäude und Astronaut müssen als schwarze Fläche erkennbar sein. Details kommen danach und zeigen eine Funktion, etwa Luke, Lüftung, Leitung oder Fuge.

## Schrift

Zwei Familien: **Michroma** für Titel und Namen, **B612** für alles andere. B612 wurde für Cockpitanzeigen entworfen. Zahlen stehen mit gleicher Ziffernbreite.

Größen: 12, 14, 16, 20, 28 px. Für Plakate (Titelbild, Startzähler) 72 px. Beschriftungen von Anzeigen sind Versalien mit 0,06 em Sperrung. Fließtext ist nie gesperrt.

## Abstand

4, 8, 12, 16, 24 px. Enge Gruppen 4 oder 8, Innenabstand von Tafeln 12 oder 16, Abschnitte 24.

## Symbole

Ein Satz in `js/ui/icons.js`: Raster 24 × 24, Strich 2 px, runde Enden und Ecken, keine Füllung außer für Punkte.

## Rückmeldung

Alle Zustände stehen in `css/zustand.css`, einmal für alle Elemente:

| Zustand | Aussehen |
|---|---|
| Überfahren | 10 % Aufhellung auf dunklem, 20 % Abdunklung auf hellem Grund |
| Gedrückt | 2 px nach unten, Unterkante verschwindet |
| Gewählt | dunkler Grund, Bernsteinring 2 px |
| Gesperrt | Deckkraft 45 % |
| Tastaturfokus | Bernsteinumriss 2 px |

Dauern: 120 ms für Rückmeldungen, 240 ms für Übergänge, 1200 ms für den Takt von Anzeigen, 4500 ms Lesezeit für Hinweise.

## Tiefe

Schatten folgen überall einer Formel. Für die Höhe h gilt: Versatz `0,5 h` nach rechts und `0,75 h` nach unten, Weichheit `2 h`, Kohle mit 35 % Deckkraft. Stufen: Mulde (nach innen), Platte (h = 6), schwebend (h = 16).

## Zeichnungen in 2D

- **Perspektive:** reine Seitenansicht ohne Fluchtpunkt, für Raketen, Gebäude, Gelände und Personen. Die Karte ist eine reine Aufsicht. Dreiviertelansichten gibt es nicht.
- **Licht:** von oben links, in Halle, Zentrum, Symbolen und Porträts. Im Flug gilt der tatsächliche Sonnenstand.
- **Formel für Körper:** Grundfarbe, Schatten eine Stufe dunkler auf der lichtfernen Seite, Kante eine Stufe heller auf der Lichtseite. `js/render/material.js` rechnet das je Bildpunkt aus Wölbung und Rauheit.
- **Kanten:** bewusst weich, mit Kantenglättung. Alle Leinwände arbeiten in Gerätepixeln. Pixelgrafik kommt nicht vor.
- **Oberflächenstruktur:** zurückhaltend. Körnung nur, wo der Werkstoff sie hat.

## Cockpit in 3D

- **Ein Schlüssellicht:** die Sonne, kalt und hart durch die Verglasung, mit Schatten. Dazu schwacher Widerschein des Planeten und warmer Schein der Instrumente. Werte: `LICHT3D`.
- **Werkstoffe:** eine Bibliothek in `js/ego/textures.js`. Jede Klasse hat feste Werte für Rauheit und Metallanteil:

| Klasse | Rauheit | Metall | Einsatz |
|---|---|---|---|
| Lack | 0,62 | 0,15 | Pultflächen, Gehäuse |
| Metall | 0,38 | 0,85 | Rahmen, Streben, Schrauben |
| Kunststoff | 0,55 | 0 | Schalter, Knöpfe |
| Stoff | 0,92 | 0 | Sitze, Anzüge, Gurte |
| Gummi | 0,85 | 0 | Griffe, Dichtungen |
| Glas | 0,07 | 0 | Scheiben, Visiere |

- **Anzeigen:** mindestens 1024 Bildpunkte breit, höchste anisotrope Filterung, Mipmaps. Creme und Bernstein für laufende Werte, Hellpetrol für Beschriftung und Hilfslinien.
- **Meldelampen:** Jede zeigt einen Zustand des Schiffs, etwa Treibstoff, Schub, Hitze, Luftdichte oder Autopilot. Zufälliges Blinken gibt es nicht.
- **Besatzung und Cockpit** haben denselben Detailgrad: Fasen, Nähte und Schnallen in gleicher Feinheit.
- **Netze** entstehen aus `js/ego/kit.js`. Harte Quader kommen nicht vor. Klappen und Schlitze sind eingelassen, Verdeckung ist in die Ecken gebacken.
- **Ein Maßsatz** für alle Personen (`MASS` in `crew.js`). Unterschiede gibt es nur bei Gesicht, Haar und Farbstreifen. Bewegungen laufen weich an und aus.
- **Bedienung mit dem Finger:** Tasten mindestens 44 px hoch. Drehen und Fluglage liegen unter dem linken Daumen, der Schub unter dem rechten. Hochkant weitet sich der Blickwinkel, das Pult bleibt in ganzer Breite sichtbar.

## Planeten

- Werte: `PLANET`. Netz aus unterteiltem Zwanzigflächner, drei Stufen nach Größe im Bild.
- Oberfläche aus Rauschen über die Raumrichtung, nie über Bildkoordinaten. Welten unterscheiden sich durch Startwert, Oktavenzahl und Farbrampe.
- Relief nur so stark, dass es an der Schattengrenze auffällt. Wolken sind eine eigene Schale mit langsamer Drehung.
- Der Luftsaum ist schmal und endet bei 1,05 Radien. Welten ohne Luft haben keinen.

## Karte

- Werte: `KARTE`. Lesbarkeit geht vor Schmuck. Rangfolge: Ziel und Route, eigenes Schiff, Himmelskörper, Basen und Stationen, Raster.
- **Drei Stufen:** Sonnensystem, Planet mit Monden, Oberfläche. Kleinere Dinge erscheinen erst, wenn Platz ist.
- **Zeichen:** ein Satz in `js/render/zeichen.js`, Raster 24 × 24, Strich 2 px. Jede Art hat ihre eigene Grundform.
- **Farbrollen:** Creme für die eigene Bahn, Bernstein für Plan und Ziel, Hellpetrol für Basen, Stationen und Hilfslinien. Rot bleibt der Gefahr vorbehalten.
- **Schilder:** Namen von Himmelskörpern in gesperrten Versalien, Einzelheiten in normaler Schrift, beides mit dunklem Saum. Schilder überlappen nie, auch nicht mit Bedienfeldern. Das wichtigere gewinnt.
- **Ebenen:** Raster, Objekte, Route und Schilder werden getrennt gemerkt und höchstens zehnmal je Sekunde neu gezeichnet.

## Farbgebung und Nachbearbeitung

2D und 3D teilen sich `FILM`:

| Wert | Einstellung |
|---|---|
| Bloom | Stärke 0,6, Radius 0,5, Schwelle 0,9 |
| Sättigung | 0,94 |
| Kontrast | 1,05 |
| Wärme | 0,018 (Lichter wärmer, Schatten kühler) |
| Vignette | 0,12 |

Reihenfolge im Cockpit: Bild, Bloom, SMAA, Ausgabe mit Tonwertkurve. Kein Linseneffekt, keine Farbsäume, kein Filmkorn.

## Art Rules

Diese Regeln stehen in Kurzform über jeder zeichnenden Datei.

1. Farben, Radien, Striche und Dauern kommen aus `tokens.js`.
2. Verläufe haben eine Aufgabe (Licht, Himmel, Füllstand) und bei Flächen höchstens zwei Stufen. Kein Violett als Dekoration.
3. Leuchten dürfen nur eingeschaltete Dinge: Triebwerk, Lampe, Anzeige, Sonne.
4. Teilchen haben eine Ursache: Abgas, Staub, Trümmer, Wetter.
5. Ein Symbolsatz, 24er-Raster, 2 px, runde Enden.
6. Jedes Detail deutet eine Funktion an.
7. Die Silhouette entscheidet.
8. Licht von oben links, im Flug von der Sonne.
