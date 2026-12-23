# CLAUDE.md – Dagobert

Persönliche Geld-App (Android-PWA, GitHub Pages) für **einen** Nutzer. UI deutsch, Code und Kommentare englisch, Commits deutsch.

## Leitidee
**Reibung vor dem Kaufen, keine beim Eintragen.** Bewusst werden durch Warten, Selbst-Eintippen und Zurückblicken. Begründungen und Quellen: `docs/PSYCHOLOGIE.md`.

## Vor jeder Änderung: lohnt sie sich?
Gilt für jede Änderung an der App, auch wenn der Nutzer sie selbst vorschlägt, und für eigene Vorschläge. „Never change a running system“: Was läuft, bleibt, wenn der Nutzen nicht klar größer ist. Vor dem Bauen prüfen:
1. **Zweck:** Hilft sie dem, wofür die App da ist, oder schadet sie ihm?
2. **Risiko:** Was könnte dabei kaputtgehen (Daten, Bedienung, Offline, Updates)?
3. **Aufwand:** Lohnt sie sich, obwohl die App dadurch komplexer wird? Geht es einfacher oder ganz ohne?

Spricht etwas dagegen: erst kurz und ehrlich sagen und eine Empfehlung geben, dann den Nutzer entscheiden lassen. Spricht nichts dagegen: einfach machen, ohne Rückfrage.

## Verbote (Konflikt melden, nicht still umsetzen)
1. Kein Bank-Import und keine Vorschläge oder Wiederholen-Knöpfe für **Ausgaben**. Ausnahmen: einmaliger Umzug aus Ivy Wallet, regelmäßige Fixkosten.
2. Während der Woche nie „noch X € übrig“ und nie „du könntest dir mehr leisten“ (`yardstick`). Das Wochenbudget steht in Worten und als Wellenband. Einen Rest nennt erst der Wochenrückblick.
3. Keine Hürden, Rückfragen oder Bewertungen beim Eintragen einer Ausgabe.
4. Keine Schuldtexte, kein Rot für Ausgaben, keine Streaks, Punkte, Badges oder Konfetti.
5. Höchstens **ein** Hinweis gleichzeitig auf dem Start (Reihenfolge in `Home.tsx`, `Prompt`). Jeder außer „Willst du es noch?“ lässt sich wegklicken.
6. Keine fremden Server, kein Tracking. Die CSP in `vite.config.ts` nicht lockern. Einzige Ausnahme, vom Nutzer gewünscht: die Sicherung in die eigene Nextcloud. Sie sendet nicht Dagobert, sondern Klarheits eingebettete Seite (`cloudSync.ts`), nur in eine Richtung.
7. Keine echten Finanzdaten, Bank- oder Arbeitgebernamen in Repo, Tests oder Screenshots.

## UX-Regeln
- Eine gefüllte Hauptaktion pro Seite; gleichwertige Alternativen umrandet; Auswege als Text.
- **Übersicht:** Eine Seite beantwortet eine Frage; mehrere Fragen bekommen einen Umschalter (Rückblick: Monat, Wochen, Gelohnt?). Der Start passt mit Hinweis auf einen Bildschirm (412 × 892). Jede Funktion hat genau einen Platz; Seltenes liegt zugeklappt (`More`). Listenzeilen nennen nur, was nicht selbstverständlich ist.
- Löschen ohne Rückfrage, aber mit „Rückgängig“.
- Text ≥ 7:1, Umrisse ≥ 3:1 (Test). Tippziele ≥ 44 px. Muss bei 360 × 640 und 200 % Schrift bedienbar bleiben.
- Erklärtexte nur, solange etwas leer ist. Einstellungen dort anbieten, wo sie nützen (z. B. Stundenlohn beim Wunsch).
- Beträge: Summen aus Buchungen immer mit Cent (`euro`), nur Schätzungen, Ziele und Jahreskosten rund (`euroRound`).
- **Texte:** so kurz wie möglich, alltägliche Wörter, kein Zuspruch und keine Sprüche. Keine Zeichen wie „→“, „…“, „·“ oder Gedankenstriche, Anführungszeichen nur wenn nötig. Nichts zweimal auf einer Seite sagen. Gleiches heißt überall gleich: Neues „Neuer Wunsch“, „Neues Konto“; Ändern „… bearbeiten“; Auswege „Abbrechen“ oder „Überspringen“; Meldungen „… gelöscht“, „Gespeichert“; Felder „Name“, „Betrag“, „Konto“.
- **Platz nach SEEV:** Häufiges und Wichtiges oben und auffällig, Seltenes unten oder zugeklappt, an der Stelle, an der man es erwartet. Listenzeilen überall gleich: Symbol, Name, Betrag in einer Größe. Ein Symbol hat eine Bedeutung.
- Wörter: Sicherung (nicht Backup), Wunsch, Wochenbudget, Nicht eingetragen, Zurücklegen, Nicht gekauft. Nicht mehr: Rahmen, gelassen, abgleichen, erfasst.
- **Konten:** Alltag, Gespart, Aktien (`purposeOf`), die große Zahl ist nur der Alltag. Nie „frei“ oder „verfügbar“, das lädt zum Ausgeben ein. Kursänderungen sind weder Einnahme noch Ausgabe und stehen nur beim Konto: keine Prozente, keine Erinnerung.
- **Nichts ändert sich still:** Ein Knopf tut nur, was darauf steht. Ändert sich noch etwas mit, steht es am Knopf, am Feld oder in der Rückmeldung (Umbuchung auf ein teils gespartes Konto: „zählt als gespart“, `toSaved`). Löschen oder Ändern nimmt genau das zurück. Geld aus dem Wochenrückblick gehört zur geprüften Woche (`forWeek`), nicht zu der, in der getippt wurde.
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
- `DB_NAME` und Backup-Format nie ändern, Klarheit liest sie (`src/utils/apps.js` dort). Schema nur über neue `version()`, nie destruktiv.
- Geld zurück = Einnahme auf einer Ausgaben-Kategorie; senkt diese Kategorie.
- Vor jedem Commit: `npm test`, `npm run build`, Verbote geprüft.
