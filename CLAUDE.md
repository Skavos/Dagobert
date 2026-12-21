# CLAUDE.md – Dagobert

Persönliche Geld-App (Android-PWA, GitHub Pages) für **einen** Nutzer. UI deutsch, Code und Kommentare englisch, Commits deutsch.

## Leitidee
**Reibung vor dem Kaufen, keine beim Eintragen.** Bewusst werden durch Warten, Selbst-Eintippen und Zurückblicken. Begründungen und Quellen: `docs/PSYCHOLOGIE.md`.

## Verbote (Konflikt melden, nicht still umsetzen)
1. Kein Bank-Import und keine Vorschläge oder Wiederholen-Knöpfe für Beträge. Ausnahmen: einmaliger Umzug aus Ivy Wallet, regelmäßige Fixkosten.
2. Nie „noch X € übrig“ zeigen. Der Wochenrahmen wird in Worten und als Balken gezeigt.
3. Keine Hürden, Rückfragen oder Bewertungen beim Eintragen einer Ausgabe.
4. Keine Schuldtexte, kein Rot für Ausgaben, keine Streaks, Punkte, Badges oder Konfetti.
5. Höchstens **ein** Hinweis gleichzeitig auf dem Start (Reihenfolge in `Home.tsx`, `Prompt`).
6. Keine fremden Server, kein Tracking. Die CSP in `vite.config.ts` nicht lockern.
7. Keine echten Finanzdaten, Bank- oder Arbeitgebernamen in Repo, Tests oder Screenshots.

## UX-Regeln
- Eine gefüllte Hauptaktion pro Seite; gleichwertige Alternativen umrandet; Auswege als Text.
- Löschen ohne Rückfrage, aber mit „Rückgängig“.
- Text ≥ 7:1 (Akzent/Kupfer ≥ 5,5:1), Umrisse ≥ 3:1 (Test). Tippziele ≥ 44 px. Muss bei 360 × 640 und 200 % Schrift bedienbar bleiben.
- Erklärtexte nur, solange etwas leer ist. Einstellungen dort anbieten, wo sie nützen (z. B. Stundenlohn beim Wunsch).
- Kupfer = wartet, Patina = Aktion/reif. Die Münze ist der einzige Schmuck.

## Technik
- Vite, React, TypeScript strict, Tailwind 4, Dexie, Zod, Lucide, vite-plugin-pwa, Vitest.
- `src/core` reine Logik ohne React (Tests Pflicht) · `src/db` Dexie · `src/ui` Oberfläche.
- Beträge immer als ganze Cent, Tage als lokale `YYYY-MM-DD`-Strings.
- `DB_NAME` und Backup-Format nie ändern. Schema nur über neue `version()`, nie destruktiv.
- Geld zurück = Einnahme auf einer Ausgaben-Kategorie; senkt diese Kategorie.
- Vor jedem Commit: `npm test`, `npm run build`, Verbote geprüft.
