# Dagobert

Eine persönliche Geld-App fürs Handy, gebaut um eine Idee: **Reibung vor dem Kaufen, keine Reibung beim Eintragen.** Sie liegt auf
[skavos.github.io/Dagobert](https://skavos.github.io/Dagobert/).

## Was die App kann

- **Warten:** Einen Wunsch erst aufschreiben (1 Tag bis 1 Monat). Sein Linienmuster zeichnet sich fertig wie auf einem Geldschein, dann fragt die App: „Willst du es noch?“
- **Eintragen:** Betrag, Kategorie, fertig. Von Hand, ohne Bank-Anbindung.
- **Zurückblicken:** einmal pro Woche „Hat es sich gelohnt?“ und ein kurzer Blick auf den Kontostand.
- **Zurücklegen:** Was du nicht ausgibst, kannst du gleich deinem Sparziel zuordnen.
- **Konten:** Alltag, Gespart und Aktien getrennt. Die große Zahl ist nur der Alltag.

Alle Daten liegen im Browser des Geräts (IndexedDB). Es gibt keinen Server, kein Konto und kein Tracking. Die Seite darf per Content-Security-Policy nichts an fremde Server senden.

**Sicherung:** als Datei in den Einstellungen. Ist Klarheit im selben Browser mit der eigenen Nextcloud verbunden, kommt von selbst eine Sicherung dorthin. Das Senden übernimmt Klarheits eingebettete Seite `sichern.html`, nur in eine Richtung.

## Auf dem Handy

In Chrome öffnen und im Menü **Zum Startbildschirm hinzufügen** wählen. Danach:
- App-Symbol lange drücken: „Ausgabe eintragen“ oder „Neuer Wunsch“
- Im Shop auf „Teilen“ und die App auswählen: Der Artikel landet als Wunsch.

## Entwickeln

```bash
npm install
npm run dev      # Entwicklung
npm test         # Logik, Datenbank, Farbkontraste
npm run build    # Typprüfung und fertige App in dist/
```

Ein Push auf `main` veröffentlicht über GitHub Actions auf GitHub Pages. Der Pfad richtet sich nach dem Repo-Namen, der App-Name steht in `src/config.ts`.

```text
src/
├── core/   reine Logik ohne Oberfläche, mit Tests: Woche, Summen, Regelmäßiges, Import, Muster
├── db/     Dexie-Schema und alle Schreibvorgänge
└── ui/     Seiten (screens), Bausteine, Farben (tokens.css)
```

## Dokumentation

| Datei | Inhalt |
| :--- | :--- |
| [AGENTS.md](AGENTS.md) | Regeln und Wünsche, verbindlich für jede Änderung. `CLAUDE.md` bindet sie nur ein. |
| [docs/PSYCHOLOGIE.md](docs/PSYCHOLOGIE.md) | Studien und wie belastbar sie sind |
| [docs/ENTSCHEIDUNGEN.md](docs/ENTSCHEIDUNGEN.md) | was entschieden und verworfen wurde, frühere Fehler |
| [docs/UX-PRUEFUNG.md](docs/UX-PRUEFUNG.md) | was geprüft ist und was nur du testen kannst |
