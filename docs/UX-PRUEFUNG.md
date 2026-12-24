# UX- und Psychologie-Prüfung (Dezember 2026)

Geprüft in der gebauten App mit Chromium im Handyformat, mit erfundenen Daten. Das ist eine Expertenprüfung plus automatisierte Abläufe, **kein Test mit Menschen**.

## Was geprüft wurde

- **18 Aufgaben von Anfang bis Ende** (u. a. Wunsch, Verzicht und Zurücklegen, Ausgabe, Erstattung, Wochenrückblick, Abo, Fixkosten, Teilen, Ivy-Import, Sicherung, Offline): alle bestanden.
- **Neun Wochen Alltag simuliert** (davon neun Tage Pause): Welche Hinweise kommen wann, wie oft, mit welchen Worten? Rund 10 Tipps pro Woche für Hinweise, zusätzlich zum Eintragen.
- **Aufwand:** Eine Ausgabe über 12,50 € braucht 7 Tipps, nach Keystroke-Level-Modell etwa 8 Sekunden.
- **Barrierefreiheit:** axe-core auf 13 Seiten in Hell und Dunkel ohne Befund; Kontraste per Test; 200 % Schrift; 360 × 640.
- **Tempo:** 5.000 Buchungen bei 4-fach gedrosselter CPU: Seite steht nach etwa einer halben Sekunde (lokal gemessen).
- **Gestaltung nach CRAP** (Kontrast, Wiederholung, Ausrichtung, Nähe), siehe [AGENTS.md](../AGENTS.md).
- **Wörter:** jeder Text in der App einzeln gelesen: Ist er ohne Vorwissen klar?

## Nach späteren Änderungen

- **Version 0.3** (übersichtlicher): 13 Abläufe von Anfang bis Ende, axe-core auf 14 Seiten in Hell und Dunkel, 360 × 640 und 200 % Schrift.
- **Version 0.4 und 0.5** (Konten nach Zweck, nichts ändert sich still): neue Tests für jede Regel, dazu ein simuliertes Jahr mit zufälligen Buchungen, das auf den Cent mit einer zweiten Zählung übereinstimmt.

Was dabei gefunden und behoben wurde, steht in [ENTSCHEIDUNGEN.md](ENTSCHEIDUNGEN.md).

## Bringt die App etwas?

Das kann keine Prüfung vorab beweisen. Die App misst es deshalb selbst: Im Rückblick unter „Wochen“ steht nach acht vollen Wochen (mit Ivy-Daten nach vier), was eine Woche am Anfang und zuletzt gekostet hat. Das ist ein Vorher-Nachher-Vergleich, kein Beweis: Auch Jahreszeit oder Zufall spielen mit.

## Was nur du testen kannst

1. **Woche 1:** Nach jedem Bezahlen sofort eintragen. Wo hakt es? Was fehlt als Kategorie?
2. **Einhändig, im Stehen, an der Kasse.** Triffst du Tasten und Kategorien?
3. **Woche 2 bis 4:** Wie groß ist „Nicht eingetragen“? Das ist das ehrlichste Maß, ob das Eintragen klappt.
4. **Reichen dir die Worte zum Budget**, oder rechnest du im Kopf nach?
5. **Nach 8 Wochen:** Fühlst du dich klarer oder kontrollierter? Falls Letzteres: Budget entfernen und nur warten und zurückblicken.
