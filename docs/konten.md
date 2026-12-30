# Konten einrichten

Mit einem Konto geht der Spielstand auf jedem Gerät weiter. Konten und Stände liegen in einem Firebase-Projekt von Google. Solange in `js/konto/konfig.js` nichts eingetragen ist, zeigt das Spiel keine Anmeldung an.

## Einmalig einrichten

1. [console.firebase.google.com](https://console.firebase.google.com) öffnen und ein Projekt anlegen. Google Analytics abwählen. Beim kostenlosen Tarif „Spark“ bleiben und keine Zahlungsart hinterlegen, dann können keine Kosten entstehen.
2. **Authentication** öffnen, „Jetzt starten“, Anbieter „E-Mail-Adresse/Passwort“ aktivieren. Der Link zur Anmeldung ohne Passwort bleibt aus.
3. **Firestore Database** öffnen, Datenbank erstellen, Datenbank-ID `(default)` lassen, Standort `europe-west3` (Frankfurt), „Produktionsmodus“.
4. In Firestore unter „Regeln“ alles durch den Inhalt von [`firebase/firestore.rules`](../firebase/firestore.rules) ersetzen und veröffentlichen.
5. In den Projekteinstellungen unter „Meine Apps“ eine Web-App hinzufügen, ohne Hosting. Angezeigt werden `projectId` und `apiKey`.
6. Beide Werte in `js/konto/konfig.js` bei `projekt` und `schluessel` eintragen.

Beide Werte sind öffentlich und dürfen im Quelltext stehen. Ein Dienstkonto-Schlüssel (JSON-Datei mit `private_key`) gehört dagegen niemals hierher.

## Was gespeichert wird

- **Bei Google:** Name, ein nicht umkehrbar verschlüsseltes Passwort, beide Spielstände und der Gerätetyp, etwa „iPad“. Google protokolliert außerdem Anmeldungen.
- **Auf dem Gerät:** Spielstand und ein Schlüssel für die Anmeldung. Das Passwort nie.
- Firebase verlangt eine E-Mail-Adresse. Aus dem Namen `Kim` wird darum `kim@space-tycoon.invalid`, eine Adresse, die es nicht geben kann. Ein vergessenes Passwort lässt sich deshalb nicht zurücksetzen.
- „Konto löschen“ entfernt Konto und Stände bei Google.

## Wie der Abgleich arbeitet

Für jeden der beiden Plätze, Spiel und Sandbox, merkt sich das Gerät die letzte gemeinsame Fassung.

| Seither geändert | Folge |
|---|---|
| nur hier | hochladen |
| nur im Konto | übernehmen |
| auf beiden Seiten | nachfragen |
| nur Hinweise oder Einstellungen hier | übernehmen, ohne zu fragen |

Hochgeladen wird spätestens 45 Sekunden nach dem Speichern und beim Schließen. Der Server nimmt einen Stand nur an, wenn dort noch die erwartete Fassung liegt. Ein ersetzter Stand bleibt als Sicherung auf dem Gerät und lässt sich im Kontofenster zurückholen.

## Prüfen

`npm test` prüft den Abgleich mit einem nachgebauten Dienst. Regeln und Oberfläche lassen sich gegen den Firebase-Emulator prüfen (`auth` und `firestore`).
