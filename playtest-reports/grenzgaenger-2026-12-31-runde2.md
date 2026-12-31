# Playtest „Space Tycoon“: Grenzgänger, 31.12.2026

## 1. Eckdaten

- **Persona:** der Freund, dem jedes Spiel abstürzt
- **Seed:** 333, zwei Durchgänge: Fenster 1280 × 720 und danach Telefon 390 × 844 (`--handy`), jeweils mit neuem Spiel
- **Gespielt:** 14,3 min im Fenster, 5,4 min auf dem Telefon, zusammen 19,7 min (Telefon: gut ein Viertel)
- **Eingaben:** 614 nach Zählung des Werkzeugs. Darin stecken viele reine Abfragen (`texte`, `blick`).
- **Browser-Fehlermeldungen:** keine gesehen. Kein Absturz des Spiels.
- Bilder liegen unter `/tmp/playtest/grenzgaenger/`. Ton und Flüssigkeit konnte ich nicht beurteilen.

## 2. Erster Eindruck

Nach zwei Minuten glaube ich: Ich leite eine kleine Raumfahrtagentur, baue Raketen aus Teilen und arbeite mich an Etappen entlang (1 km hoch, Weltraum, Umlaufbahn, Satellit). Für Etappen und Aufträge gibt es Geld und Forschungspunkte (FP), damit kaufe ich bessere Teile. Der Bordrechner KONRAD sagt, was als Nächstes dran ist, und fliegt auf Wunsch selbst. Es war sofort klar, was ich tun soll.

## 3. Verlauf

**Fenster, Seed 333**

1. „Hüpfer“ gestartet, 110 km hoch, gemessen, mit KONRAD am Schirm gelandet. Ausgestiegen, Kieselstein aufgehoben, zweimal zu Fuß neu geladen, geborgen. Während der Abrechnung Escape, F und M gedrückt und neu geladen.
2. Im Labor „Tankbau“ (mit Doppelklick) und „Vakuumtriebwerke“ erforscht. Unfug in „Stand einlesen“ geschrieben. „Neu beginnen“ angeklickt und abgebrochen.
3. Vier Aufträge angenommen, einen fünften versucht. Leute eingestellt, bis 13 da waren und nur noch 3,0 Mio. € übrig.
4. Montagehalle: Tisch geleert, leeren Entwurf gesichert, Name gelöscht, Unfugname vergeben, Start abgesagt.
5. Zweiter Flug: bei 5,4 km neu geladen, bei vollem Schub Schirm, Beine und Aussteigen gedrückt. Im Meer gelandet, drei Aufträge erfüllt.
6. Vorgespult bis Tag 29. „Kiebitz“ gestartet, alle Stufen zu früh abgeworfen, ohne Schirm aufgeschlagen (82 m/s).
7. Zweiter „Kiebitz“ mit KONRAD in die Umlaufbahn (Etappe geschafft), neu geladen, Schiff allein gelassen, bis Tag 45 vorgespult, wieder übernommen. Trotz Warnung mit zu wenig Treibstoff zum Mond, gestrandet, Rettungsdienst gerufen.

**Telefon, Seed 333**

8. „Hüpfer“ mit zweiter Kapsel gebaut. Zweimal direkt nach dem Start abgestürzt (Fund 1), beim dritten Mal 53,7 km hoch und heil zurück. Mitten im Flug aus der Karte heraus neu geladen.
9. „Kiebitz“ mit KONRAD gestartet, mitten im Aufstieg neu geladen, Programm wieder aufgenommen, Umlaufbahn erreicht.

## 4. Funde

### Fund 1: Doppeltipp auf „Zur Startrampe“ verstellt am Telefon den Kurs, die Rakete fliegt in den Boden

- **Wo:** Telefon, Montagehalle, Reiter „Daten“, dann Startrampe
- **Schritte (Seed 333, `--handy`):** Neues Spiel → „In die Montagehalle“ → Hinweis schließen → Reiter „Daten“ → zweimal schnell auf „Zur Startrampe“ tippen (208, 805) → „Zünden“ → nichts weiter tun. Ich hatte vorher eine zweite Kapsel „Spatz“ aufgesetzt.
- **Erwartet:** Der zweite Tipp verpufft. KONRAD sagt auf der Rampe: „Die Nase halte ich gerade.“
- **Geschah:** Der zweite Tipp landet offenbar schon auf dem Kompass der Startrampe, der an derselben Stelle liegt. Dort steht danach ein kleiner weißer Pfeil nach rechts unten, und das Schloss für „Halten“ ist nicht mehr gelb umrandet. Nach dem Zünden kippt die Rakete sofort zur Seite und schlägt auf. Schiff verloren, Person zwei Tage außer Gefecht.
- **Meldung:** „‚Hüpfer‘ ist verloren. Aufprall mit 26 m/s. Ein Fallschirm bremst zuverlässiger als der Boden.“
- **Bilder:** 518 (Rampe nach Doppeltipp, Pfeil im Kompass), 521 (Rakete kippt), 501 (Absturz). Gegenprobe: 531 und 534.
- **Gestört:** 4. Man verliert Schiff und Geld und erfährt nicht, warum. Der Hinweis auf den Fallschirm führt in die falsche Richtung.
- **Sicher:** ja. Zweimal mit Doppeltipp abgestürzt, einmal mit einfachem Tipp bei gleicher Rakete gerade geflogen. Beim „Kiebitz“ stand der Pfeil nach dem Doppeltipp ebenfalls da (Bild 598). Dort habe ich KONRAD fliegen lassen, das ging gut. Dass der zweite Tipp den Kompass trifft, schließe ich aus Lage und Pfeil. Im Fenster trat es nicht auf, dort liegt der Knopf woanders.

### Fund 2: „Reserve Δv“ zeigt im Flug immer nur einen Strich

- **Wo:** Flug, Außenansicht, Feld unten; Fenster und Telefon
- **Schritte (Seed 333, Fenster):** „Kiebitz“ mit KONRAD in die Umlaufbahn → Feld „Reserve Δv“ ansehen → mit Tabulator ins Cockpit wechseln
- **Erwartet:** Außen steht derselbe Wert wie im Cockpit.
- **Geschah:** Außen steht „–“, im Cockpit gleichzeitig „Reserve Δv 654 m/s“ bei 45 % Treibstoff. Auch das Fenster „Weiterreisen“ nennt 654 m/s. In allen Flügen, die ich gesehen habe, stand außen nie eine Zahl.
- **Bilder:** 395 und 399 (außen), 405 (Cockpit), 430 (Reiseziele), 614 (Telefon)
- **Gestört:** 3. Genau diese Zahl braucht man für die Entscheidung, ob man weiterfliegen kann. Am Telefon gibt es kein Cockpit, dort sieht man sie im Flugfeld gar nicht.
- **Sicher:** ja

### Fund 3: Eingabetaste beim Sichern eines Entwurfs öffnet das Fenster sofort wieder

- **Wo:** Montagehalle, Diskettenknopf „Entwurf sichern“
- **Schritte (Seed 333, Fenster):** Montagehalle → Diskette anklicken → „Abc“ tippen → Eingabetaste
- **Erwartet:** Entwurf gesichert, Fenster zu
- **Geschah:** Die Meldung „‚Abc‘ steht im Regal.“ erscheint, und das Fenster „Entwurf sichern“ steht wieder da. Noch einmal Eingabetaste: dasselbe. Mit der Maus auf „Ins Regal“ schließt es normal.
- **Bilder:** 246, 260
- **Gestört:** 3
- **Sicher:** ja, dreimal gesehen

### Fund 4: Escape schließt „Entwurf sichern“ nicht, solange das Namensfeld angewählt ist

- **Wo:** dasselbe Fenster. Das Namensfeld ist beim Öffnen von selbst angewählt.
- **Schritte (Seed 333, Fenster):** Diskette anklicken → Escape
- **Erwartet:** Fenster zu, wie bei den Einstellungen und den Nachrichten
- **Geschah:** Nichts. Erst nach Tabulator schloss Escape das Fenster. Zusammen mit Fund 3 kommt man mit der Tastatur schwer heraus.
- **Bilder:** 260, 273
- **Gestört:** 2
- **Sicher:** ja, zweimal gesehen; der Weg über Tabulator einmal

### Fund 5: Leeren Entwurf sichern bleibt ohne Antwort

- **Wo:** Montagehalle
- **Schritte (Seed 333, Fenster):** Papierkorb (Tisch leeren) → Diskette anklicken
- **Erwartet:** Ein Hinweis wie beim Startknopf („Der Tisch ist leer. Eine Kapsel wäre ein Anfang.“) oder ein grauer Knopf
- **Geschah:** Der Knopf sieht benutzbar aus, es passiert aber nichts.
- **Bilder:** 207, 215
- **Gestört:** 1
- **Sicher:** ja, zweimal

### Fund 6: Langer Entwurfsname läuft aus seiner Karte

- **Wo:** Montagehalle, „Entwürfe“, Bereich „Eigene“
- **Schritte (Seed 333, Fenster):** Entwurf mit dem Namen `<b>WWWW…` sichern (das Spiel schneidet ihn beim Sichern schon ab) → „Entwürfe“ öffnen
- **Erwartet:** Der Name wird gekürzt oder umbrochen.
- **Geschah:** Der Name läuft unter der Nachbarkarte durch, am rechten Rand schaut ein „W“ hervor. Die Sonderzeichen selbst richteten nichts an.
- **Bild:** 267
- **Gestört:** 1
- **Sicher:** wahrscheinlich, einmal gesehen

### Fund 7: Stufentabelle in der Montagehalle ist abgeschnitten

- **Wo:** Montagehalle, rechte Spalte, 1280 × 720
- **Schritte (Seed 333, Fenster):** Montagehalle öffnen, „Hüpfer“ oder „Kiebitz“
- **Erwartet:** Schub und Brenndauer je Stufe sind lesbar.
- **Geschah:** Unter der Kopfzeile „Stufe, Δv, Schub, Brennt“ ist nur die obere Hälfte der ersten Zeile zu sehen, darüber liegt der Block „Besatzung“. Dass man dort rollen könnte, ist nicht zu erkennen, ausprobiert habe ich es nicht. Am Telefon ist die Tabelle vollständig.
- **Bilder:** 009, 342; Telefon 491
- **Gestört:** 2
- **Sicher:** ja

### Fund 8: „Aussteigen“ liegt am Telefon halb außerhalb des Bildes

- **Wo:** Telefon, nach der Landung
- **Schritte (Seed 333, `--handy`):** landen → Knopfreihe über den Anzeigen ansehen
- **Erwartet:** Alle drei Knöpfe sind lesbar.
- **Geschah:** „Bergen“ und „Messen“ passen, vom dritten sieht man nur ein halbes Symbol ohne Text. Antippen geht.
- **Bild:** 560
- **Gestört:** 2
- **Sicher:** gesehen bei einer Landung, also wahrscheinlich

### Fund 9: Beim ersten Öffnen der Karte verdeckt der Hinweis das eigene Schiff

- **Wo:** Karte im Flug, Fenster und Telefon
- **Schritte (Seed 333):** erster Flug mit Karte → M oder Kartenknopf
- **Erwartet:** Der Hinweis lässt das Schiff frei, von dem er spricht.
- **Geschah:** Im Fenster verdeckt er „Startplatz“ und den Anfang von „Aufschlag in 28 s“, am Telefon die obere Hälfte der Erde samt Schiff. Nach „Verstanden“ ist alles frei.
- **Bilder:** 319, 544
- **Gestört:** 1
- **Sicher:** ja

### Fund 10: Neuladen beim Spaziergang setzt die Person zurück ins Schiff

- **Wo:** zu Fuß auf der Erde
- **Schritte (Seed 333, Fenster):** landen → F → rund 13 m nach rechts gehen → neu laden → „Weiterspielen“
- **Erwartet:** Die Person steht noch dort.
- **Geschah:** Sie sitzt wieder im Schiff. Der gesammelte Stein war nicht verloren, er tauchte bei der Abrechnung auf.
- **Bilder:** 037 vorher, 042 nachher; Stein in 048 und 059
- **Gestört:** 1. Vielleicht ist das so gewollt. Auf einem fernen Himmelskörper wäre es ein Gratis-Heimweg, das habe ich nicht geprüft.
- **Sicher:** ja, zweimal

### Was ich zu zerbrechen versuchte und was hielt

- **Neuladen:** Geld, Tag, FP und Leute stimmten jedes Mal, auch während der Abrechnung, beim Aufstieg, in der Umlaufbahn und mitten in KONRADs Programm. Im Flug fragt „Wieder an Bord“, ob KONRAD übernehmen soll.
- **Doppelklicks:** „Erforschen“, „Annehmen“ und „Einstellen“ zählten nur einmal. Schnelles Mehrfachdrücken der Leertaste warf nicht alle Stufen auf einmal ab.
- **Abbrechen:** „Start absagen“ gab das Geld vollständig zurück.
- **Pleite:** Bei 3,0 Mio. € füllte der „Förderverein“ das Konto auf 6 Mio. € auf. Der gerade empfohlene „Kiebitz“ kostet allerdings 6,2 Mio. €.
- **Unfug:** Leere und falsche Spielstände wurden mit „Damit kann ich leider nichts anfangen. Der Text ist unvollständig.“ abgelehnt. Leerer Tisch und Kapsel ohne Triebwerk ließen sich nicht starten, jeweils mit Begründung.

## 5. Wo ich festhing oder raten musste

- Der erste Absturz am Telefon war mir zunächst ein Rätsel, denn ich hatte nach dem Zünden nichts gedrückt. Den Pfeil im Kompass habe ich erst beim Vergleich der Bilder bemerkt.
- Am Telefon wollte ich mehrere Kapseln nacheinander über „An die empfohlene Stelle“ setzen. Nach jedem Teil verschwindet die Karte, und mein nächster Tipp traf das Triebwerk der Rakete und wählte es aus.
- Ein Doppelklick auf „Rettungsdienst rufen“ hatte keine sichtbare Wirkung (Bild 440), ein einfacher Klick öffnete die Rückfrage (Bild 447). Ich vermute, dass der zweite Klick die Rückfrage gleich wieder schließt. Einmal probiert.
- „Niedriger Orbit“ heißt der Ort beim Messen auch dann, wenn man nur senkrecht hoch und wieder herunter fliegt. Ich war unsicher, ob ich den Auftrag „Thermometer im niedrigen Orbit“ so erfüllen darf. Ich durfte.
- A dreht außen die Rakete, im Cockpit steht A am Knopf „Autopilot“. Gedrückt habe ich es dort nicht.

## 6. Was mir gefallen hat

- KONRADs trockener Ton, zum Beispiel: „Aussteigen geht erst nach der Landung.“
- „Trotzdem versuchen“: Das Spiel warnt vor dem Mondflug mit zu wenig Treibstoff, lässt mich aber machen. Danach bietet es die Rettung an.
- Misserfolge sind mild. Niemand stirbt, und Pleite ist kein Ende.
- Für die Wasserlandung bekam ich den Orden „Knapp daneben“.
- Das Bauen am Telefon mit den Plus-Punkten klappte auf Anhieb.

## 7. Noten

| Bereich | Note | Begründung |
| --- | --- | --- |
| Verständlichkeit | 4 | Das nächste Ziel ist immer klar, aber die Reserve fehlt, und der Absturz aus Fund 1 bleibt unerklärt. |
| Bedienung | 3 | Meist griffig und gegen Doppelklicks geschützt, doch der Doppeltipp zur Rampe kostet ein Schiff, und das Sichern-Fenster hakt mit der Tastatur. |
| Spielspaß | 4 | Schon der zweite und dritte Flug brachten Neues, und Unsinn wird mit Witz beantwortet. |
| Aussehen | 5 | Stimmige Bilder vom Titel bis zum Cockpit, auch am Telefon sauber angeordnet. |
| Lust weiterzuspielen | 4 | Ich will zum Mond, diesmal mit genug Treibstoff. |
