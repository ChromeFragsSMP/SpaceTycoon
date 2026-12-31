# Playtest neuling, 31.12.2026

## 1. Eckdaten

- **Persona:** Gelegenheitsspieler, abends eine Viertelstunde, Puzzle- und Aufbauspiele, kein Raumfahrtwissen
- **Seeds:** 111 (Hauptdurchgang), 112 (kurz, um Funde zu wiederholen)
- **Gerät:** Fenster 1280 × 720, Maus und Tastatur. Das Telefon habe ich nicht ausprobiert.
- **Gespielt:** 19,9 min mit Seed 111 und 1,2 min mit Seed 112, zusammen 21,1 min
- **Eingaben:** 403 nach Zähler des Werkzeugs. Darin stecken viele reine `texte`- und `blick`-Abfragen.
- **Fehlermeldungen des Browsers:** keine

Alle Bilder liegen unter `/tmp/playtest/neuling/`.

## 2. Erster Eindruck

Nach zwei Minuten glaubte ich: Ich leite ein kleines Raumfahrtzentrum, baue Raketen, fliege sie und bekomme dafür Geld und Forschungspunkte. Was ich tun soll, war immer klar. Der Roboter KONRAD sagt den nächsten Schritt, und der gelbe Knopf führt hin. Meine erste Rakete flog nach sechs Klicks, ohne dass ich etwas bauen musste.

## 3. Verlauf

1. „Neues Spiel“, in die Montagehalle, den fertigen „Hüpfer“ gestartet. 110 km hoch, unterwegs gemessen, am Fallschirm gelandet.
2. Ausgestiegen, einen Kronkorken und zwei Kieselsteine gesammelt, „Bergen“ gedrückt.
3. Im Labor Tankbau, Vakuumtriebwerke und Messtechnik erforscht. Vier Aufträge angenommen.
4. „Kiebitz“ gebaut. KONRAD flog in die Umlaufbahn und zurück, Landung nachts im Meer. Alle vier Aufträge waren damit erfüllt.
5. Selbst eine Rakete aus drei Teilen gebaut, ohne Fallschirm, von Hand geflogen und abgestürzt.
6. „Postbote“ mit Satellit: Ich schickte ihn aus Neugier zum Mond statt in die Erdumlaufbahn. Das zählte trotzdem für die Etappe.
7. Museum, Quartier und Kontrollzentrum angesehen, 19 Tage vorgespult, Schwerlast erforscht.
8. „Mondfalke“: Landung auf dem Mond, gemessen, Flagge gehisst, wieder gestartet. Mitten im Start die Seite neu geladen, weitergespielt, Mondumlaufbahn erreicht. Dort habe ich aufgehört.
9. Seed 112: Funde 1, 2 und 3 wiederholt.

An keiner Stelle hätte ich wirklich aufgehört.

## 4. Funde

### Fund 1: „Reserve Δv“ zeigt in der Außenansicht nie eine Zahl

- **Wo:** Flug, Anzeigenfeld unten links, sechstes Feld
- **Schritte:** Seed 111. „Hüpfer“ fliegen und bergen, danach „Kiebitz“ bauen, zur Startrampe, „Umlaufbahn, bitte“, warten bis zur Umlaufbahn. Außenansicht ansehen, dann Tabulator für das Cockpit.
- **Erwartet:** Eine Zahl. Der Hinweis beim Daraufzeigen verspricht sie: „Sprich ‚Delta v‘. Um so viel können wir mit dem Rest im Tank noch schneller oder langsamer werden. Das ist unsere Reichweite.“
- **Geschah:** Außen steht immer „–“, auch bei halb vollem Tank und laufendem Triebwerk. Das Cockpit zeigt im selben Flug „Reserve Δv 654 m/s“, und das Fenster „KONRAD, fliegen Sie …“ nennt ebenfalls 654 m/s. In der Mondumlaufbahn: außen „–“, im Cockpit 789 m/s. Mit Seed 112 beim Steigflug: außen „–“, im Cockpit rund 1.480 m/s.
- **Bild:** 136.png (Hinweis und Strich), 165.png (Cockpit), 156.png (Fenster), 360.png und 364.png (Mond), 393.png und 395.png (Seed 112)
- **Meldungen:** keine
- **Gestört:** 3. Gerade diese Zahl entscheidet, ob ich weiterfliegen kann.
- **Sicherheit:** sicher, der Strich stand in allen sechs Flügen, der Widerspruch zum Cockpit in drei davon, mit zwei Seeds. Fehler des Spiels.

### Fund 2: Bauteilkarten überlappen, Preise sind verdeckt

- **Wo:** Montagehalle, Lager links, Reiter „Tanks“ und „Antrieb“
- **Schritte:** Seed 112. „Neues Spiel“, „Verstanden“, „In die Montagehalle“, „Verstanden“, auf „Tanks“ klicken, dann auf „Antrieb“.
- **Erwartet:** Karten wie unter „Steuerung“: Bild, Name, Wert, Preis.
- **Geschah:** Die Karten sind zu niedrig. Preis und zweite Textzeile rutschen unter die nächste Karte und werden vom nächsten Bild überdeckt. Unter „Antrieb“ ist die rechte Spalte zusätzlich abgeschnitten („Booster ‚Böller“, „118 kN, Isp 172“). Den Preis vom „Föhn“ konnte ich nur raten. Der Reiter „Steuerung“ war in Ordnung, die übrigen Reiter habe ich nicht geöffnet.
- **Bild:** 210.png und 218.png (Seed 111), 373.png und 376.png (Seed 112)
- **Meldungen:** keine
- **Gestört:** 3. Es sieht kaputt aus und trifft genau die Stelle, an der ich selbst bauen will.
- **Sicherheit:** sicher, mit zwei Seeds. Fehler des Spiels.

### Fund 3: KONRAD bietet „Am Schirm landen“ an, obwohl kein Fallschirm an Bord ist

- **Wo:** Flug, Vorschläge unten rechts
- **Schritte:** Seed 112. In der Montagehalle den Papierkorb drücken. Kapsel „Spatz“, Tank M-4 und Triebwerk „Föhn“ jeweils an die empfohlene Stelle setzen, keinen Fallschirm. „Zur Startrampe“, Leertaste, 12 Sekunden warten, „Am Schirm landen“ anklicken.
- **Erwartet:** Dass der Vorschlag fehlt oder KONRAD warnt. An anderer Stelle kann er das: Beim „Postboten“ stand unter „Zurückfliegen“ „Achtung, es ist kein Fallschirm an Bord“.
- **Geschah:** Der Vorschlag steht da mit „Bremsen, Hitzeschild voran, Schirm“. Beim ersten Start erklärt KONRAD sogar, wie ich den Fallschirm scharf mache. Nach dem Klick schaltet er das Triebwerk ab und die Rakete schlägt auf. Schon auf der Rampe heißt es „Bis in den Weltraum und am Schirm zurück“.
- **Bild:** 238.png, 242.png, 246.png, 249.png (Seed 111), 393.png, 403.png (Seed 112)
- **Meldungen:** „Aufprall mit 199 m/s. Ein Fallschirm bremst zuverlässiger als der Boden.“
- **Gestört:** 3. Die Montagehalle hatte mich gewarnt, aber im Flug habe ich KONRAD vertraut.
- **Sicherheit:** sicher, zweimal gleich.

### Fund 4: Erfolgsmeldungen verdecken die Rakete im schönsten Moment

- **Wo:** Flug, Karte „Etappe geschafft“
- **Schritte:** Seed 111. Mit dem „Mondfalken“ von KONRAD auf dem Mond landen lassen. Schneller geht es mit dem „Hüpfer“: starten, bis zur Landung am Schirm warten.
- **Erwartet:** Dass ich meine gelandete Rakete sehe.
- **Geschah:** Steht oben links gerade eine Sprechblase, rutscht die Karte tiefer in die Bildmitte und liegt genau auf der Rakete. Auf dem Mond schauten nur Kapsel und Spitze heraus.
- **Bild:** 043.png (Erde), 336.png (Mond), 393.png (Steigflug, Seed 112)
- **Meldungen:** „Etappe geschafft: Ein kleiner Schritt“
- **Gestört:** 2. Sie geht von selbst weg, aber auf diesen Augenblick hatte ich fünf Minuten gewartet.
- **Sicherheit:** sicher, dreimal gesehen.

### Fund 5: Die Knöpfe für den Zeitraffer wandern

- **Wo:** Flug, Leiste oben links
- **Schritte:** Seed 111. „Hüpfer“ starten. Bei „Erde, Atmosphäre“ die Lage von „+“ merken, dann über rund 35 km steigen.
- **Erwartet:** Dass „+“ an seinem Platz bleibt.
- **Geschah:** Der Ortsname wird länger („Freier Flug über der Erde“) und schiebt „+“ um rund 50 Bildpunkte nach rechts. Wo „+“ war, steht nun „×1“. Meine zwei Klicks gingen ins Leere.
- **Bild:** 017.png und 019.png, 023.png nach den Klicks
- **Meldungen:** keine
- **Gestört:** 2
- **Sicherheit:** Das Wandern ist sicher, in mehreren Flügen gesehen. Dass ich danebenklickte, liegt auch am Werkzeug: Ich habe zweimal auf die alte Stelle gezielt, ohne neu hinzusehen.

### Fund 6: Tempo beim Aufprall passt nicht zur Anzeige

- **Wo:** Fenster nach einem Absturz
- **Schritte:** wie Fund 3
- **Erwartet:** Dieselbe Zahl im Fenster und in der Anzeige dahinter.
- **Geschah:** Seed 111: im Fenster 97 m/s, dahinter Tempo 125 m/s und „Sinkt 90 m/s“. Seed 112: im Fenster 199 m/s, dahinter 172 m/s. Umgekehrt war es bei der ersten Schirmlandung: Kurz über dem Boden 6,9 m/s, gemeldet wurde „aufgesetzt mit 1,0 m/s“.
- **Bild:** 249.png, 403.png, 041.png und 043.png
- **Meldungen:** „Aufprall mit 97 m/s.“, „Aufprall mit 199 m/s.“
- **Gestört:** 1
- **Sicherheit:** Die Abweichung ist sicher. Ob sie ein Fehler ist, ist mir unklar.

### Fund 7: „Im niedrigen Orbit“ ohne Umlaufbahn

- **Wo:** Messen im Flug
- **Schritte:** Seed 111. „Hüpfer“ senkrecht hinauf, bei rund 50 km „Messen“ drücken.
- **Erwartet:** Orbit heißt für mich Umlaufbahn. Ich flog aber nur hoch und fiel wieder herunter.
- **Geschah:** „Messung im niedrigen Orbit: +2 Forschungspunkte“. Danach verlangt die nächste Etappe „Erreichen Sie eine Umlaufbahn“, als wäre ich noch nie dort gewesen. Auch der Auftrag „Benutzen Sie das Thermometer im niedrigen Orbit um die Erde“ galt schon als erfüllt, während der Tiefpunkt noch „im Boden“ lag.
- **Bild:** 025.png, 130.png
- **Gestört:** 2, weil ich die beiden Begriffe danach nicht mehr auseinanderhalten konnte.
- **Sicherheit:** Der Ablauf ist sicher, zweimal gesehen. Ob es so gemeint ist, ist unklar.

### Fund 8: Rechte Spalte der Montagehalle ist abgeschnitten

- **Wo:** Montagehalle, Werte der Rakete
- **Schritte:** Seed 111 oder 112, Montagehalle mit dem „Hüpfer“ öffnen.
- **Erwartet:** Alles Wichtige sichtbar oder ein Zeichen, dass es weitergeht.
- **Geschah:** Die Tabelle der Stufen endet mitten in der ersten Zeile. Die Warnungen und „Probeflug rechnen“ liegen darunter. Einen Rollbalken sehe ich nicht. Ich habe das erst durch Drehen am Mausrad entdeckt.
- **Bild:** 007.png, 118.png, nach dem Rollen 120.png
- **Gestört:** 2
- **Sicherheit:** sicher.

### Fund 9: Grüne Haken bei einer Rakete, die nicht abhebt

- **Wo:** Montagehalle, „Reicht das für …“
- **Schritte:** Seed 111. Kapsel „Spatz“, Tank M-4, Triebwerk „Zephir“ (vorher Vakuumtriebwerke erforschen).
- **Erwartet:** Kein Haken bei „Weltraum“ und „Umlaufbahn“.
- **Geschah:** Beide haben grüne Haken, darunter steht „Zu schwer: Schubverhältnis 0,2, nötig ist mehr als 1.“ Die Startrampe ist zu Recht gesperrt.
- **Bild:** 223.png
- **Gestört:** 1
- **Sicherheit:** wahrscheinlich, nur einmal gesehen.

### Fund 10: Nachts sieht man am Mond und auf der Erde fast nichts

- **Wo:** Außenansicht auf der Nachtseite
- **Schritte:** Seed 111. „Postbote“ mit KONRAD zum Mond schicken.
- **Erwartet:** Bei der Ankunft den Mond zu sehen.
- **Geschah:** In 10,5 km Höhe nur schwarzer Himmel, kein Mond. Beim zweiten Mondflug war Tag, da war er da und sah toll aus. Bei der Landung im Meer war es ebenfalls Nacht, die Fallschirmleinen waren unsichtbar.
- **Bild:** 273.png, 179.png, zum Vergleich 326.png
- **Gestört:** 2
- **Sicherheit:** Das Bild ist sicher. Dass es an der Nacht liegt, vermute ich.

## 5. Wo ich festhing oder raten musste

**Wörter und Zahlen, die ich nicht verstanden habe:**
- „Δv“. Die Erklärung kommt erst, wenn man im Flug mit der Maus auf dem Feld stehen bleibt. In der Montagehalle steht „Reichweite Δv 1.838 m/s“, und eine Reichweite in Metern je Sekunde ergab für mich keinen Sinn.
- „kN“ und „Isp“ auf den Triebwerken. Welches besser ist, konnte ich daraus nicht ablesen.
- „Schubverhältnis“ und „2,6×“.
- „Scheitel“ und „Tiefpunkt: im Boden“. Den Scheitel habe ich erraten, „im Boden“ klang erst nach einem Unfall.
- Die grünen Zeichen im runden Kompass (Kreis mit Kreuz, Kreis mit Strichen).
- Die Knöpfe mit Schloss und mit Pfeil nach oben neben dem Kompass.

**Stellen, an denen ich raten musste:**
- „Beutel leeren“: Ich dachte, die Steine werden weggeworfen. Sie werden aber im Schiff verstaut.
- „Messen“ geht auch ohne Thermometer, bringt dann aber nur +1 statt +2. Erklärt wurde das nirgends, wo ich hingesehen habe.
- Der graue Knopf „Fertig“ in der Außenansicht ist im Cockpit leuchtend rot. Beide Male war nichts mehr zu tun.
- Im Cockpit steht A für den Autopiloten, sonst dreht A die Rakete.
- KONRADs erste Sprechblase in der Montagehalle erklärt die Rakete und verdeckt sie dabei zur Hälfte (006.png).
- Eine Flagge hisst man mit G. Im Bild sah ich dafür keinen Knopf, ich kannte die Taste nur aus dem Briefing. Ich habe sie allerdings gleich nach dem Aussteigen gedrückt, vielleicht wäre ein Knopf erschienen.
- „Grün reicht wohl für Hin- und Rückweg“: Beim Satelliten war der Mond grün, danach hieß es „Ein Rückflug ist für dieses Schiff nicht vorgesehen“.

**Warten:** Vom Klick auf „Losfliegen“ bis zur Mondlandung vergingen 4,7 Minuten, in denen ich nichts tun musste. Beim ersten Mal ist das schön anzusehen, beim dritten Mal würde ich etwas anderes nebenher machen.

**Spannung:** Geld war nie knapp. Ich begann mit 26 Mio. € und hatte an Tag 26 fast 80 Mio. €, trotz Absturz. Solange KONRAD fliegt, kann ich wenig falsch machen.

## 6. Was mir gefallen hat

- KONRAD und die Texte. „Ein Fallschirm bremst zuverlässiger als der Boden“ und der Kronkorken als „Zeugnis einer frühen Hochkultur, geschätzt auf letzten Samstag“ haben mich zum Lachen gebracht.
- Der Faden reißt nie ab: Etappe, Knopf, passende Rakete, nächste Etappe.
- Bauen mit „An die empfohlene Stelle“. Ich hatte in drei Schritten eine Rakete, die fliegt. Fehlt etwas, steht es rechts, teils mit einem Knopf „Anbauen“.
- Klare Absagen: „Nötig sind rund 842 m/s, in den Tanks stecken 654. Wir blieben unterwegs liegen.“
- Nach dem Neuladen mitten im Start: „Ich habe die Uhr angehalten, das Triebwerk ist aus. Höhe 158 m, wir steigen mit 73 m/s. Soll ich übernehmen?“ Besser kann man das nicht lösen.
- Der Satellit am Mond entdeckt eine „Auffälligkeit“, und später bietet KONRAD an, dort zu landen. Das macht neugierig.
- Der Start mit Rauch, das Glühen beim Wiedereintritt, die Mondlandung bei Tag und das Cockpit.

## 7. Noten

| Bereich | Note | Begründung |
| --- | --- | --- |
| Verständlichkeit | 4 | Ich wusste immer, was als Nächstes kommt, aber nicht, was Δv, Isp und die Kompasszeichen bedeuten. |
| Bedienung | 3 | Die Führung ist sehr gut, doch verdeckte Preise, wandernde Knöpfe und eine leere Reserve-Anzeige stören. |
| Spielspaß | 4 | Mond in 20 Minuten ist ein tolles Gefühl, auch wenn KONRAD das meiste erledigt. |
| Aussehen | 4 | Sehr stimmig und liebevoll, nur nachts zu dunkel und im Lager der Montagehalle sichtbar kaputt. |
| Lust weiterzuspielen | 5 | Ich will wissen, was die Auffälligkeit auf dem Mond ist. |
