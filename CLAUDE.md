# CLAUDE.md – Dagobert

Persönliche Geld-App (Android-PWA, GitHub Pages) für **einen** Nutzer. UI deutsch, Code und Kommentare englisch, Commits deutsch.

## Leitidee
**Reibung vor dem Kaufen, keine beim Eintragen.** Bewusst werden durch Warten, Selbst-Eintippen und Zurückblicken. Begründungen und Quellen: `docs/PSYCHOLOGIE.md`.

## Verbote (Konflikt melden, nicht still umsetzen)
1. Kein Bank-Import und keine Vorschläge oder Wiederholen-Knöpfe für **Ausgaben**. Ausnahmen: einmaliger Umzug aus Ivy Wallet, regelmäßige Fixkosten.
2. Während der Woche nie „noch X € übrig“ und nie „du könntest dir mehr leisten“ (`yardstick`). Das Wochenbudget steht in Worten und als Wellenband. Einen Rest nennt erst der Wochenrückblick.
3. Keine Hürden, Rückfragen oder Bewertungen beim Eintragen einer Ausgabe.
4. Keine Schuldtexte, kein Rot für Ausgaben, keine Streaks, Punkte, Badges oder Konfetti.
5. Höchstens **ein** Hinweis gleichzeitig auf dem Start (Reihenfolge in `Home.tsx`, `Prompt`). Jeder außer „Willst du es noch?“ lässt sich wegklicken.
6. Keine fremden Server, kein Tracking. Die CSP in `vite.config.ts` nicht lockern.
7. Keine echten Finanzdaten, Bank- oder Arbeitgebernamen in Repo, Tests oder Screenshots.

## UX-Regeln
- Eine gefüllte Hauptaktion pro Seite; gleichwertige Alternativen umrandet; Auswege als Text.
- **Übersicht:** Eine Seite beantwortet eine Frage; mehrere Fragen bekommen einen Umschalter (Rückblick: Monat, Wochen, Gelohnt?). Der Start passt mit Hinweis auf einen Bildschirm (412 × 892). Jede Funktion hat genau einen Platz; Seltenes liegt zugeklappt (`More`). Listenzeilen nennen nur, was nicht selbstverständlich ist.
- Löschen ohne Rückfrage, aber mit „Rückgängig“.
- Text ≥ 7:1, Umrisse ≥ 3:1 (Test). Tippziele ≥ 44 px. Muss bei 360 × 640 und 200 % Schrift bedienbar bleiben.
- Erklärtexte nur, solange etwas leer ist. Einstellungen dort anbieten, wo sie nützen (z. B. Stundenlohn beim Wunsch).
- Beträge: Summen aus Buchungen immer mit Cent (`euro`), nur Schätzungen, Ziele und Jahreskosten rund (`euroRound`).
- Wörter: Sicherung (nicht Backup), Wunsch, Wochenbudget, Nicht eingetragen, Zurücklegen, Nicht gekauft. Nicht mehr: Rahmen, gelassen, abgleichen, erfasst.
- Zurücklegen nur nach Verzicht oder Wochenrest anbieten, nie beim Kaufen (Aufrunden kann Ausgaben erhöhen).

## Gestaltung: „Geldschein“
- **Eine Tinte, vier Scheine:** Gelb = Woche/Ausgabe, Rosa = Wünsche, Grün = Rückblick/Einnahme, Blau = Konten/Sparen (`data-tone`). Pro Seite ein Schein oben mit einer großen Zahl, darunter nur Linien und Text.
- **Kontrast:** Abril Fatface nur für große Geldbeträge und den App-Namen, sonst Familjen Grotesk. Volle Tinte (dunkel: Gelb) = Hauptaktion; Gewähltes hat die Farbe des Scheins.
- **Wiederholung:** Wellenband = Anteil (Budget, Ziel). Rosette = Wunsch, zeichnet sich beim Warten fertig, Muster aus der ID. Ornament ohne Aussage nur als Rand des Scheins.
- **Ausrichtung:** eine linke Kante, Beträge an einer rechten Kante. Zentriert nur kurze Auswahlfelder, Tastatur und Symbole.
- **Nähe:** 40 px zwischen Abschnitten, wenige px innerhalb.
- Keine Karten mit Schatten, keine Pillen, keine Verläufe. Ecken höchstens 3 px.

## Technik
- Vite, React, TypeScript strict, Tailwind 4, Dexie, Zod, Lucide, vite-plugin-pwa, Vitest.
- `src/core` reine Logik ohne React (Tests Pflicht) · `src/db` Dexie · `src/ui` Oberfläche.
- Beträge immer als ganze Cent, Tage als lokale `YYYY-MM-DD`-Strings.
- `DB_NAME` und Backup-Format nie ändern. Schema nur über neue `version()`, nie destruktiv.
- Geld zurück = Einnahme auf einer Ausgaben-Kategorie; senkt diese Kategorie.
- Vor jedem Commit: `npm test`, `npm run build`, Verbote geprüft.
