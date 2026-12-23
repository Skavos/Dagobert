# Dagobert

Eine persönliche Geld-App fürs Handy (PWA), gebaut um eine Idee: **Reibung vor dem Kaufen, keine Reibung beim Eintragen.**

- **Warten:** Einen Wunsch erst aufschreiben (1 Tag bis 1 Monat). Sein Linienmuster zeichnet sich fertig wie auf einem Geldschein, dann fragt die App: „Willst du es noch?“
- **Eintragen:** Betrag, Kategorie, fertig. Von Hand, ohne Bank-Anbindung.
- **Zurückblicken:** einmal pro Woche „Hat es sich gelohnt?“ und ein kurzer Blick auf den Kontostand.
- **Zurücklegen:** Was du nicht ausgibst, kannst du gleich deinem Sparziel zuordnen.

Alle Daten liegen im Browser des Geräts (IndexedDB). Es gibt keinen Server, kein Konto und kein Tracking; die Seite darf per Content-Security-Policy nichts an fremde Server senden.

Ist Klarheit im selben Browser mit der eigenen Nextcloud verbunden, kommt von selbst eine Sicherung dorthin. Das Senden übernimmt Klarheits eingebettete Seite `sichern.html` unter derselben Adresse (`src/ui/cloudSync.ts`). Nur in eine Richtung, geladen wird nie von selbst.

Warum die App so ist: [`docs/PSYCHOLOGIE.md`](docs/PSYCHOLOGIE.md). Was geprüft wurde: [`docs/UX-PRUEFUNG.md`](docs/UX-PRUEFUNG.md). Regeln fürs Weiterbauen: [`CLAUDE.md`](CLAUDE.md).

## Entwickeln

```bash
npm install
npm run dev
npm test         # Logik, Datenbank, Farbkontraste
npm run build
```

## Veröffentlichen

Push auf `main` → GitHub Actions → GitHub Pages. Einmalig: *Settings → Pages → Source: GitHub Actions*. Der Pfad richtet sich nach dem Repo-Namen, der App-Name steht in `src/config.ts`.

## Aufs Handy

In Chrome öffnen → Menü → „Zum Startbildschirm hinzufügen“. Danach:
- App-Symbol lange drücken → „Ausgabe eintragen“ oder „Neuer Wunsch“
- Im Shop auf „Teilen“ → App auswählen: Der Artikel landet als Wunsch.
