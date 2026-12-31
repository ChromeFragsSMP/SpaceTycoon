# Playtest-Summary „Space Tycoon“, Runde 2026-12-31

Grundlage: `neuling-`, `stratege-` und `grenzgaenger-2026-12-31.md` samt Protokollen. Nachgestellt mit der Sitzung `reviewer` im Fenster 1280 × 720. Bildnummern ohne Pfad liegen unter `reviewer-bilder/`.

**Nachtrag:** P01 bis P26 (Major, Minor und Cosmetic) sind behoben, siehe [BUGS.md](../BUGS.md) B29 bis B53. Aus P26 bleiben nur die englischen Wörter im Cockpit, sie waren so bestellt. P27 bis P34 (Player friction) sind unverändert offen. Der Text unten beschreibt das Spiel vor den Korrekturen.

## 1. Kurzfassung

Kein Absturz, kein Einfrieren, kein verlorener Spielstand: Es gibt keinen Blocker. Vier Funde sind Major, alle vier ließen sich nachstellen. Bei allen vieren verlässt sich der Spieler auf eine Auskunft des Spiels und verliert dadurch Geld, einen Auftrag, ein Messgerät oder eine Rakete. Am breitesten gemeldet sind die immer leeren Balken „Luft“ und „Düsen“ (alle drei Tester), sie kosten aber nichts außer Nerven. Den Testern gefielen vor allem KONRAD, das Aussehen und die erste Mondlandung, Geld und Zeit setzen dagegen niemanden unter Druck.

| Stufe | Anzahl |
| --- | --- |
| Blocker | 0 |
| Major | 4 |
| Minor | 16 |
| Cosmetic | 6 |
| Player friction | 8 |

Gezählt sind Tabellenzeilen. P25, P26 und P34 fassen mehrere Kleinigkeiten zusammen.

## 2. Priorisierte Liste

N = Neuling, S = Stratege, G = Grenzgänger. Was sich nicht nachstellen ließ, steht in Abschnitt 3.

### Major

| Nr. | Stufe | Ansicht | Was geschieht | Schritte mit Seed | Gemeldet von | Nachgestellt | Folge für den Spieler |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P01 | Major | Flug, Knopf „Messen“ | Wurde am Ort schon einmal gemessen, ist der Knopf blass und ohne „+FP“, auch wenn ein laufender Auftrag genau diese Messung verlangt. KONRAD sagt dazu: „Das kennen wir hier schon.“ Drückt man trotzdem, wird der Auftrag erfüllt und bezahlt. | Seed 303: „Hüpfer“ starten, in der Atmosphäre T drücken, landen. Auftrag „Messung über der Erde“ (Thermometer in der Atmosphäre) annehmen, erneut starten: Knopf grau (Bild 098). T drücken: +4,1 Mio. €, +3 FP (101). | N, S | Ja, mit Seeds 101, 202 und 303 | Wer der Anzeige glaubt, lässt bezahlte Aufträge liegen. S flog so an 3,9 Mio. € vorbei. |
| P02 | Major | KONRAD, Mondflug mit knapper Reserve | Vor dem Start: „Hinflug, Landung und Rückflug sind gedeckt, am Ende bleiben 63 m/s Reserve.“ In der Mondumlaufbahn bricht KONRAD das Programm ohne Begründung ab und bietet die Landung nur noch an mit „Achtung, danach reicht es nicht mehr nach Hause“. Die Warnung ist falsch. | Seed 202: Protokoll des Strategen, Zeilen 1 bis 290, „Mondfahrer“ für 6,8 Mio. €, „Losfliegen“ (704). Abbruch bei 1T 04:20 (724). Trotzdem gelandet (738), „Zurückfliegen“, auf der Erde angekommen (768). | S | Ja. T war nicht gedrückt, ist also nicht der Auslöser. Tritt nicht immer auf: S flog einmal ohne Abbruch durch, bei mir ebenso zwei Flüge mit rund 200 m/s Reserve. | Wer umkehrt, verpasst die Etappe Mondlandung (35 Mio. €, 26 FP) und alle Mondaufträge an Bord, obwohl der Treibstoff reicht. |
| P03 | Major | Flug mit „Hüpfer“, Taste P | P steht in der Tastenliste des Spiels als „Fallschirm“ (`grenzgaenger-bilder/fenster-040.png`), tut beim „Hüpfer“ aber nichts und meldet nichts. Leertaste und roter Knopf wirken, der Knopf ist auch mit „Leertaste“ beschriftet. Beim „Kiebitz“ wirkt P. | Seed 303: Neues Spiel, Montagehalle, „Zur Startrampe“, „Senkrecht hinauf“, nach 6 s „Selbst fliegen“, P drücken, warten. | G | Ja, zwei Flüge. Einmal Absturz mit 109 m/s (023). Einmal nach zweimal P die Leertaste gedrückt, der Schirm ging sofort auf (042). | Rakete verloren (3,1 Mio. €), Rettungsdienst 0,2 Mio. €, die Person fällt 2 Tage aus. Trifft gleich den ersten Flug. |
| P04 | Major | Montagehalle, Messgeräte, „An die empfohlene Stelle“ | Bei KONRADs Mondrakete sitzt die empfohlene Stelle an Stufe 2. Die ist vor der Ankunft am Mond abgeworfen, das Gerät mit ihr. An der Landestufe wird kein Platz angeboten, einen Hinweis gibt es nicht. | Seed 202: Tankbau, Vakuumtriebwerke, Landetechnik, Messtechnik erforschen, „KONRAD baut“ → Mond → Landen und zurück, Kamera → „An die empfohlene Stelle“ (292, 294), losfliegen. | S (aus dem Aufbau geschlossen) | Ja, zweimal bis zum Mond geflogen. Die Kamera fehlt am gelandeten Schiff (361, 889). In der Atmosphäre bot „Messen“ mit Kamera noch +2 FP, nach dem Abwurf war der Knopf im Erdorbit grau (871). | Das Gerät ist bezahlt (Kamera 0,3, Spektrometer 0,8 Mio. €) und misst am Ziel nichts. |

### Minor

| Nr. | Stufe | Ansicht | Was geschieht | Schritte mit Seed | Gemeldet von | Nachgestellt | Folge für den Spieler |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P05 | Minor | Zu Fuß, Balken „Luft“ und „Düsen“ | Beide Balken sind immer schwarz. Die Düsen gehen dabei wirklich zur Neige und erholen sich, der Balken zeigt es nicht. Luft ging auch nach über drei Tagen auf dem Mond nicht aus. | Seed 303: landen, F, Leertaste mehrmals lange halten. Seed 202: auf dem Mond aussteigen, Zeitraffer ×10.000. | N, S, G | Ja, Erde und Mond (140, 149, 402) | Alle drei lasen die Balken als leer, N und G rechneten damit zu ersticken. Den Stand der Düsen kann niemand ablesen. |
| P06 | Minor | Umlaufbahn, „Weiterreisen“ | Fehlbetrag und Liste passen nicht zusammen. Mond „hin 842“, im Tank 654, gemeldet: „12 m/s fehlen“. | Seed 101: „Kiebitz“ in die Umlaufbahn, „Weiterreisen“ → „Mond“ → „Trotzdem versuchen“. | N, G | Ja (1067, 1076), auch das Stranden | 12 klingt nach fast geschafft. N strandete und verlor das Schiff. Dass es nicht reicht, sagt das Fenster allerdings deutlich. |
| P07 | Minor | Flug und Karte | Die Karte „Etappe geschafft“ liegt über KONRADs Sprechblase. Auf dem Handy ist die Erklärung ganz und „Verstanden“ halb verdeckt. | Seed 202: erste Mondlandung. Seed 303 am Handy: „Hüpfer“, Karte bei rund 2 km öffnen. | N, G | Ja im Fenster (352), Handy nur am Bild des Testers geprüft (`handy-039.png`) | Der wichtigste Hinweis ist gerade dann einige Sekunden nicht lesbar. |
| P08 | Minor | „KONRAD baut“, Mond | Eine der Mondraketen, die KONRAD entwirft (7,9 Mio. €, 23 Teile), hat kein Thermometer, obwohl der Auftrag „Messung am Mond“ läuft. Die andere (6,8 Mio. €, 22 Teile) hat eines. „Messen“ gibt es trotzdem, es liefert nur den Bordbericht. | Seed 202: vier Mondangebote annehmen, Technik wie bei P04, „KONRAD baut“ → Mond → Landen und zurück. | S | Ja, zweimal entworfen (289, 825), einmal damit gelandet: T brachte +3 FP, den Auftrag nicht (360) | Der Flug bringt den Auftrag über 14,4 Mio. € nicht ein. Man merkt es erst am Mond. |
| P09 | Minor | „KONRAD baut“, Fracht | Mit „Landen und zurück“ springt die Fracht von „Satellit“ auf „Keine“. Kein Hinweis, auch das Ergebnis nennt keine Fracht. | Seed 202 oder 101: Unbemannter Flug und Landetechnik erforscht, Mond → Satellit → Landen und zurück. | N | Ja (815, 819) | Man fliegt ohne Satellit los, wenn man es nicht sieht. |
| P10 | Minor | Karte, Kasten „Manöver“ | Nach dem ersten Klick auf + bei „Vorwärts“ kommt eine Zeile dazu, der Kasten rutscht hoch, unter der Maus liegt nun + von „Seitlich“. | Seed 101: „Kiebitz“ in der Umlaufbahn, Karte, eigene Bahn anklicken, bei „Vorwärts“ fünfmal +. | N | Ja: Vorwärts 1, Seitlich 4 (1048) | Falsches Manöver, das man zurückstellen muss. |
| P11 | Minor | Montagehalle, „Zur Startrampe“ | Der zweite Klick eines Doppelklicks trifft auf der Rampe „Senkrecht hinauf“, der Countdown läuft. | Seed 303: Neues Spiel, Montagehalle, Hinweis schließen, Knopf doppelt klicken. | G | Ja (010) | Ungewollter Start. „Start absagen“ ist nur etwa 3 s möglich, KONRAD fliegt danach aber selbst und landet sicher. |
| P12 | Minor | Aufträge, „Kundschaft anrufen“ | Ein Doppelklick ruft zweimal an und kostet 0,6 statt 0,3 Mio. €. | Seed 303: Aufträge, Knopf doppelt klicken. | G | Ja, 22,3 auf 21,7 Mio. € (061) | 0,3 Mio. € weg, vier Angebote ungesehen ersetzt. |
| P13 | Minor | Aufträge, „Kundschaft anrufen“ | „Holt sofort vier neue Angebote ein“ bringt nur zwei, bei vollem Preis. | Seed 202: nach dem ersten Orbitflug alle vier Angebote annehmen, dann anrufen. | S | Ja (237) | Halbe Leistung für 0,3 Mio. €. |
| P14 | Minor | Flug, „Selbst fliegen“ | Beim Übernehmen im Aufstieg springt der Schub von 100 auf 0. KONRAD sagt nichts dazu. | Seed 303: „Senkrecht hinauf“, nach 6 s „Selbst fliegen“. | G | Ja, zweimal (016) | Die Rakete fällt, bis man es bemerkt. Verschärft P03. |
| P15 | Minor | Cockpit | In der Atmosphäre steht „Aufschlag in 0 s“ und „Bodennähe, 0 s“, obwohl der Boden weit weg ist. | Seed 303: „Hüpfer“ auf 50 km, Tab, A, in die Atmosphäre fallen. | G | Ja, bei 31,7 und 26,9 km (117, 120) | Falscher Alarm, die Zeit bis zum Boden ist nicht ablesbar. |
| P16 | Minor | Zu Fuß, Taste 0 | Hält den Zeitraffer nicht an. Komma und Minusknopf wirken. | Seed 303: aussteigen, Zeitraffer hoch, 0 drücken. | G | Ja, auch im Fenster, ×1.000 und ×10.000 (161, 405) | Zeit läuft weiter, bis man eine andere Taste findet. |
| P17 | Minor | Erste Mondlandung und Flagge | 8 FP zur Landung und 5 FP zur Flagge werden gutgeschrieben, ohne dass das Spiel es sagt. | Seed 202: FP vor dem Mondflug, nach der Landung und nach der Flagge im Zentrum ablesen. | S | Ja, 69 statt 61 FP, nach der Flagge 74 (372, 419) | Zugunsten des Spielers, aber die Buchführung geht nicht auf. |
| P18 | Minor | Labor, „Erforschen“ | Ein Doppelklick erforscht und wechselt sofort in die Montagehalle, weil der Knopf dort seine Aufgabe wechselt. | Seed 303 oder 101: Thema wählen, „Erforschen“ doppelt klicken. | G | Ja (1228) | Man sieht nicht, was man bekommen hat. Bezahlt wird nur einmal. |
| P19 | Minor | Mondbasis, „Liefern“ | „Günstiger geht es selbst“ stimmt mit KONRADs Frachter nicht: 10,2 Mio. € für 3 t, Linienflug 9,3 Mio. € für 6 t. | Seed 202: Basis errichten, „Liefern“ öffnen, dann Frachter von KONRAD bauen lassen. | S | Nicht versucht | Wer dem Rat folgt, zahlt mehr. Ein selbst gebauter Frachter wurde nicht verglichen. |
| P20 | Minor | Einstellungen | Die Reiter springen je nach Inhalt um bis zu 60 Bildpunkte. | Seed 303: Einstellungen, Reiter wechseln. | G | Nicht versucht | Klicks gehen daneben. |

### Cosmetic

| Nr. | Stufe | Ansicht | Was geschieht | Schritte mit Seed | Gemeldet von | Nachgestellt | Folge für den Spieler |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P21 | Cosmetic | Raumfahrtzentrum | „1 Proben“, „1 Angebote“. | Seed 101: ersten Stein abgeben. | N, S, G | Ja für „1 Proben“ (1108) | Keine |
| P22 | Cosmetic | Cockpit, oben Mitte | „Bodennähe in …“ liegt auf KONRADs Text, beides kaum lesbar. | Seed 303: „Hüpfer“ über der Atmosphäre im Sinkflug, Tab, A. | N, G | Ja (114) | Kurz unlesbar |
| P23 | Cosmetic | Labor | „Vakuumtriebwerke“ ragt aus dem Kästchen. | Seed 101: Labor öffnen. | N, S | Ja (986) | Keine |
| P24 | Cosmetic | Handy, erster Flug | Hinweis nennt die Leertaste, die es am Telefon nicht gibt. | Seed 303 am Handy: „Hüpfer“ starten, 8 s warten. | G | Nicht versucht, Bild des Testers eindeutig (`handy-034.png`) | Kurzes Stutzen, der Knopf „Schirm“ ist zu sehen |
| P25 | Cosmetic | Karte im Flug | Der Hinweis zum Manöver bleibt nach dem Verlassen der Karte stehen. Auf der Karte verdeckt KONRADs Kopf den Knopf „Schiff“. | Seed 101: erster Flug, Karte, Hinweis stehen lassen, M. | N | Nicht versucht | Gering |
| P26 | Cosmetic | Verschiedene | „ENGAGED“ und „STANDBY“ auf Englisch (G). „ohne sie“ beim Satelliten (N). Zwei Leute mit demselben Spruch (N). Glückwunsch nennt zwölf Millionen statt 7,1 (S). Museum zählt Sorten statt Stücke (S). Preise ohne Einheit (S). Konto ab 100 Mio. € ohne Nachkommastelle (S). Ida laut Quartier „über der Erde“, obwohl die Rakete am Boden steht (G). Personalnummern springen von 003 auf 020 (G). „Scheitel“ kleiner als „Tiefpunkt“ (S). | siehe Berichte | N, S, G, je einzeln | „ENGAGED“, „STANDBY“, „ohne sie“ und das Konto ja, der Rest nicht versucht | Keine bis gering |

### Player friction

| Nr. | Stufe | Ansicht | Was geschieht | Schritte mit Seed | Gemeldet von | Nachgestellt | Folge für den Spieler |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P27 | Player friction | Flug, gestrandet ohne Treibstoff | „Zur Erde zurück“ wird weiter angeboten und sagt erst nach dem Klick „Kein Treibstoff zum Abbremsen.“ Den Rettungsdienst gibt es nur im Kontrollzentrum, im Flug weist nichts darauf hin. | Seed 101: wie P06. | N, G | Ja (1090) | N war hier am nächsten am Aufhören. |
| P28 | Player friction | Startrampe mit Satellitenrakete | Es öffnet sich die Planetenliste, der Erdorbit steht nicht darin. Man muss sie schließen, um „In die Umlaufbahn“ zu finden. | Seed 101 oder 202: Satellitenrakete für den Erdorbit, „Zur Startrampe“. | N, S | Nicht versucht | Suchen und Raten |
| P29 | Player friction | Wirtschaft | Kaum Druck: 213 Mio. € nach drei Tagen, keine Gehälter, Vorspulen und Zurückgeben kosten nichts. Dieselben Steine zahlen mehrfach. Satelliten brauchen rund 180 Tage bis zur Deckung. | Seed 202: Kassenbuch im Bericht. | S, G | Nicht versucht | Geld verliert als Ziel den Reiz. |
| P30 | Player friction | Flug und zu Fuß, Tasten | F und G tun in manchen Lagen nichts und sagen nichts, etwa F 8 m neben dem Schiff oder im Flug. | Seed 303: F am Fallschirm. | N, G | Ja für F im Flug (131) | Man weiß nicht, ob man etwas falsch macht. |
| P31 | Player friction | Flug, Fachwörter | „Δv“, „FP“, „Scheitel“, „gerefft“, „1,7×“ und mehrere Zeichen bleiben unerklärt. In der Zielliste fehlt die Bedeutung von Rot. | Seed 101: erster Flug und „Weiterreisen“. | N | Nicht versucht | Laien raten oder ignorieren die Zahlen. |
| P32 | Player friction | Kontrollzentrum und Bergung | Für den gelandeten „Hüpfer“ werden 2,9 Mio. € Rettungsdienst verlangt, „Übernehmen“ und „Bergen“ brächten 2,8 Mio. € ein. Wovon der Ertrag beim Bergen abhängt (vermutlich von der Entfernung), erfährt man vorher nicht. | Seed 303: „Hüpfer“ landen, ins Zentrum wechseln, Kontrollzentrum. | G, S (Bergung) | Nicht versucht | Teurer Irrtum möglich |
| P33 | Player friction | Quartier und Besatzung | Was Flug, Forschung und Technik bewirken, steht nirgends. | Seed 202: Besatzung wählen. | S | Nicht versucht | Auswahl nach Gefühl |
| P34 | Player friction | Erster Sinkflug, Karte am Handy | Der Sinkflug am Schirm zieht sich, Vorspulen muss man selbst entdecken (N). Auf der Handykarte bleibt nur ein schmaler Streifen frei (G). | Seed 101, Seed 303 am Handy. | N, G, je einzeln | Nicht versucht | Leerlauf, wenig Übersicht |

## 3. Nicht bestätigt oder aussortiert

- **Nach dem Neuladen im Aufstieg fehlt der Weg in die Umlaufbahn (G, Fund 12).** Zweimal mit dem „Kiebitz“ bei 45,2 km während „Beschleunige auf Kreisbahngeschwindigkeit“ neu geladen (Seed 101 statt 303). Beide Male stand „In die Umlaufbahn“ zur Wahl (1141, 1209), einmal habe ich es gedrückt und KONRAD erreichte die Umlaufbahn. G hat es einmal bei 46 km gesehen, ohne Bild. Ausschließen kann ich es für diese Lage nicht.
- **T als Auslöser des Programmabbruchs (S, Fund 7).** Widerlegt, siehe P02.
- **Einzelne Klicks ohne Wirkung (N, S, G).** Alle drei nennen das, jeder an anderer Stelle und nie wiederholbar. Alle drei vermuten das Spielwerkzeug, weil zwischen zwei Befehlen kaum Spielzeit vergeht. Nicht gezielt nachgestellt, Ursache offen.
- **Basis: +0,33 FP oben, +0,28 FP im Labor (S).** Einmal gesehen, Herkunft des Rests unklar, nicht nachgestellt.
- **Nach dem Neuladen zu Fuß sitzt die Person im Schiff (G).** Kein Verlust, vom Tester selbst als praktisch beschrieben.
- **Bitten um neue Funktionen:** keine gemeldet.

## 4. Was den Testern gefallen hat

- **KONRAD** (alle drei): baut, rechnet, fliegt und hat trockenen Humor. S fand seine Treibstoffzahlen bei der Ankunft bestätigt.
- **Aussehen** (alle drei): einheitlich und detailreich, besonders Raketen, Mond und Montagehalle.
- **Die erste Mondlandung** mit Flagge und Steinen (N, S und G, auch am Handy).
- **Klarer Einstieg** (alle drei): Das nächste Ziel steht unten links, nach wenigen Klicks ist man in der Luft.
- **Scheitern ist erlaubt** (N, G): Die Besatzung überlebt, der Rettungsdienst hilft, dazu gibt es einen Orden.
- **Neuladen ist sicher** (S, G): Geld, Ort und Flug stimmten auch mitten im Schub.
- **Planung** (S): Probeflug, „Reicht das für“, gebündelte Aufträge, Schiffe, die im Flug warten.
- **Unsinn wird freundlich abgefangen** (S, G): leerer Bautisch, seltsame Namen, kaputter Spielstand.

## 5. Noten

| | Neuling | Stratege | Grenzgänger |
| --- | --- | --- | --- |
| Verständlichkeit | 3 | 4 | 4 |
| Bedienung | 3 | 4 | 3 |
| Spielspaß | 4 | 4 | 4 |
| Aussehen | 5 | 5 | 4 |
| Lust weiterzuspielen | 4 | 4 | 4 |

Die Tester nennen keine Skala. Nach ihren Begründungen ist 5 die beste Note.

## 6. Grenzen dieser Runde

- **Nicht gespielt:** Landung auf Mars oder weiter draußen, Rover, Stationen, Eisabbau, späte Forschung, Raketen von Hand bauen. Selbst geflogen wurde nur stückweise, fast alles Weite flog KONRAD.
- **Kaum gespielt:** Handy nur durch G (10,6 min), Sandbox nur durch G, Mondbasis nur durch S (Lauf 1).
- **Nicht beurteilbar:** Ton, Flüssigkeit und das Gefühl der Steuerung. Die Tester sahen Standbilder, zwischen zwei Eingaben stand die Zeit.
- **Belege:** Bilder und Protokolle früherer Durchgänge von S und G sind gelöscht. Für P19 und Teile von P29 gibt es nur Notizen.
- **Seed:** Gleiche Eingaben führten nicht immer zum gleichen Ergebnis. Mit Seed 202 und demselben Protokoll entwarf KONRAD einmal eine Mondrakete für 7,9 Mio. €, einmal eine für 6,8. P02 und P08 brauchen deshalb eventuell mehrere Anläufe.
- **Nachstellung:** nur im Fenster, nicht am Handy. Die meisten Player-friction-Punkte beruhen allein auf den Berichten.
