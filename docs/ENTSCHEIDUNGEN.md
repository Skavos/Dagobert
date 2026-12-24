# Entscheidungen

Was entschieden wurde und warum, damit es nicht noch einmal ausprobiert wird. Regeln stehen in [AGENTS.md](../AGENTS.md), Studien in [PSYCHOLOGIE.md](PSYCHOLOGIE.md). „Nutzer“ heißt: ausdrücklich so gewünscht.

## Was gilt

| Entscheidung | Grund |
| :--- | :--- |
| Selbst eintippen, kein Bankabruf | Er nähme genau den Moment weg, um den es geht (siehe unten). |
| Wunsch wartet mindestens einen Tag | Zehn Minuten halfen im Labor nicht, etwa ein Tag schon. Längere Zeiten bei höheren Preisen sind eine eigene Annahme. |
| Wochenbudget nur in Worten und als Band | Das genaue Restbudget zu sehen kann Ausgaben erhöhen. |
| Woche statt Monat | Kurz genug, um gegenzusteuern, montags ein Neuanfang. |
| Start auf einem Bildschirm, Rückblick mit Umschalter | Nutzer: war zu unübersichtlich. Alle Funktionen blieben, sie wurden nur anders verteilt. |
| Alltag, Gespart, Aktien getrennt, die große Zahl ist nur der Alltag | Nutzer: Gespartes liegt oft auf demselben Konto wie das Alltagsgeld. Eine Gesamtsumme lädt zum Ausgeben ein. |
| „Davon gespart“ als ein Feld am Konto | Ein Feld trennt beides, ohne dass man Konten nachbauen muss, die es bei der Bank nicht gibt. |
| Kauf von Aktien ist eine Umbuchung | So machen es auch YNAB, Monarch und Finanzfluss. Als Ausgabe würde er die Woche verfälschen. |
| Kurswert freiwillig, „Alle paar Monate reicht“ | Wer Kurse seltener sah, entschied besser. Buchgewinne erhöhen Ausgaben. |
| Anstupsen nur leicht | Nutzer: klar, nicht überfordernd. In der Simulation 20 Hinweise an 54 Tagen, nie zwei zugleich. |
| Anteil am Sparziel erst ab 10 % | „1 % vom Ziel“ ließ einen Kauf klein wirken. |
| Kleine Beträge werden gebündelt gefragt („3-mal Kaffee, zusammen 11,70 €“) | Gerade sie werden oft bereut, wurden aber nie hinterfragt. |
| Aussehen „Geldschein“ | Nutzer mag es sehr. Macht Zahlungen vielleicht spürbarer, das ist aber nicht getestet. |
| Sicherung in die eigene Nextcloud über Klarheit, nur in eine Richtung | Nutzer: nichts von Hand sichern müssen, und nie ein alter Stand über einem neuen. |

## Kein Bankabruf

1. Er nimmt genau den Moment weg, um den es geht: das eigene Eintippen.
2. Für Privatpersonen gibt es keine einfache Schnittstelle. Der Weg führt über lizenzierte Dienste; ein Browser ohne Server könnte die Zugangsschlüssel nicht sicher aufbewahren.
3. Was vergessen wurde, fängt der Blick auf den Kontostand auf: eine Zahl, eine Buchung „Nicht eingetragen“.

## Verworfen, nicht wieder vorschlagen

| Vorschlag | Warum nicht |
| :--- | :--- |
| Automatischer Bankabruf mit Wisch-Bestätigung | siehe oben; ein direkter Vergleich mit Eintippen fehlt auch dort |
| „Safe-to-Spend“-Zahl, auch als Spanne | Eine Spanne schwächt den Effekt laut Studie ab, Worte vermeiden ihn ganz. Umstellbar, falls die Worte im Alltag zu ungenau sind |
| Notfall-Reserve im Budget | half in mehreren Studien, eine [Nachprüfung](https://studenttheses.uu.nl/handle/20.500.12932/44466) beim Essen fand nichts; ein weiterer Topf macht die App voller. Stattdessen abgestufte Worte nach dem Überschreiten |
| Gesperrte Sparziele, 48-Stunden-Sperren | Die App hat keinen Zugriff aufs Konto, eine Sperre wäre nur Schein |
| Nachfrage bei Geldeingängen („House-Money“) | im Alltag [schwächer als im Labor](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12272607/); der Dauerauftrag am Gehaltstag deckt das Wichtigste ab |
| Push-Nachrichten | ohne Server nicht zuverlässig, und Hinweise nutzen sich ab |
| Fragebogen „Geldtyp“ zum Start | ein Nutzer, das Ziel ist bekannt |
| „Verfügbar“ oder „frei“ als große Zahl | lädt zum Ausgeben ein |
| Kursabruf, Rendite in Prozent, Erinnerung an den Kurs | häufiges Hinsehen verleitet zu schlechteren Entscheidungen |
| Aufrunden beim Kaufen | kann Ausgaben erhöhen, Sparen wirkt dann als Freibrief |
| APK statt PWA | Die App würde leer starten, Updates und die Nextcloud-Sicherung gingen nicht mehr von selbst. |

## Fehler, die nicht wiederkommen dürfen

- **Woche und Rest:** Was montags für die letzte Woche zurückgelegt oder nachgetragen wurde, fehlte auch der neuen. Der Wochenrest zählt nur nach geprüftem Kontostand. Die Woche gilt am Sonntagabend als vorbei.
- **Erstattungen:** „Noch nichts ausgegeben“ stand da, wenn eine Erstattung die Ausgaben ausglich.
- **Gespartes:** Umbuchen auf ein teils gespartes Konto zählte nur auf einem von zwei Wegen, und Löschen nahm es nicht zurück.
- **Kurs:** Ein Kursrückgang stand auf dem Start wie eine Ausgabe.
- **Regelmäßiges:** Nach dem Bearbeiten fragte die App erneut, ob es noch gebraucht wird. Pausieren gab keine Rückmeldung.
- **Wunsch:** „Länger warten“ überschrieb den Tag, an dem er eingetragen wurde.
- **Hinweise:** ließen sich nicht wegklicken, kamen jede Woche gleich oder führten nur auf eine Seite, statt zu tun, was darauf steht.
- **Verstecktes:** Ausgeblendete Konten und Kategorien waren nicht mehr zu finden.
- **Ivy-Import:** Die Datei ist UTF-16. Geplante Zahlungen werden zu regelmäßigen Buchungen. Aktienkäufe, Korrekturen am Kontostand und Verliehenes zählen nicht zur Woche.
- **Deutung:** „Dein Einkommen reicht für 270 €“ las sich wie eine Erlaubnis. Es steht nur da, wenn man darüber liegt.
