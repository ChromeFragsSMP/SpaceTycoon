# Playtest-Bericht: Grenzgänger

## 1. Eckdaten

- **Persona:** Grenzgänger, der Freund, dem jedes Spiel abstürzt
- **Seed:** 303 in allen Durchgängen
- **Geräte und Dauer:**

| Durchgang | Gerät | Minuten | Eingaben |
| --- | --- | --- | --- |
| A | Fenster 1280 × 720, neues Spiel | 10,3 | 434 |
| B | Handy 390 × 844, erst neues Spiel, dann Sandbox | 10,6 | 256 |
| C | Fenster 1280 × 720, neues Spiel, vor allem zum Wiederholen von Funden | 3,7 | 151 |
| Summe | davon 43 % der Zeit auf dem Handy | 24,6 | 841 |

- **Bilder:** Bei jedem `start` löscht das Spielwerkzeug den Bilderordner. Die Bilder aus Durchgang A sind deshalb weg. Ich habe sie beim Spielen angesehen, kann sie aber nicht mehr vorlegen. Was noch da war, liegt in `playtest-reports/grenzgaenger-bilder/` (`fenster-…` ist Durchgang C, `handy-…` ist Durchgang B). Wo ein Bild fehlt, steht es beim Fund.
- **Fehlermeldungen des Browsers:** In den Antworten des Werkzeugs ist mir keine begegnet. Das Spiel ist nie abgestürzt oder eingefroren.

## 2. Erster Eindruck

Ich leite eine kleine Raumfahrtagentur mit 26 Mio. € und drei Leuten. Ich baue Raketen, fliege sie selbst oder lasse den Bordrechner KONRAD fliegen und bekomme für Etappen Geld und Forschungspunkte. Die erste Aufgabe (höher als 1 km) war sofort klar, die Rakete stand schon fertig da. Nach zwei Minuten war ich in der Luft.

## 3. Verlauf

**A, Fenster.** Erstflug mit dem „Hüpfer“ auf 110 km, Landung am Schirm, ausgestiegen, Kieselstein gesammelt, mitten im Sprung neu geladen. Danach die Ränder: Doppelklicks im Labor und an der Rampe, absichtlicher Absturz, leerer Bautisch, Unsinn als Raketenname. Mit dem „Kiebitz“ in die Umlaufbahn, während der Zündung neu geladen, dort ohne Treibstoff gestrandet. 42 Tage vorgespult, Rettungsdienst gerufen, Leute eingestellt, Aufträge angenommen. Satellit ausgesetzt und im selben Moment neu geladen. Mit fast leeren Tanks zur Venus losgeschickt.

**B, Handy.** Start im Countdown abgebrochen, Hüpfer geflogen, neu geladen, mit dem Resttreibstoff vom Landeplatz noch einmal abgehoben. In der Sandbox eine Mondrakete von KONRAD bauen lassen und auf dem Mond gelandet, dabei zweimal mitten im Schub neu geladen. Flagge gehisst, 96 m gelaufen, seltenen Stein gefunden, noch einmal neu geladen.

**C, Fenster.** Doppelklicks, Taste P und Cockpit wiederholt, leeren und unsinnigen Spielstand eingelesen.

## 4. Funde

### Fund 1: Taste P macht beim „Hüpfer“ nichts, die Rakete stürzt ab

- **Wo:** Flug mit der ersten Rakete, Fenster
- **Schritte (Seed 303):** Neues Spiel, Montagehalle, „Zur Startrampe“, zünden oder KONRAD fliegen lassen. In der Luft „Selbst fliegen“, dann einmal P drücken und abwarten.
- **Erwartet:** Der Fallschirm wird scharf. P steht so im Briefing und in der Tastenliste des Spiels („L P: Landebeine, Fallschirm“).
- **Geschah:** Keine Meldung, der rote Knopf blieb auf „Schirm“, der Schirm ging nicht auf, die Rakete zerschellte. In A hatte ich P in einem Flug viermal gedrückt, ebenfalls ohne Reaktion und mit Absturz. Die Leertaste funktioniert. Beim „Kiebitz“ gibt es einen eigenen Knopf „Schirm scharf machen P“, beim „Hüpfer“ fehlt er. Ob P beim Kiebitz wirkt, habe ich nicht ausprobiert.
- **Bild:** `fenster-019.png` (nach P), `fenster-032.png` (Absturz), `fenster-040.png` (Tastenliste)
- **Meldung:** „Aufprall mit 159 m/s. Ein Fallschirm bremst zuverlässiger als der Boden.“
- **Gestört:** 4
- **Sicherheit:** sicher (zwei Flüge)

### Fund 2: Doppelklick auf „Zur Startrampe“ startet die Rakete

- **Wo:** Montagehalle, Fenster
- **Schritte (Seed 303):** Neues Spiel, Montagehalle, Hinweis schließen, „Zur Startrampe“ doppelt klicken.
- **Erwartet:** Ich stehe auf der Rampe und kann mich umsehen.
- **Geschah:** Der zweite Klick trifft auf der nächsten Seite KONRADs Knopf „Senkrecht hinauf“, der an derselben Stelle liegt. Der Countdown läuft sofort. In A wollte ich zweimal absagen und kam beide Male zu spät. Eine Rakete ging später verloren (3,1 Mio. €), den Absturz habe ich dann allerdings selbst verursacht. Auf dem Handy passiert das nicht, dort liegt „Start“ oben.
- **Bild:** `fenster-010.png`
- **Gestört:** 4
- **Sicherheit:** sicher (viermal)

### Fund 3: Doppelklick auf „Kundschaft anrufen“ kostet doppelt

- **Wo:** Aufträge, Fenster
- **Schritte (Seed 303):** Aufträge öffnen, „Kundschaft anrufen, 0,3 Mio. €“ doppelt klicken.
- **Erwartet:** Ein Anruf, 0,3 Mio. €.
- **Geschah:** 0,6 Mio. € weg (26,7 auf 26,1). Vier Angebote sind durchgerauscht, ohne dass ich sie gesehen habe. Ein einzelner Klick kostet richtig 0,3. Bei „Einstellen“ im Quartier zählte ein Doppelklick dagegen nur einmal.
- **Bild:** `fenster-078.png` (vorher), `fenster-083.png` (nachher)
- **Gestört:** 3
- **Sicherheit:** sicher (viermal)

### Fund 4: Doppelklick auf „Erforschen“ wirft mich aus dem Labor

- **Wo:** Labor, Fenster
- **Schritte (Seed 303):** Labor, Thema wählen, „Erforschen für … FP“ doppelt klicken.
- **Erwartet:** Das Thema ist erforscht und ich sehe, was ich bekommen habe.
- **Geschah:** Nach dem ersten Klick wird aus dem Knopf „In die Montagehalle“, der zweite Klick löst das gleich aus. Die Forschung wird nur einmal bezahlt. In A bin ich dadurch mit dem nächsten Doppelklick unbemerkt an der Rampe gelandet (Fund 2).
- **Bild:** `fenster-091.png` (Labor), `fenster-095.png` (danach)
- **Gestört:** 3
- **Sicherheit:** sicher (dreimal)

### Fund 5: Luft und Düsen sehen immer leer aus

- **Wo:** zu Fuß, auf der Erde und auf dem Mond, Fenster und Handy
- **Schritte (Seed 303):** Landen, aussteigen, Balken „Luft“ und „Düsen“ ansehen.
- **Erwartet:** Ein gefüllter Balken, der abnimmt.
- **Geschah:** Beide Balken sind durchgehend schwarz, auch direkt nach dem Aussteigen, nach dem Flug mit den Düsen, 96 m vom Schiff und nach 30 Sekunden bei ×50. Die Tankbalken im Flug sind gelb gefüllt, deshalb las ich Schwarz als leer und dachte, ich ersticke gleich. Es passierte nichts. Ich weiß nicht, ob Schwarz „voll“ heißt oder die Füllung fehlt.
- **Bild:** `handy-219.png`, `handy-230.png`, `handy-236.png`, `handy-242.png`
- **Gestört:** 3
- **Sicherheit:** sicher, dass sie so aussehen, unklar, was gemeint ist

### Fund 6: Cockpit meldet „Aufschlag in 0 s“ in 25 bis 32 km Höhe

- **Wo:** Cockpit, Flug in der Atmosphäre
- **Schritte (Seed 303):** Hüpfer senkrecht hinauf, nach Brennschluss Tabulator, dann A für Handsteuerung.
- **Erwartet:** Eine Zeit, die zur Höhe passt.
- **Geschah:** Mittelbildschirm „Aufschlag in 0 s“, unten „Bodennähe, 0 s“, und das bei 32,1 km und bei 24,9 km. Kurz darauf stand unten „Tiefpunkt, 2:47 min“. Auch am Schirm in 1,1 km Höhe zeigt der Bildschirm 0 s, während die Leiste „Tiefpunkt, 3:11 min“ sagt.
- **Bild:** `fenster-142.png`, `fenster-147.png`, `fenster-112.png`
- **Gestört:** 3
- **Sicherheit:** sicher (zwei Flüge)

### Fund 7: Etappenmeldung verdeckt KONRADs Hinweise

- **Wo:** Flug und Karte, Fenster und Handy
- **Schritte (Seed 303):** Handy: Hüpfer starten, bei rund 2 km die Karte öffnen. Fenster: erste Landung nach über 35 km Höhe, oder erste Umlaufbahn.
- **Erwartet:** Ich kann beides lesen.
- **Geschah:** „Etappe geschafft“ liegt über der Sprechblase. Auf dem Handy ist die Erklärung der Karte dann komplett verdeckt und „Verstanden“ halb. Auf dem Mond ist es genauso.
- **Bild:** `handy-039.png`, `handy-214.png`; vom Fenster kein Bild mehr
- **Gestört:** 2
- **Sicherheit:** sicher (viermal)

### Fund 8: „Selbst fliegen“ schaltet im Aufstieg das Triebwerk ab

- **Wo:** Flug mit KONRAD, Fenster
- **Schritte (Seed 303):** KONRAD „Senkrecht hinauf“ fliegen lassen, kurz nach dem Abheben „Selbst fliegen“.
- **Erwartet:** Ich übernehme bei laufendem Schub.
- **Geschah:** Der Schub springt von 100 auf 0. KONRAD sagt nur „Sie haben das Steuer. Ich sehe solange aus dem Fenster.“ Kein Wort zum Triebwerk.
- **Bild:** `fenster-019.png` (Schub 0)
- **Gestört:** 3
- **Sicherheit:** sicher (dreimal)

### Fund 9: Taste 0 hält den Zeitraffer zu Fuß nicht an

- **Wo:** zu Fuß auf dem Mond, Sandbox, Durchgang im Handyformat mit Tastendruck
- **Schritte (Seed 303):** Aussteigen, Zeitraffer auf ×50, Taste 0.
- **Erwartet:** ×1, wie im Flug (dort ging ×4 auf ×1).
- **Geschah:** Es blieb bei ×50. Das Komma wirkte (×10), der Minusknopf auch (×5).
- **Bild:** `handy-245.png`
- **Gestört:** 2
- **Sicherheit:** sicher für diesen Durchgang (zweimal gedrückt), im Fensterformat zu Fuß nicht geprüft

### Fund 10: Hinweis nennt auf dem Handy die Leertaste

- **Wo:** Handy, erster Flug
- **Schritte (Seed 303):** Hüpfer starten, acht Sekunden warten.
- **Erwartet:** Ein Hinweis auf den roten Knopf, so wie an der Rampe.
- **Geschah:** „Danach macht die Leertaste den Fallschirm scharf.“ Ein Telefon hat keine Leertaste. Der Knopf „Schirm“ ist zum Glück gut zu sehen.
- **Bild:** `handy-034.png`
- **Gestört:** 2
- **Sicherheit:** sicher, dass der Text dort steht (einmal gesehen, Bild vorhanden)

### Fund 11: Treibstoffzahlen in der Zielauswahl passen nicht zusammen

- **Wo:** Umlaufbahn, „Weiterreisen“, Fenster
- **Schritte (Seed 303):** Satellit aussetzen, mit 187 m/s in den Tanks „Weiterreisen“, Venus oder Mond wählen.
- **Erwartet:** Der Fehlbetrag passt zur Liste.
- **Geschah:** Die Liste sagt Venus „hin 1.447“, danach heißt es „Treibstoff alle, 561 m/s fehlen“. Nach der Liste würden rund 1.260 fehlen. Beim Mond: „hin 842“, gemeldet 479, gerechnet rund 655.
- **Bild:** keines mehr
- **Gestört:** 2
- **Sicherheit:** sicher bei den Zahlen (Venus zweimal), unklar, ob beide Zahlen dasselbe meinen

### Fund 12: Nach dem Neuladen im Aufstieg fehlt der Weg in die Umlaufbahn

- **Wo:** Flug mit dem Kiebitz, Fenster
- **Schritte (Seed 303):** KONRAD „In die Umlaufbahn“, bei „Beschleunige auf Kreisbahngeschwindigkeit“ (46 km) neu laden, „Weiterspielen“.
- **Erwartet:** Ein Angebot, das Programm fortzusetzen. Bei der Mondreise gibt es genau das („Weiter zum Mond, unterbrochene Reise fortsetzen“).
- **Geschah:** Zur Wahl standen nur „Am Schirm landen“ und „Selbst fliegen“. Ich musste von Hand beschleunigen und war danach leer.
- **Bild:** keines mehr
- **Gestört:** 3
- **Sicherheit:** wahrscheinlich (einmal)

### Fund 13: Zwei Meldungen übereinander im Cockpit

- **Wo:** Cockpit oberhalb der Atmosphäre, Fenster
- **Schritte (Seed 303):** Hüpfer auf 110 km, T drücken, gleich danach Tabulator.
- **Erwartet:** Beide Meldungen lesbar.
- **Geschah:** „Bodennähe in 2:42 min“ lag genau auf dem Text „Bordbericht: …“, beides war kaum lesbar.
- **Bild:** keines mehr
- **Gestört:** 2
- **Sicherheit:** wahrscheinlich (einmal gesehen, in C nicht wieder in dieselbe Lage gekommen)

### Fund 14: Einzelne Klicks ohne Wirkung

- **Wo:** Fenster „Selbst fliegen“ (Kiebitz), Handy „Start“ (Mondfahrer)
- **Schritte (Seed 303):** Knopf einmal drücken.
- **Erwartet:** Er reagiert.
- **Geschah:** Je einmal passierte nichts, beim nächsten Versuch ging es. In anderen Flügen reagierten beide sofort. Es kann auch am Spielwerkzeug liegen.
- **Bild:** keines
- **Gestört:** 2
- **Sicherheit:** unklar

### Kleinkram

- Im Quartier stand Ida „auf der ‚Hüpfer‘ über der Erde“, obwohl die Rakete auf dem Startgelände stand. Einmal gesehen, sicher.
- Am Museum steht „1 Proben“. Einmal gesehen, sicher.
- Im Cockpit stehen „ENGAGED“ und „STANDBY“ auf Englisch, alles andere ist deutsch (`fenster-112.png`). Sicher.
- In den Einstellungen springen die Reiter je nach Inhalt um bis zu 60 Bildpunkte nach oben oder unten. Ich habe deshalb danebengeklickt. Sicher.
- Neu eingestellte Leute tragen Nr. 020 bis 022, die ersten drei 001 bis 003. Einmal gesehen, sicher.

## 5. Wo ich festhing oder raten musste

- **Gestrandet in der Umlaufbahn.** Nach meinem eigenen Schub waren die Tanks leer. KONRAD bot trotzdem „Zur Erde zurück“ an und sagte erst nach dem Klick „Kein Treibstoff zum Abbremsen.“ Die Lösung, der Rettungsdienst für 2,9 Mio. €, steht nur im Kontrollzentrum. Im Flug weist nichts darauf hin.
- **Tasten ohne Antwort.** F im Flug und G auf der Erde tun nichts und sagen nichts. Ich wusste nicht, ob ich etwas falsch mache.
- **Rettungsdienst am eigenen Startplatz.** Für den gelandeten Hüpfer wurden im Kontrollzentrum ebenfalls 2,9 Mio. € verlangt. „Übernehmen“ und dann „Bergen“ brachte dagegen 2,8 Mio. € ein. Von „Bergen“ steht im Kontrollzentrum nichts.
- **Zeit kostet nichts.** Ich habe über 40 Tage vorgespult, eine Person hing dabei in der Umlaufbahn, das Geld blieb gleich. Ich hatte nie das Gefühl, mich beeilen zu müssen.
- **Neu laden zu Fuß.** Danach sitzt die Person wieder im Schiff, auch aus 96 m Entfernung. Praktisch, aber es wirkt wie Teleportieren.
- **Karte auf dem Handy.** Zwischen Sprechblase, KONRADs Kasten und Instrumenten bleibt nur ein schmaler Streifen.

## 6. Was mir gefallen hat

- **Neu laden macht nichts kaputt.** Im Schub, am Schirm, 600 m über dem Mond, direkt nach dem Aussetzen des Satelliten: Geld, Ort und Flug stimmten. „Wieder an Bord. Ich habe die Uhr angehalten“ ist großartig.
- **Unfug wird freundlich abgefangen.** Leerer Bautisch, leerer Name, Name mit Sonderzeichen, kaputter Spielstand („Damit kann ich leider nichts anfangen.“), Jupiterflug ohne Technik: immer eine klare Antwort.
- **Start absagen** im Countdown geht und kostet nichts, wenn man schnell genug ist.
- **Ein Absturz ist kein Weltuntergang.** Die Person überlebt, dazu gibt es den Orden „Feuerwerk“.
- **KONRAD.** Er baut, rechnet und fliegt, und seine Texte haben mich oft zum Grinsen gebracht.
- **Mondlandung auf dem Handy** mit Flagge und seltenem Stein, das war der schönste Moment.
- „Neues Spiel“ warnt vor dem Überschreiben, die Sandbox lässt den normalen Stand in Ruhe.

## 7. Noten

| Bereich | Note | Begründung |
| --- | --- | --- |
| Verständlichkeit | 4 | Der Einstieg ist sehr klar, aber die schwarzen Luftbalken und „Aufschlag in 0 s“ führen in die Irre. |
| Bedienung | 3 | Vieles geht flott von der Hand, aber Doppelklicks lösen Ungewolltes aus und P lässt mich abstürzen. |
| Spielspaß | 4 | Schon nach Minuten im All, und Scheitern macht auch Spaß. |
| Aussehen | 4 | Stimmig und hübsch, nur die übereinanderliegenden Meldungen stören. |
| Lust weiterzuspielen | 4 | Ich will zum Mars, auch wenn mich bisher weder Zeit noch Kosten unter Druck setzen. |
