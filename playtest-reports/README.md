# Playtest-Berichte

Hier landen die Berichte der Blindtester aus `.claude/agents/`: `<persona>-<datum>.md`, dazu `summary.md` mit der Triage der letzten Runde. Unter `protokolle/` steht je Sitzung jede Eingabe, damit sich ein Fund nachspielen lässt.

Eine neue Runde: Server mit `node tests/server.mjs 8080` starten, die drei Agenten `playtester-neuling`, `playtester-stratege` und `playtester-grenzgaenger` gleichzeitig beauftragen, jeweils nur mit dem Pfad `docs/playtest-briefing.md`, danach `playtest-reviewer`. Behoben wird erst nach Freigabe.

Die Bilder in `grenzgaenger-bilder/` gehören zum Bericht des Grenzgängers vom 31.12.2026. Von ihm und vom Strategen gibt es aus dieser Runde nur das Protokoll des letzten Durchgangs, das Werkzeug überschrieb damals frühere.

Runde 2 vom selben Tag trägt den Zusatz `-runde2`. Rollen und Briefing waren unverändert, nur die Seeds neu (111, 222, 333 statt 101, 202, 303). Gespielt wurde der Stand `82b726b`. Die Auswertung der ersten Runde heißt jetzt `summary-runde1.md`. Unter `runde2-bilder/` liegen die Bilder, die die Auswertung nennt; die übrigen Bildnummern in den drei Berichten verweisen auf Dateien, die nicht aufbewahrt wurden.
