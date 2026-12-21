# UX-Prüfung (Dezember 2026)

Geprüft in der gebauten App mit Chromium im Handyformat, mit erfundenen Daten. Das ist eine Expertenprüfung plus automatisierte Abläufe, **kein Test mit Menschen**.

## Was geprüft wurde

- **15 Aufgaben von Anfang bis Ende**, u. a. Wunsch anlegen/lassen/kaufen, Ausgabe, Erstattung, Umbuchung, Abgleich, Wochenrückblick, Fixkosten, Teilen aus einem Shop, Ivy-Import, Backup, Offline: alle bestanden.
- **Aufwand:** Eine Ausgabe über 12,50 € braucht 7 Tipps (davon 4 für den Betrag), nach Keystroke-Level-Modell geschätzt etwa 8 Sekunden.
- **Barrierefreiheit:** axe-core auf 12 Seiten ohne Befund; Kontraste per Test; 200 % Schrift; 360 × 640.
- **Tempo:** 5.000 Buchungen bei 4-fach gedrosselter CPU: Seite steht nach etwa 0,5–0,6 s (lokal gemessen).
- **Datenschutz:** keine Anfrage an fremde Server; ein Versuch wird vom Browser blockiert.

## Gefunden und behoben

| Fund | Lösung |
|---|---|
| Meldung „Eingetragen“ lag über Knöpfen und fing Tipps ab | Tipps gehen durch, nur „Rückgängig“ ist aktiv |
| Nach „3 Tage warten“ stand „noch 4 Tage“ | Rundung korrigiert, Test ergänzt |
| 200 % Schrift: Navigation überlappte, Kategorien verschwanden | Abstände fest, nur Text wächst; Beträge brechen um |
| Start zu voll (Hinweis, Knopf, Warteliste, Buchungen) | Warteliste nur noch unter „Warten“ |
| Fixkosten an drei Stellen verlinkt | nur noch unter „Konten“ |
| Stundenlohn war nur in den Einstellungen zu finden | wird beim ersten Wunsch angeboten |
| „Etwas abstellen“ war unklar | „Neuer Wunsch“ |
| Ivys Kontokorrekturen zählten als Ausgaben | werden als Abgleich erkannt |

## Was nur du testen kannst

1. **Woche 1:** Nach jedem Bezahlen sofort eintragen. Wo hakt es? Was fehlt als Kategorie?
2. **Einhändig, im Stehen, an der Kasse.** Triffst du Tasten und Kategorien?
3. **Woche 2–4:** Wie groß ist „Nicht erfasst“ beim Abgleich? Das ist das ehrlichste Maß, ob das Eintragen klappt.
4. **Nach 4 Wochen:** Wie viele Wünsche hast du gelassen? Fühlst du dich klarer oder kontrollierter? Falls Letzteres: Wochenrahmen entfernen und nur warten/zurückblicken.
