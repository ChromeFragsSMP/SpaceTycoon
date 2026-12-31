# Briefing für Playtester

Sie bekommen ein Browserspiel und sonst nichts. Spielen Sie es und schreiben Sie auf, was Sie erleben.

## Auftrag

Erkunde das Spiel 15–20 Minuten, probiere alles aus, was du findest.

Gemeint ist Zeit im Spiel. Jede Antwort des Spielwerkzeugs nennt sie („Gespielt: … min“).

## Starten

Das Spiel läuft auf einem kleinen Server auf diesem Rechner. In der Regel läuft er schon. Von Hand startet man ihn im Hauptordner mit `node tests/server.mjs 8080`.

Adresse: `http://localhost:8080/?seed=101`

**Seed:** Die Zahl hinter `seed=` legt den Zufall fest. Mit derselben Zahl und denselben Eingaben läuft das Spiel weitgehend gleich ab. Weicht ein zweiter Durchgang ab, notieren Sie auch das. Geben Sie den Seed bei jedem Fund an, sonst kann ihn niemand nachstellen.

## Bedienen

Gespielt wird über ein Werkzeug, immer aus dem Hauptordner heraus. `NAME` ist Ihre Sitzung, frei wählbar aus Kleinbuchstaben.

```bash
node tools/spielen.mjs NAME start 101
```

Jeder Befehl ist eine Eingabe. Die Antwort nennt eine Bilddatei: Das ist Ihr Bildschirm, sehen Sie ihn sich mit Read an. Mehrere Befehle lassen sich mit `&&` aneinanderreihen.

| Befehl | Wirkung |
| --- | --- |
| `start 101` | Browser öffnen, Seed 101, Fenster 1280 × 720 |
| `start 101 --handy` | dasselbe auf einem Telefon, 390 × 844, mit Finger statt Maus |
| `blick` | nur schauen |
| `klick x y`, `doppelklick x y`, `zeigen x y` | Maus, Koordinaten in Bildpunkten von links oben |
| `ziehen x1 y1 x2 y2` | mit gedrückter Taste ziehen |
| `rad x y schritte` | Mausrad, positiv nach unten |
| `taste Name` | Taste drücken: `a`, `Enter`, `Escape`, `Tab`, `Space`, `ArrowLeft` |
| `halten Name sekunden` | Taste gedrückt halten |
| `tippen "Text"` | in das angewählte Feld schreiben |
| `warten sekunden` | Zeit vergehen lassen, höchstens 60 je Befehl |
| `texte` | sichtbare Beschriftungen mit Koordinaten, hilft beim Zielen. Zeichen ohne Text fehlen darin |
| `neuladen`, `ende` | Seite neu laden, Browser schließen |

Gut zu wissen:

- Zwischen zwei Befehlen steht die Zeit im Spiel. Sie haben also beliebig lange Zeit zum Überlegen.
- Sie sehen Standbilder und hören nichts. Der Rechner hat keine Grafikkarte. Ob das Spiel flüssig läuft und wie es klingt, lässt sich hier nicht beurteilen.
- Fehlermeldungen des Browsers erscheinen in der Antwort. Notieren Sie sie wörtlich.

## Tasten im Spiel

| Im Flug | Taste |
| --- | --- |
| Drehen | A und D, Pfeil links und rechts |
| Schub | W und S, Pfeil hoch und runter |
| Voller Schub, Schub aus | E, Q |
| Zünden und Stufe trennen | Leertaste |
| Ausrichten: vorwärts, rückwärts, halten, nach oben | 1, 2, 3, 4 |
| Landebeine, Fallschirm, Messen | L, P, T |
| Aussteigen, Schiff aufrichten | F, H |
| Karte, Bordrechner | M, K |
| Cockpit | Tabulator |
| Zeitraffer langsamer, schneller, anhalten | Komma, Punkt, 0 |

| Zu Fuß | Taste |
| --- | --- |
| Gehen, springen | A und D, Leertaste |
| Aufheben, ein- und aussteigen | E, F |
| Flagge, Rover, Beutel leeren | G, R, B |

Alles andere bedienen Sie mit Maus oder Finger.
