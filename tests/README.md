# Tests

| Befehl | Was läuft | Dauer hier |
|---|---|---|
| `npm test` | alles | rund 8 Minuten |
| `npm run test:logik` | Rechenkern und Spielregeln unter Node, ohne Browser | wenige Sekunden |
| `npm run test:browser` | Spiel im Chromium: Kernpfade, Zufallsspiel, Spielstände, WebGL-Verlust, Lecks, Anordnung, Vergleichsbilder | der Rest |
| `npm run bilder` | nimmt die Vergleichsbilder neu auf | rund 1 Minute |
| `npm run bildrate -- 30` | misst Bilder je Sekunde, 30 Sekunden je Ansicht | rund 4 Minuten |

Einmalig vorher: `npm install` und `npx playwright install chromium`.

## Umgebung der Vergleichsbilder

`tests/__screenshots__`, aufgenommen mit Playwright 1.63.0 und dem dazugehörigen Chromium (headless shell) unter Linux x64, 1280 × 720 Punkte, Pixelverhältnis 1, Zeitzone Europe/Berlin. WebGL zeichnet immer SwiftShader, also der Prozessor, damit die Bilder nicht von der Grafikkarte abhängen. Erlaubt sind 2 % abweichende Bildpunkte bei einer Schwelle von 0,1. Unter macOS und Windows glättet das System Schrift anders, dort können Bilder scheitern, ohne dass etwas kaputt ist.

Weicht ein Bild ab: zuerst `test-results/…-diff.png` ansehen. Erst wenn die Änderung gewollt ist, `npm run bilder` aufrufen und die neuen Bilder mit einchecken.

## Prüfstand

`js/debug.js` wird nur auf `localhost`, `127.0.0.1` und `[::1]` geladen, und nur mit `?seed=` oder `?debug` in der Adresse. Auf der veröffentlichten Seite gibt es ihn nicht.

- `?seed=12345`: Zufall des Spiels läuft ab dieser Saat, jeder Durchgang ist gleich.
- `?takt=hand`: Die Zeit steht, bis `__game.stepFrames(n)` sie bewegt. So laufen die Tests, unabhängig von der Geschwindigkeit des Rechners.
- `window.__game`: `state` (schreibgeschützt), `teleport(x, y, { koerper, vx, vy })`, `setTime(t)`, `giveMoney(n)`, `setAutopilot(an | aus | Ziel)`, `toggleMode()`, `dumpState()`, `stepFrames(n)`.

Zufall, Uhr und Bildtakt des Spiels kommen aus `js/core/takt.js`. Wer dort vorbei `Math.random()` oder `Date.now()` in Spielregeln benutzt, macht die Tests unzuverlässig.

## Zufallsspiel

`fuzz.spec.js` klickt, tippt und zieht wahllos: im neuen Spiel, in der Sandbox und in einer laufenden Agentur. Jede Meldung in der Konsole, jede Zahl, die keine ist, und jedes stehende Bild ist ein Fehler. Andere Saaten und mehr Züge:

```bash
SAATEN=41,42,43 ZUEGE=600 npm run test:browser -- fuzz
```

Funde stehen mit Hergang, Ursache und Test in [BUGS.md](../BUGS.md).
