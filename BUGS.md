# Fehlerliste

Gefunden durch Selbstspiel: feste Kernpfade, Zufallsspiel mit festen Saaten, gezielt verdrehte Spielstände, Vergleichsbilder und entzogene Grafikkontexte. Wie die Tests laufen, steht in [tests/README.md](tests/README.md).

Schwere: **Crash** (Spiel stürzt ab), **Blocker** (es geht nicht mehr weiter), **Major** (falsches Ergebnis, Verlust oder Vorteil), **Minor** (störend), **Cosmetic** (nur Aussehen). Alle Tests zu B01 bis B12, B22 und B24 bis B28 stehen in `tests/fehler.test.js` und schlagen ohne die jeweilige Korrektur fehl. Wo keine Saat steht, hängt der Fehler nicht vom Zufall ab, die Tests laufen mit Saat 12345.

| ID | Ansicht | Beschreibung | Repro (Seed + Schritte) | Schwere | Fix (Datei + Änderung) | Regressionstest | Stand |
|---|---|---|---|---|---|---|---|
| B01 | Flug, Rampe | „Start absagen“ und „Bergen“ zahlten bei Doppelklick zweimal | Neues Spiel, Hüpfer auf die Rampe, zweimal schnell „Start absagen“: 22,87 → 26 → 29,13 Mio. | Major | `js/game/mission.js`: ein beendeter Flug bucht nicht noch einmal | `fehler.test.js` B01, `stand.spec.js` B01 | fixed + tested |
| B02 | Quartier | Alles Geld für Personal ausgegeben, danach reicht es für keine Rakete, und der Förderverein kam nur nach Abstürzen | Neues Spiel, im Quartier einstellen, bis nichts mehr geht: 2,4 Mio. bleiben, die billigste Rakete kostet 3,13 | Blocker | `js/game/game.js`: `rescueBudget()` prüft auch im Raumfahrtzentrum und am Tageswechsel, höchstens alle 30 Tage | `fehler.test.js` B02, `stand.spec.js` B02 | fixed + tested |
| B03 | Kontrollzentrum | Gestrandete Besatzung, Geld reicht nicht für die Rettung: Sackgasse | Besatzung ohne Treibstoff im All, Kasse unter 2,9 Mio. | Blocker | `js/game/game.js`: wie B02, Rettungskosten zählen mit | `fehler.test.js` B03 | fixed + tested |
| B04 | Flug, Boden | Ausgeschöpftes Bohrloch war nach Sichern und Laden wieder voll, Proben ohne Ende | Landen, dreimal bohren, neu laden, weiterbohren | Major | `js/game/mission.js`: Bohrungen gehören zum gesicherten Flug | `fehler.test.js` B04 | fixed + tested |
| B05 | Flug, zu Fuß | Mitgenommenes Fundstück lag nach dem Übernehmen des Schiffs wieder da | Fundstück aufnehmen, Schiff verlassen, wieder übernehmen | Minor | `js/game/mission.js`: Fundstücke an Bord werden gesichert | `fehler.test.js` B05 | fixed + tested |
| B06 | Flug, Station | Angedockt war nach dem Laden nicht mehr angedockt | An Station andocken, neu laden | Major | `js/game/mission.js`: Andockzustand wird gesichert | `fehler.test.js` B06 | fixed + tested |
| B07 | Basis | Wer auf Expedition war, ließ sich gleichzeitig heimholen oder ins Schiff setzen | Expedition starten, dieselbe Person heimholen | Minor | `js/game/base.js`: `away()`, geprüft in `game.js` und `mission.js` | `fehler.test.js` B07 | fixed + tested |
| B08 | Basis | Mehr Bewohner als Betten, wenn Schiff und Linienflug zugleich ankamen | Leute per Linienflug bestellen, vor der Ankunft per Schiff einziehen lassen | Minor | `js/game/base.js`: `room()` zählt Angemeldete mit | `fehler.test.js` B08 | fixed + tested |
| B09 | Basis | Bewohntes Quartier ließ sich abreißen | Basis voll belegen, Quartier abreißen | Minor | `js/game/base.js`: Abriss nur, wenn danach genug Betten bleiben | `fehler.test.js` B09 | fixed + tested |
| B10 | Montagehalle | „Zwei Gäste“ belegten einen Platz, derselbe Gast ließ sich auf zwei Schiffe buchen | Tourismus-Auftrag annehmen, zwei Raketen damit starten | Major | `js/game/mission.js`, `js/game/game.js`, `js/ui/hangar.js`: ein Platz je Gast, `bookable()` | `fehler.test.js` B10 | fixed + tested |
| B11 | Titelbild | Beschädigter Spielstand (leere oder falsche Felder) hielt das Spiel beim Start an | Im Stand `bases` auf `null` oder `money` auf Text setzen, laden | Crash | `js/game/state.js`: `migrate()` prüft die Art jedes Felds | `fehler.test.js` B11 | fixed + tested |
| B12 | Flug, Station | Wer wegflog, galt weiter als angedockt: Tanken aus der Ferne, Station klebte am Schiff | Andocken, wegfliegen, „Tanken“ | Major | `js/game/mission.js`: Schub, Landung oder anderer Himmelskörper löst die Verbindung | `fehler.test.js` B12 | fixed + tested |
| B13 | Cockpit | Shader-Warnung `KHR_parallel_shader_compile` bei jedem Einstieg | Zufallsspiel, Saat 1: Flug, Cockpit | Cosmetic | `js/ego/cockpit-scene.js`: asynchron übersetzen nur, wo der Browser es kann | Konsolenüberwachung in allen Browsertests, `fuzz.spec.js` | fixed + tested |
| B14 | Montagehalle, alle Räume | Nach Verlust der Grafikkarte blieb die Werkstoff-Beleuchtung für immer aus | Montagehalle öffnen, Kontext entziehen und zurückgeben | Major | `js/render/material.js`: um Rückgabe bitten und neu einrichten | `kontext.spec.js` „Grafikkarte weg und wieder da“, fünf Räume | fixed + tested |
| B15 | alle Räume | Blender-Modelle erschienen nach dem Verlust nicht mehr | Wie B14 mit eingeschalteten Modellen | Major | `js/render/fotograf.js`, `js/render/atelier.js`: Bestellungen warten, statt gesperrt zu werden | `kontext.spec.js` B23 (Halle, Flug, Basis) | fixed + tested |
| B16 | Zentrum, Flug | Filmlook kam nach dem Verlust nicht zurück | Zentrum öffnen, Kontext entziehen und zurückgeben | Minor | `js/render/film.js`: `found()` richtet ihn wieder ein | `kontext.spec.js` zentrum, flug | fixed + tested |
| B17 | Basis | Bild blieb nach der Rückgabe schwarz | Basis öffnen, Kontext entziehen und zurückgeben | Major | `js/render/baseview.js`: Leinwand wird wieder eingeblendet | `kontext.spec.js` basis | fixed + tested |
| B18 | Cockpit | Warnung `WEBGL_lose_context` beim Abbau nach dem Verlust | Cockpit öffnen, Kontext entziehen | Minor | `js/ego/cockpit-scene.js`: einen verlorenen Kontext nicht noch einmal wegwerfen | `kontext.spec.js` Cockpit | fixed + tested |
| B19 | Basis | „+0,62 FP am Tag“ lag bei 1280 × 720 über der Stromanzeige | Basis mit Labor, Fenster 1280 × 720 | Cosmetic | `css/bau.css`, `js/ui/baseroom.js`: beide stehen im selben Fluss, Zahlen brechen nicht um | `anordnung.spec.js`, sechs Fenstergrößen | fixed + tested |
| B20 | Cockpit, Karte | Namen am Kartenrand lagen unter den Statuszeilen, „Nest 1“ war unlesbar | Umlaufbahn um die Erde, Station auf der Unterseite, Cockpit | Cosmetic | `js/ego/bridge.js`: Statuszeilen gelten beim Beschriften und Einpassen als belegt | `kontext.spec.js` B20, Bild `cockpit-armaturen` | fixed + tested |
| B21 | Einstellungen | Während eines Sandbox-Flugs einen normalen Stand einlesen (oder umgekehrt) löschte den Flug samt Besatzung. Neu beginnen im Flug legte kurz den alten Stand zurück | Sandbox, Hüpfer auf die Rampe, Einstellungen, Spielstand, normalen Stand einlesen | Major | `js/main.js`: `play()` sichert den anderen Spielstand vollständig, denselben ersetzt es | `stand.spec.js` B21 (zwei Tests) | fixed + tested |
| B22 | Quartier | Wer durch B21 verloren ging, stand auf ewig „im Flug“ | Stand mit einer Person „im Flug“, aber ohne Flug, laden | Major | `js/game/state.js`: `migrate()` holt Verschollene zur Erde zurück, das repariert auch betroffene alte Stände | `fehler.test.js` B22 | fixed + tested |
| B23 | alle Räume | Nach Verlust der Grafikkarte bis zu 95 Warnungen „object does not belong to this context“ beim Aufräumen der Modelle | Montagehalle mit Modellen, Kontext entziehen, zurückgeben, andere Rakete laden | Minor | `js/render/modelle.js`, `js/render/fotograf.js`: Modelle vergessen ihre Puffer schon beim Verlust | `kontext.spec.js` B23 | fixed + tested |
| B24 | Flug, KONRAD | Feststofftriebwerke zündeten schon beim Planen, Stunden zu früh und in die falsche Richtung. Das Schiff verglühte mit vollem Tank | „Kiebitz“ mit ungenutzten Boostern in 90 km Umlaufbahn, Reiseziel Mars | Major | `js/sim/autopilot.js`: erst ausrichten und warten, dann zünden, Überschuss zurückdrehen, Brennschluss abwarten. Eine Landung mit solchen Triebwerken lehnt KONRAD ab | `fehler.test.js` B24 | fixed + tested |
| B25 | Flug, KONRAD | Absturz bei der Landung mit 314 m/s Seitentempo: Die Bremsrechnung kannte keinen Brennschluss einzelner Triebwerke | „Marsvogel“ aus 90 km Umlaufbahn nach Kallisto, „Albatros“ zum Mars (kippte um) | Major | `js/sim/autopilot.js`: `brake()` rechnet mit dem Schubverlauf bis zum letzten Tropfen | `fehler.test.js` B25 | fixed + tested |
| B26 | Flug, KONRAD | Heimflug ohne Ende: Das Schiff verließ die Erde, KONRAD wartete ewig auf den Wiedereintritt | „Hüpfer“ mit Kurs Neptun, nach „Treibstoff alle“ den Heimflug wählen | Major | `js/sim/autopilot.js`: auf dem Weg hinaus erst einfangen, sonst mit Begründung abbrechen | `fehler.test.js` B26 | fixed + tested |
| B27 | Flug, KONRAD | Reiseziel Basis auf dem Mars: KONRAD landete 10 bis 30 km daneben. Die Zielrechnung kannte die Fallschirme nicht, die in 8 km Höhe öffnen. Auf dem Mond je nach Gelände bis 1,5 km daneben | „Marsvogel“ zu einer Basis auf dem Mars | Major | `js/sim/autopilot.js`: Fallschirme in `brake()` und `fall()`, Bremsen auf das Ziel statt nur auf die Höhe, seitliches Versetzen im langsamen Abstieg, erst aufrichten, dann aufsetzen | `fehler.test.js` B27 | fixed + tested |
| B28 | Flug, KONRAD | Am offenen Fallschirm pendelte eine schwere Rakete minutenlang über dem Boden, bis KONRAD aufgab. Bei seitlichem Versatz setzte er mitunter schräg auf und kippte | „Marsvogel“ mit vollen Tanks aus der Marsumlaufbahn landen, „Albatros“ auf Kallisto | Major | `js/sim/autopilot.js`: am Schirm nur kleine Neigungen, Seitentempo höchstens so hoch, wie es sich wieder abbremsen lässt | `fehler.test.js` B27 | fixed + tested |

## Offen

Kein bekannter Fehler ist offen.

## Risiken

- **Bildrate auf echter Hardware.** Gemessen wurde auf einem Rechner ohne Grafikkarte, dort zeichnet der Prozessor. 30 Sekunden je Ansicht (Cockpit 25), 1280 × 720, Zeit für 95 von 100 Bildern: Montagehalle 17 ms, Flug 17 ms, Karte 20 ms, das liegt über 45 Bildern je Sekunde. Raumfahrtzentrum 122 ms und Cockpit 192 ms liegen darunter. Im Raumfahrtzentrum entfallen davon höchstens 2,4 ms auf das Spiel, im Cockpit 11 ms (p95), der Rest auf das Zeichnen. Ob eine Grafikkarte dort die 45 Bilder schafft, muss `npm run bildrate` auf einem solchen Rechner zeigen.
- **Reiseplanung.** Während KONRAD eine Reise berechnet, dauerte das längste Bild 38 ms, davon 12 ms im Spiel.
- **Vergleichsbilder** gelten für Linux mit SwiftShader, siehe [tests/README.md](tests/README.md). Fehler einzelner Grafiktreiber finden sie nicht.
- **Safari und Firefox** wurden nicht geprüft, nur Chromium.
- **Schwache Stufen mit Feststoff.** KONRAD verschwendet überschüssigen Schub, weil sich Feststoff nicht abstellen lässt. Das kostet Treibstoff, aber kein Schiff mehr.

## Selbstspiel

| Runde | Saat | Züge je Lage | Neue Funde |
|---|---|---|---|
| 1 | 404 | 260 | keine |
| 2 | 505 | 260 | keine |
| 3 | 606 | 400 | keine |

Jede Runde: die drei Kernpfade und das Zufallsspiel in drei Lagen (neues Spiel, Sandbox, laufende Agentur), nach den Korrekturen B01 bis B26. B27 meldete danach ein Spieler. Das Zufallsspiel fand ihn nicht, weil es nur auf Abstürze achtet und nicht darauf, ob KONRAD sein Ziel trifft. Seitdem prüfen das 140 Probelandungen und ein fester Test. Die festen Saaten 101, 202 und 303 laufen bei jedem `npm test` mit.
