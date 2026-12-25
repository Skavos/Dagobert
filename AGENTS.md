# AGENTS.md – Dagobert

Persönliche Geld-App (Android-PWA, GitHub Pages) für **einen** Nutzer. Oberfläche deutsch, Code und Kommentare englisch.

## Leitidee
**Reibung vor dem Kaufen, keine beim Eintragen.** Bewusst werden durch Warten, Selbst-Eintippen und Zurückblicken. Dagobert stupst nur leicht an und überfordert nie. Es ist kein Haushaltsbuch wie Ivy Wallet und soll auch keins werden. Studien: `docs/PSYCHOLOGIE.md`.

## Zusammenarbeit (in allen Apps gleich)
- **Vor jeder Änderung: lohnt sie sich?** Gilt auch, wenn der Nutzer sie selbst vorschlägt, und für eigene Vorschläge. „Never change a running system“: Was läuft, bleibt, wenn der Nutzen nicht klar größer ist.
  1. **Zweck:** Hilft sie dem, wofür die App da ist, oder schadet sie ihm?
  2. **Risiko:** Was könnte dabei kaputtgehen (Daten, Bedienung, Offline, Updates)?
  3. **Aufwand:** Lohnt sie sich, obwohl die App dadurch komplexer wird? Geht es einfacher oder ganz ohne?

  Spricht etwas dagegen: erst kurz und ehrlich sagen und eine Empfehlung geben, dann den Nutzer entscheiden lassen. Spricht nichts dagegen: einfach machen, ohne Rückfrage.
- **Eigenes Urteil:** Nicht sofort zustimmen. Bei einem Einwand neu prüfen und begründen, auch wenn das Ergebnis „bleibt so“ heißt. „Entscheide du“ heißt: entscheiden und kurz begründen.
- **Fertig ist eine App**, wenn man sie gern öffnet, alles gleich findet, ihr vertraut und nicht mehr über sie nachdenkt. Das dann auch sagen und nicht von selbst den nächsten Umbau vorschlagen.
- **Belege vor Gefühl:** Studien und Messungen entscheiden, mit Quelle und ehrlicher Grenze. Vorher in `docs/ENTSCHEIDUNGEN.md` nachsehen: Verworfenes nicht wieder vorschlagen.
- **Nichts ungefragt entfernen:** Funktionen und gewohnte Abläufe erst nach Rückfrage streichen. Geht es um Logik oder Bedienung, bleibt das Aussehen.
- **Verlass geht vor:** Daten gehen nie verloren, alte Sicherungen bleiben lesbar, alles läuft offline. Speicherformate nur erweitern.
- **Firefox für Android:** Dort laufen die Apps, als Symbol auf dem Startbildschirm. Nichts darf nur in Chrome gehen. Wurde nur mit Chromium geprüft, das dazusagen.
- **Diktierte Nachrichten:** Namen und Fachwörter kommen oft falsch an. Sinngemäß verstehen, die Deutung kurz nennen, nur bei echter Unklarheit fragen.
- **Antworten an den Nutzer:** deutsch, kurz, einfache Wörter. Immer sagen, was geprüft ist und was nicht (das echte Handy meist nicht).
- **Sichtbare Änderungen** erst als Bild zeigen (hell, dunkel, kleines Handy), wenn sie mehr als eine Kleinigkeit sind. Geht es um Geschmack oder Logik: ein paar Entwürfe mit Empfehlung und wenige Fragen zum Antippen.
- **Git:** Oft arbeiten mehrere Chats gleichzeitig. Vor dem Anfangen und vor jedem Push `git fetch` und `origin/main` zusammenführen, nie überschreiben, nie force-push. Ein Push auf `main` geht sofort aufs Handy: nur, wenn der Nutzer es in diesem Chat erlaubt hat. Danach den Lauf in GitHub Actions abwarten und Bescheid sagen, wenn es online ist. Commits deutsch: was sich ändert und warum.
- **Öffentliches Repo:** nie echte Daten, Namen, Adressen (auch nicht von Nextcloud oder Worker), Schlüssel oder Persönliches aus Chats in Code, Tests, Bildern oder Doku.
- **Doku mitziehen:** Ändert sich eine Regel, hier den alten Satz ersetzen, keinen zweiten anhängen. Gründe und Verworfenes gehören nach `docs/ENTSCHEIDUNGEN.md`. Diese Datei bleibt unter 200 Zeilen.

## Aussehen und Texte (in allen Apps gleich)
- **Kein KI-Look, der wichtigste Wunsch:** keine Floskeln, keine Erklärtexte zur Oberfläche, keine Verläufe, Schatten, Pillen, Kästen um alles oder farbigen Balken links, keine Allerweltsschrift, kein Creme mit Terrakotta, kein Lila. Das Aussehen kommt aus der Sache der App: eigen, aber schlicht und ruhig.
- **Gleiches gleich, Verschiedenes verschieden**, im Aussehen und in den Wörtern. Jede Funktion hat genau einen Platz und einen Namen.
- **SEEV** (Salience, Effort, Expectancy, Value): Häufiges und Wichtiges auffällig und nah am Daumen, Seltenes weiter weg oder zugeklappt, alles dort, wo man es erwartet. **CRAP** (Contrast, Repetition, Alignment, Proximity) für die Anordnung.
- **Nicht überladen:** eine gefüllte Hauptaktion je Seite, höchstens ein Hinweis, nichts zweimal sagen, kein Scrollen wegen ein paar Punkten. Aber nie etwas verstecken, das der Nutzer geplant oder eingetragen hat.
- **Nichts ändert sich still:** Ein Knopf tut nur, was darauf steht. Ändert sich noch etwas mit, steht es am Knopf oder in der Rückmeldung. „Rückgängig“ statt Rückfrage. Nichts taucht plötzlich auf oder verschwindet, ohne dass man sieht, warum.
- **Keine Verwaltung:** Die App schlägt vor, der Nutzer wählt. Wenige Begriffe, keine Frage, die die App selbst beantworten kann, kein Druck durch etwas, das gerade nicht geht.
- **Belohnen statt bestrafen:** keine Tages-Serien, keine Münzen, kein Schuldgefühl, nie Rot für Versäumtes. Nichts beschönigen und nichts behaupten, was nicht stimmt.
- **Texte:** kurz, alltägliches Deutsch, keine halben Übersetzungen, kein Zuspruch. Wörter statt Zeichen: keine „→“, „…“, „·“, „✓“ und keine Gedankenstriche in der Oberfläche.

## Dagobert: Verbote (Konflikt melden, nicht still umsetzen)
1. Kein Bank-Import und keine Vorschläge oder Wiederholen-Knöpfe für **Ausgaben**. Ausnahmen: einmaliger Umzug aus Ivy Wallet, regelmäßige Fixkosten.
2. Während der Woche nie „noch X € übrig“ und nie „du könntest dir mehr leisten“ (`yardstick`). Das Wochenbudget steht in Worten und als Wellenband. Einen Rest nennt erst der Wochenrückblick.
3. Keine Hürden, Rückfragen oder Bewertungen beim Eintragen einer Ausgabe.
4. Keine Schuldtexte, kein Rot für Ausgaben, keine Serien, Punkte, Abzeichen oder Konfetti.
5. Höchstens **ein** Hinweis gleichzeitig auf dem Start (Reihenfolge in `Home.tsx`, `Prompt`). Jeder außer „Willst du es noch?“ lässt sich wegklicken.
6. Keine fremden Server, kein Tracking. Die CSP in `vite.config.ts` nicht lockern. Einzige Ausnahme, vom Nutzer gewünscht: die Sicherung in die eigene Nextcloud. Sie sendet nicht Dagobert, sondern Klarheits eingebettete Seite (`src/ui/cloudSync.ts`), nur in eine Richtung.
7. Keine echten Finanzdaten, Bank- oder Arbeitgebernamen in Repo, Tests, Bildern oder Commit-Texten, auch nicht auf Arbeitszweigen. Beispiele frei erfinden.

## Dagobert: was der Nutzer will
- **Übersicht:** Eine Seite beantwortet eine Frage. Mehrere Fragen bekommen einen Umschalter (Rückblick: Monat, Wochen, Gelohnt?). Der Start passt mit Hinweis auf einen Bildschirm (412 × 892). Seltenes liegt zugeklappt (`More`). Listenzeilen nennen nur, was nicht selbstverständlich ist.
- **Konten nach Zweck:** Alltag, Gespart, Aktien (`purposeOf`). Die große Zahl ist nur der Alltag. Liegt auf einem Konto beides, sagt „Davon gespart“, wie viel. Nie „frei“ oder „verfügbar“, das lädt zum Ausgeben ein.
- **Aktien:** Geld hinein ist eine Umbuchung, keine Ausgabe. Kursänderungen sind weder Einnahme noch Ausgabe und stehen nur beim Konto: keine Prozente, keine Erinnerung, kein Kursabruf.
- **Nichts ändert sich still:** Eine Umbuchung auf ein teils gespartes Konto „zählt als gespart“ (`toSaved`), Löschen oder Ändern nimmt genau das zurück. Geld aus dem Wochenrückblick gehört zur geprüften Woche (`forWeek`), nicht zu der, in der getippt wurde.
- **Zurücklegen** nur nach Verzicht oder Wochenrest anbieten, nie beim Kaufen.
- **Nah dran:** Einstellungen dort anbieten, wo sie nützen (Stundenlohn beim Wunsch). Erklärtexte nur, solange etwas leer ist.
- **Platz nach SEEV:** Häufiges und Wichtiges oben und auffällig, Seltenes unten oder zugeklappt.

## Gestaltung „Geldschein“
Der Nutzer mag dieses Aussehen sehr, also nicht umbauen.
- **Eine Tinte, vier Scheine:** Gelb = Woche und Ausgabe, Rosa = Wünsche, Grün = Rückblick und Einnahme, Blau = Konten und Sparen (`data-tone`). Pro Seite ein Schein oben mit einer großen Zahl, darunter nur Linien und Text.
- **Kontrast:** Abril Fatface nur für große Geldbeträge und den App-Namen, sonst Familjen Grotesk. Volle Tinte (dunkel: Gelb) = Hauptaktion, Gewähltes hat die Farbe des Scheins, gleichwertige Alternativen sind umrandet, Auswege sind Text.
- **Wiederholung:** Wellenband = Anteil (Budget, Ziel). Rosette = Wunsch, zeichnet sich beim Warten fertig, Muster aus der ID (`guilloche.ts`). Ornament ohne Aussage nur als Rand des Scheins. Ein Symbol hat eine Bedeutung.
- **Bewegung:** Was etwas tut, gibt unter dem Finger nach wie ein Stempel (`press.ts`). Das Wellenband druckt vom alten zum neuen Stand weiter, nur wenn sich etwas geändert hat (`Band`). Kein Ton.
- **Ausrichtung:** eine linke Kante, Beträge an einer rechten Kante. Listenzeilen überall gleich: Symbol, Name, Betrag in einer Größe. **Nähe:** 40 px zwischen Abschnitten, wenige px innerhalb.
- Keine Karten mit Schatten, keine Pillen, keine Verläufe. Ecken höchstens 3 px.
- Text ≥ 7:1, Umrisse ≥ 3:1 (Test). Tippziele ≥ 44 px. Bedienbar bei 360 × 640 und 200 % Schrift.

## Wörter
- Sicherung, Wunsch, Wochenbudget, Nicht eingetragen, Zurücklegen, Nicht gekauft. Nicht mehr: Backup, Rahmen, gelassen, abgleichen, erfasst, Depot, Wertänderung.
- Neues heißt „Neuer Wunsch“, „Neues Konto“. Ändern heißt „… bearbeiten“. Auswege heißen „Abbrechen“ oder „Überspringen“. Meldungen „… gelöscht“, „Gespeichert“. Felder „Name“, „Betrag“, „Konto“. (Das Zeichen „…“ steht hier nur als Platzhalter.)
- Summen aus Buchungen immer mit Cent (`euro`), nur Schätzungen, Ziele und Jahreskosten rund (`euroRound`).

## Technik
- Vite, React, TypeScript strict, Tailwind 4, Dexie, Zod, Lucide, vite-plugin-pwa, Vitest. Neue Abhängigkeiten nur mit Grund.
- `src/core` reine Logik ohne React (Tests Pflicht), `src/db` Dexie, `src/ui` Oberfläche.
- Beträge immer als ganze Cent, Tage als lokale `YYYY-MM-DD`-Strings.
- **`DB_NAME` und Format der Sicherung nie ändern**, Klarheit liest sie (`src/utils/apps.js` dort). Schema nur über eine neue `version()`, nie destruktiv. Neue Felder sind freiwillig, alte Sicherungen bleiben lesbar.
- Geld zurück = Einnahme auf einer Ausgaben-Kategorie, senkt diese Kategorie.
- Alle Apps unter `skavos.github.io` teilen sich Speicher und Cache: nur Eigenes anfassen. Das Repo heißt mit großem D, die Adresse auch.

## Prüfen
- Vor jedem Commit: `npm test`, `npm run build`, Verbote geprüft.
- Änderungen an Summen, Wochen oder Gespartem brauchen einen Test mit Gegenrechnung (es gibt einen Jahrestest auf den Cent).

## Wo steht was
- `README.md`: was die App kann, Befehle
- `docs/PSYCHOLOGIE.md`: Studien mit Belastbarkeit, eigene Annahmen
- `docs/ENTSCHEIDUNGEN.md`: Entscheidungen, Verworfenes, frühere Fehler. **Vor einer Änderung den Abschnitt zum Bereich lesen.**
- `docs/UX-PRUEFUNG.md`: was geprüft ist, was nur der Nutzer testen kann
