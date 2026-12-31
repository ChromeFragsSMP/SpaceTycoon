# Summary der Runde 2026-12-31-runde2

Grundlage: `neuling-`, `stratege-` und `grenzgaenger-2026-12-31-runde2.md`, die Protokolle und Bilder dazu sowie eigene Durchgänge in der Sitzung `reviewer` (Seeds 333, 112, 222). Bildnummern stehen mit Kürzel: N = neuling, S = stratege, G = grenzgaenger, R = reviewer, jeweils unter `runde2-bilder/<name>/`.

## 1. Kurzfassung

Kein Blocker: Niemand sah einen Absturz des Programms, eine Browser-Fehlermeldung oder einen verlorenen Spielstand. Vier Funde sind Major, alle vier ließen sich nachstellen. Einer davon trifft jeden Flug und wurde von allen drei Testern gemeldet („Reserve Δv“ bleibt leer), die anderen drei kosten Proben oder ein ganzes Schiff, ohne dass das Spiel den wahren Grund nennt. Dazu kommen viele kleinere Mängel, vor allem in der Montagehalle. Alle drei Tester wollen weiterspielen (Noten 4 bis 5) und loben KONRAD und den Ton des Spiels.

| Stufe | Anzahl |
| --- | ---: |
| Blocker | 0 |
| Major | 4 |
| Minor | 11 |
| Cosmetic | 5 |
| Player friction | 12 |

## 2. Priorisierte Liste

Nachgestellt: „ja“ heißt, ich habe es selbst im Spiel gesehen. Bei „nicht versucht“ steht dabei, ob das Bild des Testers den Fund zeigt.

| Nr. | Stufe | Ansicht | Was geschieht | Schritte mit Seed | Gemeldet von | Nachgestellt | Folge für den Spieler |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P35 | Major | Flug, Außenansicht, Fenster und Telefon | „Reserve Δv“ zeigt immer „–“, auf der Rampe, im Steigflug, in der Umlaufbahn und auf dem Mond. Cockpit und Reisefenster kennen den Wert zur selben Zeit. | Seed 112: „Hüpfer“ starten, Leertaste, 12 s warten, Feld unten links ansehen, dann Tabulator | neuling, stratege, grenzgaenger | ja, mit Seed 112, 222 und 333. Bei Seed 112 außen „–“, im Cockpit wenige Sekunden später 1.505 m/s (R 065, 067) | Die Zahl, die über Weiterflug oder Heimweg entscheidet, fehlt. Ausweg nur über Cockpit oder Reisefenster. Am Telefon gibt es laut grenzgaenger kein Cockpit. |
| P36 | Major | Zu Fuß am Schiff | Liegen schon sechs Proben im Schiff, verschwindet jede weitere beim Einsteigen, ohne Meldung. „Beutel leeren“ wird dann weiter angeboten, tut aber nichts und sagt nichts. | Seed 222: mit KONRADs „Mondfahrer“ auf dem Mond landen, 6 Proben sammeln, am Schiff B, eine weitere aufheben, B (nichts geschieht), F, wieder F: Beutel leer | stratege | ja, zweimal im selben Flug. 8 Proben gesammelt, 6 kamen an (R 743–749, 809–813, 833) | Gesammelte Proben sind weg. Beim stratege blieb dadurch ein Auftrag über 27,8 Mio. € bei „4 von 5“ stehen und kostete einen weiteren Mondflug (S 423). |
| P37 | Major | Telefon, Montagehalle → Startrampe | Ein Doppeltipp auf „Zur Startrampe“ verstellt den Kurs. Im Kompass steht danach ein kleiner Pfeil nach rechts unten, das Schloss ist nicht mehr gelb. Nach dem Zünden kippt die Rakete und schlägt auf, obwohl KONRAD sagt: „Die Nase halte ich gerade.“ | Seed 333, `--handy`: neues Spiel, Montagehalle, Reiter „Daten“, Doppeltipp auf (208, 805), „Zünden“, nichts weiter tun | grenzgaenger | ja, schon mit dem unveränderten „Hüpfer“ (die zweite Kapsel ist nicht nötig): Aufprall mit 33 m/s. Gegenprobe mit einfachem Tipp: fliegt gerade (R 019, 024, 034) | Schiff verloren, Person 2 Tage außer Gefecht, 0,2 Mio. € Rettung. Die Meldung nennt den Fallschirm als Grund und führt in die Irre. |
| P38 | Major | Flug, KONRADs Vorschläge | KONRAD bietet „Am Schirm landen“ an, obwohl kein Fallschirm an Bord ist. Nach dem Klick schaltet er das Triebwerk ab, das Schiff schlägt ungebremst auf. Schon auf der Rampe verspricht er „am Schirm zurück“, im Steigflug erklärt er den Fallschirm. | Seed 112: Tisch leeren, Kapsel „Spatz“, Tank M-4, Triebwerk „Föhn“, starten, 12 s warten, „Am Schirm landen“ | neuling | ja: Aufprall mit 199 m/s (R 062, 065, 074) | Schiff verloren im Vertrauen auf den Autopiloten. Mildernd: Die Montagehalle warnt „Kein Fallschirm“, bei 1280 × 720 aber erst nach dem Rollen (siehe P55, R 056, 059). |
| P39 | Minor | Montagehalle, Lager, Fenster | Karten unter Tanks, Antrieb und Struktur sind zu niedrig: Preis und Werte rutschen auf das Bild der nächsten Karte. Unter Antrieb und Landung ist die rechte Spalte abgeschnitten. | Seed 112, 222 oder 333: neues Spiel, Montagehalle, Reiter „Tanks“, dann „Antrieb“ | neuling, stratege | ja, Tanks und Antrieb (R 043, 056) | Preise sind schwer lesbar oder werden der falschen Karte zugeordnet. |
| P40 | Minor | Flug und Montagehalle | Die Karte „Etappe geschafft“ liegt über dem, was man gerade braucht: über der gelandeten Rakete oder über dem halben Knopf „KONRAD baut“, der dann nicht reagiert. Sie erscheint auch noch, wenn man längst in einem anderen Raum ist. | Seed 111: mit „Mondfalke“ auf dem Mond landen. Seed 222: Satellit aussetzen, abschließen, sofort „Packesel“ bauen, „KONRAD baut“ | neuling, stratege | nicht versucht, Bilder zeigen es (N 336, S 530) | Klick ins Leere, der schönste Augenblick ist verdeckt. Geht von selbst weg. |
| P41 | Minor | Labor | Nach dem Erforschen steht rechts unten „In die Montagehalle“. Binnen einer Sekunde wechselt die Auswahl von selbst auf KONRADs Empfehlung, und an derselben Stelle steht „Erforschen für 12 FP“. Ein Klick kauft ohne Rückfrage. | Seed 222: „Vakuumtriebwerke“ erforschen, 1 s warten, nichts anklicken | stratege | ja, zweimal. Auslöser ist die Zeit, nicht „Verstanden“, wie der Bericht annimmt (R 475, 476, 482–487) | Ungewollt ausgegebene Forschungspunkte, anfangs knapp. Das Thema behält man. |
| P42 | Minor | Kontrollzentrum, Basen | Bedarf und Angebot sind vertauscht: „Strom 26 von 9 kW benötigt“. In der Basis steht richtig „9 kW von 26“. | Seed 222: Basis auf dem Mond mit Solarfeld, Wohnquartier, Labor und zwei Bewohnern, dann Kontrollzentrum, Basen, „Heimweh“ aufklappen | stratege | nicht versucht (langer Vorlauf), Bilder zeigen es (S 1022, 1053) | Liest sich wie schwerer Strommangel, wo reichlich Strom da ist. |
| P43 | Minor | Montagehalle, „Entwurf sichern“ | Die Eingabetaste sichert den Entwurf, das Fenster steht aber sofort wieder da. | Seed 333: Diskette, „Abc“ tippen, Eingabetaste | grenzgaenger | ja, zweimal hintereinander. Es entsteht nur ein Eintrag (R 887, 891, 896) | Man glaubt, das Sichern sei misslungen. Mit der Maus kommt man heraus. |
| P44 | Minor | Montagehalle, „Entwurf sichern“ | Escape schließt das Fenster nicht, solange das Namensfeld angewählt ist. Das ist es beim Öffnen von selbst. | Seed 333: Diskette, Escape | grenzgaenger | ja (R 883) | Mit P43 zusammen kommt man per Tastatur schwer heraus. |
| P45 | Minor | Telefon, nach der Landung | Der dritte Knopf „Aussteigen“ liegt halb außerhalb des Bildes, zu sehen ist nur ein halbes Symbol. | Seed 333, `--handy`: „Hüpfer“ fliegen und landen | grenzgaenger | nicht versucht, Bild zeigt es (G 560) | Aussteigen und Sammeln wird leicht übersehen. Antippen geht. |
| P46 | Minor | Flug, Leiste oben links | Wird der Ortsname länger, wandern die Zeitrafferknöpfe rund 50 Bildpunkte nach rechts. Wo „+“ war, steht „×1“. | Seed 111: „Hüpfer“ starten, über rund 35 km steigen | neuling | nicht gezielt versucht, Bilder zeigen es (N 017, 019) | Klicks gehen ins Leere. |
| P47 | Minor | Montagehalle, „Reicht das für …“ | Grüne Haken bei Weltraum und Umlaufbahn für eine Rakete, die zu schwer zum Abheben ist. | Seed 111: „Spatz“, Tank M-4, „Zephir“ | neuling | ja, mit Seed 222 und Triebwerk „Mistral“: Schubverhältnis 0,5, beide Haken grün (R 865) | Widerspruch auf einem Schirm. Der Start ist mit Begründung gesperrt. |
| P48 | Minor | Fenster nach Absturz, Landemeldung | Das gemeldete Tempo passt nicht zur Anzeige dahinter: 199 gegen 171 m/s, 97 gegen 125 m/s. Schirmlandungen melden „aufgesetzt mit 1,0 m/s“, kurz vorher sind es rund 7 m/s. | wie P38 | neuling | ja, beim Absturz (R 074). „1,0 m/s“ stand auch bei meiner Landung mit Seed 222 und bei G 560 | Man kann aus dem Absturz nicht lernen. Sonst folgenlos. |
| P49 | Minor | Zu Fuß | Nach dem Neuladen sitzt die Person wieder im Schiff statt dort, wo sie stand. | Seed 333: landen, F, rund 13 m nach rechts, neu laden, „Weiterspielen“ | grenzgaenger | nicht versucht, Bilder zeigen es (G 037, 042) | Weg noch einmal gehen, der Stein bleibt erhalten. Vielleicht gewollt. |
| P50 | Cosmetic | Museum, Zahlen | Das €-Zeichen sieht in der Zierschrift wie eine 0 aus: „333,4 Mio. 0“. | Seed 222: Museum, Zahlen | stratege | ja (R 842) | Betrag liest sich falsch, Leiste oben stimmt. |
| P51 | Cosmetic | Texte | „Im Amt seit 1 Tagen“. „Wir stehen gut.“ bei schwimmender Kapsel. Schwerlast wirbt mit „Der Weg zum Mond führt hier entlang“, obwohl es ohne geht. | Seed 222: Museum an Tag 1, Wasserung, Labor | stratege | „Wir stehen gut.“ im Bild (S 994). Ohne Schwerlast zum Mond: ja | Keine. |
| P52 | Cosmetic | Montagehalle, Entwürfe | Ein sehr langer Name läuft unter der Nachbarkarte durch, am Rand schaut ein „W“ heraus. | Seed 333: Entwurf `<b>WWWW…` sichern, „Entwürfe“ | grenzgaenger | nicht versucht, Bild zeigt es (G 267) | Keine. |
| P53 | Cosmetic | Labor | Die Spalte „Fernziele“ steckt halb unter dem Seitenfeld. | Seed 222: Labor | stratege | ja (R 475) | Lesbar, wirkt abgeschnitten. |
| P54 | Cosmetic | „KONRAD baut“, Flug | Zwei verschiedene Raketen heißen „Kreisläufer“. Der Knopf „Fertig“ ist außen grau, im Cockpit leuchtend rot, obwohl nichts mehr zu tun ist. | Seed 222: zwei Entwürfe für die Erdumlaufbahn. Seed 112: letzte Stufe, Tabulator | stratege, neuling | „Fertig“ ja (R 067), Name nicht versucht | Kurze Verwechslung. |
| P55 | Player friction | Montagehalle, rechte Spalte, 1280 × 720 | Die Stufentabelle endet mitten in der ersten Zeile. Warnungen und „Probeflug rechnen“ liegen darunter, nichts zeigt, dass man rollen kann. | Seed 111, 112 oder 333: Montagehalle mit „Hüpfer“ | neuling, grenzgaenger | ja, mit dem Mausrad erscheint der Rest (R 056, 059) | Spieler verpassen Warnungen, etwa die zum fehlenden Fallschirm (P38). |
| P56 | Player friction | Messen, Aufträge | „Niedriger Orbit“ gilt auch bei senkrechtem Flug, die nächste Etappe verlangt trotzdem erst „eine Umlaufbahn“. | Seed 111: „Hüpfer“, bei rund 50 km messen | neuling, grenzgaenger | nicht versucht, Bild zeigt es (N 130) | Unsicher, wann ein Auftrag erfüllt ist. |
| P57 | Player friction | Wirtschaft | Geld ist nach dem ersten Flug nie knapp: neuling an Tag 26 fast 80 Mio. €, stratege an Tag 56 296,4 Mio. €. Mondraketen für 7,7 und 8,8 Mio. € brachten rund 129 und 84 Mio. €, „Kundschaft anrufen“ kostet 0,3 Mio. €. | Seed 111 und 222, jeweils ganzer Durchgang | neuling, stratege | nicht gezielt versucht. Mein Durchgang mit Seed 222 stand an Tag 4 bei 144,4 Mio. € | Entscheidungen verlieren an Gewicht, die Spannung lässt nach. |
| P58 | Player friction | Karte, Montagehalle | KONRADs erste Hinweise verdecken, wovon sie sprechen: auf der Karte Startplatz und Schiff, in der Montagehalle die halbe Rakete. | Seed 333: im ersten Flug M | grenzgaenger, neuling | teils: auf der Startrampe am Telefon verdeckt der Hinweis die Rakete ebenso (R 019). Karte im Bild (G 319) | Man muss erst wegklicken und liest dann ohne Bild. |
| P59 | Player friction | Flug und Cockpit, Tastatur | A dreht außen die Rakete und steht im Cockpit am Knopf „Autopilot“. | Seed 111: im Flug Tabulator | neuling, grenzgaenger | Beschriftung ja (R 067), Wirkung nicht geprüft | Spieler trauen sich nicht, die Taste zu drücken. |
| P60 | Player friction | Montagehalle, Flug | Δv, Isp, kN, Schubverhältnis und die Kompasszeichen bleiben unerklärt. „Reichweite“ in m/s verwirrt, die Erklärung gibt es erst beim Daraufzeigen im Flug. | Seed 111: Montagehalle | neuling | nicht versucht | Wer selbst baut, kann Triebwerke nicht vergleichen. |
| P61 | Player friction | Reise zum Mond | Die Flugdauer steht vorher nirgends und schwankt stark: bemannt gut 1 Tag, der Frachter gut 7 Tage. | Seed 222: „Mondfahrer“ und „Mond-Frachter“ jeweils zu KONRADs Termin | stratege | teils: „Mondfahrer“ auch bei mir gut 1 Tag und ohne Angabe vorab, Frachter nicht versucht (S 603) | Nicht planbar, wann Schiff und Basis ankommen. Ursache unklar. |
| P62 | Player friction | Raumfahrtzentrum, Montagehalle | Die Etappe schlägt eine teurere Rakete vor als „KONRAD baut“: „Postbote“ 7,1 gegen 4,6 Mio. €, „Packesel“ 22,8 gegen 20,5 Mio. €. | Seed 222, Tag 4: Etappe „Das erste Piepsen“, dann „KONRAD baut“ | stratege | nicht versucht | Wer der Empfehlung folgt, zahlt ohne Hinweis mehr. |
| P63 | Player friction | Basis | Eisabbau für 30 FP erforscht, dann hieß es am Standort „Hier gibt es kein Eis“. Die Zeit hielt erst an, als die Vorräte ganz aufgebraucht waren. | Seed 222: Eisabbau erforschen, Basis auf dem Mond, vorspulen bis Tag 56 | stratege | nicht versucht, Eishinweis im Bild (S 1053) | Forschungspunkte vorerst nutzlos, Mangel kommt ohne Vorwarnung. |
| P64 | Player friction | Außenansicht | In 10,5 km Höhe über dem Mond ist nur schwarzer Himmel zu sehen, bei der Landung nachts im Meer sind die Fallschirmleinen unsichtbar. | Seed 111: „Postbote“ zum Mond | neuling | nicht versucht, Bild zeigt es (N 273). Dass es an der Nacht liegt, ist nicht belegt | Die Ankunft am Ziel verpufft. |
| P65 | Player friction | Bauen und Sichern | Am Telefon schließt sich die Karte nach jedem Teil, der nächste Tipp trifft die Rakete. Beim Sichern eines leeren Tisches geschieht wortlos nichts. | Seed 333, `--handy`: mehrere Kapseln nacheinander aufsetzen. Fenster: Papierkorb, Diskette | grenzgaenger | nicht versucht | Kurzes Stocken. |
| P66 | Player friction | Verschiedene | Unklare Beschriftungen: „Startrampe – Zum Start“ öffnet die Montagehalle. „Beutel leeren“ klingt nach Wegwerfen. Warum Messen einmal +1 und einmal +2 bringt, steht nirgends. Grün bei den Reisezielen heißt „Hin- und Rückweg“, auch bei Schiffen ohne Rückflug. | Seed 111 und 222 | neuling, stratege | nicht versucht | Raten, kleine Umwege. |

## 3. Nicht bestätigt oder aussortiert

| Meldung | Gemeldet von | Grund |
| --- | --- | --- |
| „Verstanden“ im Labor wechselt das Thema | stratege | So nicht bestätigt. Direkt nach „Verstanden“ blieb die Auswahl stehen, sie wechselte erst mit der Zeit und auch ohne jeden Klick (R 475, 476, 484, 487). Der Fund selbst bleibt als P41. |
| Doppelklick auf „Rettungsdienst rufen“ bleibt ohne Wirkung | grenzgaenger | Einmal probiert, die Erklärung ist eine Vermutung. Ein einfacher Klick öffnet die Rückfrage (G 440, 447). Nicht nachgestellt. |
| Für die Flagge gibt es keinen Knopf | neuling | Trifft nicht zu: Zu Fuß steht „Flagge hissen“ neben „Einsteigen“ (R 749). Der Tester hatte das selbst für möglich gehalten. |
| Die zwei Fehlklicks auf „+“ beim Zeitraffer | neuling | Der Tester zielte ohne neuen Blick auf die alte Stelle, das liegt am Werkzeug. Das Wandern der Knöpfe bleibt als P46. |
| Die Kapsel „Spatz“ fasst nur sechs Proben | stratege | Als Grenze plausibel und bei mir ebenso (8 gesammelt, 6 angekommen). Kein Fehler für sich, gemeldet ist in P36 nur der stumme Verlust. |
| Satellit zum Mond statt in die Erdumlaufbahn zählt für die Etappe | neuling | Kein Fehler: Die Etappe verlangt „in einer Umlaufbahn“, ohne die Erde zu nennen. |
| „Förderverein“ füllt auf 6,0 Mio. € auf, der empfohlene „Kiebitz“ kostet 6,2 Mio. € | grenzgaenger | Vom Tester absichtlich herbeigeführte Pleite, ein billigerer „Hüpfer“ (3,1 Mio. €) bleibt bezahlbar. |
| Von „Losfliegen“ bis zur Mondlandung vergehen 4,7 min ohne Zutun | neuling | Einzelner Eindruck, der Tester fand es beim ersten Mal schön. |

**Wünsche der Tester** (keine Fehler, keine Reibung): eine Warnung einige Tage, bevor die Vorräte der Basis ausgehen, ein Hinweis auf fehlendes Eis vor dem Aufstellen der Basis und eine Wirtschaft, in der Geld wieder knapp wird (alle stratege).

## 4. Was den Testern gefallen hat

- **KONRAD und der trockene Ton**, von allen dreien genannt, zum Beispiel „Ein Fallschirm bremst zuverlässiger als der Boden“ und „Aussteigen geht erst nach der Landung.“
- **Der rote Faden:** Alle drei wussten nach zwei Minuten, was zu tun ist. neuling: „Der Faden reißt nie ab.“
- **Neuladen ist sicher:** Geld, Tag, Forschungspunkte und Leute stimmten jedes Mal, auch mitten im Aufstieg. Danach bietet KONRAD an zu übernehmen (neuling, grenzgaenger).
- **Das Konto stimmt:** stratege hat 56 Tage Buch geführt und keine Abweichung gefunden.
- **„KONRAD baut“** hielt bei allen fünf geflogenen Entwürfen, was es versprach (stratege).
- **Bauen** mit „An die empfohlene Stelle“ (neuling) und mit den Plus-Punkten am Telefon (grenzgaenger).
- **Milde Misserfolge:** Trotz Warnung losfliegen ist erlaubt, Rettung ist möglich, Pleite ist kein Ende (grenzgaenger).
- **Mehrere Aufträge in einem Flug bündeln** (stratege), die „Auffälligkeit“ auf dem Mond (neuling), Mondlandung bei Tag, Gelände, Basis und Cockpit.

## 5. Noten

| Bereich | neuling | stratege | grenzgaenger |
| --- | :---: | :---: | :---: |
| Verständlichkeit | 4 | 4 | 4 |
| Bedienung | 3 | 3 | 3 |
| Spielspaß | 4 | 4 | 4 |
| Aussehen | 4 | 4 | 5 |
| Lust weiterzuspielen | 5 | 4 | 4 |

Die Bedienung ist bei allen dreien die schwächste Note. Als Grund nennen neuling und stratege die überlappenden Karten (P39), grenzgaenger den Doppeltipp zur Startrampe (P37).

## 6. Grenzen dieser Runde

- **Telefon:** nur grenzgaenger, 5,4 Minuten, nur Hochformat. P37 und P45 stützen sich auf diesen einen Durchgang, P37 zusätzlich auf meinen.
- **Nicht gespielt:** Planeten jenseits des Mondes, Orbitalstation, Rover, Gastflüge, Sandbox, eine Basis über Tag 56 hinaus, Einlesen eines gültigen Spielstands. Selbst gebaute Raketen gab es nur einfache.
- **Nicht zu beurteilen:** Klang und Flüssigkeit. Das Werkzeug liefert Standbilder, zwischen zwei Eingaben steht die Zeit. Wie lange Meldungen im Weg sind (P40) und wie leicht P37 und P41 im echten Spiel passieren, lässt sich deshalb nur schätzen.
- **Wiederholbarkeit:** Mit Seed 222 und denselben Eingaben wie stratege landete mein erster Flug im Meer statt an Land, danach liefen die Durchgänge auseinander. P36 habe ich deshalb mit gleichen Schritten, aber anderem Verlauf nachgestellt.
- **Nicht nachgestellt** sind vor allem P40, P42, P45, P46 und P49. Alle fünf sind auf Bildern der Tester zu sehen.
- **Spielzeit:** neuling 21,1 min, stratege rund 40 min und damit doppelt so lang wie beauftragt, grenzgaenger 19,7 min. Eine spätere Spielphase kennt nur stratege.

## Nachtrag: P35 bis P49 behoben

Nach Freigabe sind alle vier Major- und elf Minor-Befunde behoben und geprüft, Einzelheiten in [BUGS.md](../BUGS.md) unter B62 bis B76. Die neuen Tests (`tests/blindtest2.test.js`, `tests/browser/blindtest2.spec.js`) schlagen auf dem Stand vor der Korrektur fehl. Danach folgten nach eigener Freigabe die Schönheitsfehler P50 bis P54 (B77 bis B81, Tests in `feinschliff2`). Zuletzt folgten die Reibungspunkte P55, P56 und P58 bis P66 (B82 bis B92, Tests in `reibung2`). Geklärt ist dabei die Ursache von P61: Der Flug zum Mond dauert gut einen Tag, der Rest ist Warten auf das Startfenster.

### P57, Wirtschaft: gelöst durch drei Schwierigkeitsstufen (B93)

Entschieden wurde für die Wahl zwischen Leicht, Mittel und Schwer, Zahlen im [README](../README.md#schwierigkeit). Ob „Mittel“ und „Schwer“ sich im ganzen Durchgang richtig anfühlen, hat noch kein Tester erspielt. Die Zahlen, die zur Entscheidung führten, gelten für „Leicht“:

Beträge in Mio. €, gerechnet mit den Formeln des Spiels. Startgeld 26.

| | Einnahme | Ausgabe |
|---|---|---|
| Etappen bis zur Mondbasis | 162 | je eine Rakete aller Entwürfe bis dahin: 52 |
| Etappen bis zur Marsbasis | 492 | |
| Ein Mondflug mit Probenauftrag und Gast, im Mittel | 65 | „Mondfalke“ 12,6 |
| Satellitenauftrag Erde, im Mittel | 11 | „Postbote“ 7,1 |

Der Überschuss entsteht ab „Kurs Mond“, nicht am Anfang.
