# UX- und Psychologie-Prüfung (Dezember 2026, Version 0.2)

Geprüft in der gebauten App mit Chromium im Handyformat, mit erfundenen Daten. Das ist eine Expertenprüfung plus automatisierte Abläufe, **kein Test mit Menschen**.

## Was geprüft wurde

- **18 Aufgaben von Anfang bis Ende** (u. a. Wunsch, Verzicht und Zurücklegen, Ausgabe, Erstattung, Wochenrückblick, Abo, Fixkosten, Teilen, Ivy-Import, Backup, Offline): alle bestanden.
- **Neun Wochen Alltag simuliert** (davon neun Tage Pause): Welche Hinweise kommen wann, wie oft, mit welchen Worten? Rund 10 Tipps pro Woche für Hinweise, zusätzlich zum Eintragen.
- **Aufwand:** Eine Ausgabe über 12,50 € braucht 7 Tipps, nach Keystroke-Level-Modell etwa 8 Sekunden.
- **Barrierefreiheit:** axe-core auf 13 Seiten in Hell und Dunkel ohne Befund; Kontraste per Test; 200 % Schrift; 360 × 640.
- **Tempo:** 5.000 Buchungen bei 4-fach gedrosselter CPU: Seite steht nach etwa 0,4–0,5 s (lokal gemessen).
- **Gestaltung nach CRAP** (Kontrast, Wiederholung, Ausrichtung, Nähe), siehe `CLAUDE.md`.
- **Wörter:** jeder Text in der App einzeln gelesen: Ist er ohne Vorwissen klar?

## In dieser Runde gefunden und behoben

| Fund | Lösung |
|---|---|
| „1 % von Japan“ ließ einen Kauf klein wirken | Anteil am Ziel erst ab 5 %, sonst Anteil am Wochenbudget |
| „Dein Einkommen reicht für 270 €“ bei üblichen 170 € las sich wie eine Erlaubnis | nur sichtbar, wenn man darüber liegt |
| Beträge unter 10 € wurden nie hinterfragt, gerade sie werden oft bereut | „3-mal Kaffee, zusammen 11,70 €“ als eine Frage |
| Sicherungs-Hinweis ließ sich nicht wegklicken und stand wochenlang da | wegklickbar, kommt nach 14 Tagen wieder |
| Sonntagabend wurde „Zurücklegen“ nie angeboten | Woche gilt am Sonntagabend als vorbei |
| Wochenrest konnte durch vergessene Einträge zu hoch sein | nur nach geprüftem Kontostand |
| Wer „Weiß ich noch nicht“ wählte, wurde nie wieder nach einem Budget gefragt | einmaliger Hinweis, sobald eine typische Woche bekannt ist |
| Gleiche Vorsatz-Frage jede Woche | nur, solange es dazu keinen Vorsatz gibt |
| Viele Kaffees überdeckten ein gutes Essen („4 von 31“) | Gelohnt wird in Euro gezählt |
| 60 % hießen „drei Viertel“ | feinere Stufen |
| „Gelassen“, „Wochenrahmen“, „Nicht erfasst“, „≈“ unklar | „Nicht gekauft“, „Wochenbudget“, „Nicht eingetragen“, „Etwa“ |
| Reiter „Warten“ passte nicht zum Inhalt | „Wünsche“ |
| Gewählte Felder sahen aus wie die Hauptaktion | Farbe des Scheins statt Tinte |

### Nachtrag 0.2.1: erster Import mit einer echten Ivy-Datei

| Fund | Lösung |
|---|---|
| Ivy schreibt UTF-16; je nach Browser kam „kein Ivy-Wallet-Export“ | Die App erkennt die Kodierung selbst |
| Geplante Zahlungen wurden verworfen | werden zu regelmäßigen Buchungen, frühere gleiche Zahlungen zählen als Fixkosten |
| Kontostand-Korrekturen mit Kategorie und Aktienkäufe zählten als Ausgaben | zählen nicht mehr zur Woche |
| Verliehenes Geld galt als „Extra“ | zählt nicht zum Wochenbudget |

### Version 0.3: „zu unübersichtlich“

Ausgangspunkt war eine Rückmeldung aus dem Alltag. Alle Funktionen sind geblieben, sie sind nur anders verteilt. Geprüft mit 13 Abläufen von Anfang bis Ende, axe-core auf 14 Seiten in Hell und Dunkel, 360 × 640 und 200 % Schrift.

| Fund | Lösung |
|---|---|
| Der Start war fast zwei Bildschirme lang und wiederholte „Alle Buchungen“ | die letzten fünf Buchungen, der Tag steht in der Zeile; passt auf einen Bildschirm |
| Hinweis und Wunsch-Knopf standen als zwei große Knöpfe übereinander | der Hinweis ist eine antippbare Zeile |
| Derselbe Weg hieß „Ich überlege, etwas zu kaufen“ und „Neuer Wunsch“ | überall „Neuer Wunsch“ |
| Der Rückblick mischte drei Fragen; die Monatspfeile galten nur für die obere Hälfte | Umschalter Monat, Wochen, Gelohnt? |
| Der gewählte Monat ging beim Öffnen einer Kategorie verloren | Monat und Ansicht stehen in der Adresse |
| Bewerten ging nur über den Hinweis von Sonntagabend bis Mittwoch | jederzeit unter Rückblick, Gelohnt? |
| „Noch nichts ausgegeben“ trotz Ausgaben, wenn eine Erstattung sie ausglich | „Erstattungen gleichen deine Ausgaben aus.“ |
| „Noch nichts eingetragen“ nach einer Woche ohne Buchung | die letzten Buchungen, egal wie alt |
| „Girokonto“ stand in fast jeder Zeile | nur noch, wenn es ein anderes Konto ist |
| Gehalt und Sparen standen zwischen den Fixkosten | Ausgaben, Sparen, Einnahmen getrennt |
| Sparziel in Einstellungen und Konten, unter Konten aber nicht änderbar | ein Platz: Konten, dort antippbar |
| Import, Export und Löschen so auffällig wie das Wochenbudget | zugeklappt |
| Ein Pfeil an fast jeder Kategorie | erst nach „Sortieren“ |

### Version 0.4: Aktien und Gespartes

| Fund | Lösung |
|---|---|
| Ein Kursrückgang stand auf dem Start wie eine Ausgabe | Kursänderungen stehen nur noch beim Konto und unter „Alle Buchungen“ |
| Geld, das in Aktien ging, kam im Rückblick nicht vor | Zeile „In Aktien“ |
| Die große Zahl unter Konten mischte Alltag, Gespartes und Aktien | nur noch Alltag; darunter Alltag, Gespart, Aktien |
| Gespartes und Alltagsgeld auf demselben Konto ließen sich nicht trennen | ein Feld am Konto: „Davon gespart“ |
| „Depot“, „Wertänderung“ | „Aktien“, „durch den Kurs“ |
| Lange oder aufmunternde Sätze, doppelte Angaben, Sonderzeichen | gekürzt oder gestrichen |
| Gleiches hieß verschieden (Hinzufügen und Neu, Ändern und Bearbeiten, Entfernen und Löschen) | je ein Wort |
| Beträge und Namen in Listen waren verschieden groß | überall gleich |
| Ein Symbol stand für Abo, Umbuchung und automatische Buchung | Umbuchung hat ein eigenes, „automatisch“ steht als Wort da |
| Darstellung stand vor der Sicherung, „Konto hinzufügen“ mitten in der Seite | Seltenes nach unten |
| Wochenbudget, Stundenlohn und Sparziel ließen sich ohne „Rückgängig“ löschen | mit „Rückgängig“ |

### Version 0.5: nichts ändert sich still

Geprüft mit neuen Tests für jede Regel, Abläufen im Browser, 360 × 640, 200 % Schrift und Dunkel.

| Fund | Lösung |
|---|---|
| Was man montags für die letzte Woche zurücklegte oder nachtrug, fehlte auch der neuen Woche; der Wochenrest war dann zu klein oder verschwand | gehört nur zur geprüften Woche |
| Zurückgelegtes kam im Rückblick nicht vor, obwohl es darum geht | Zeile „Zurückgelegt“, Entnahmen abgezogen |
| Auf ein teils gespartes Konto umbuchen zählte nur über „Zurücklegen“ als gespart, Löschen nahm es nicht zurück | zählt immer, die App sagt es, Löschen und Ändern nehmen es zurück |
| „Länger warten“ überschrieb den Tag, an dem der Wunsch eingetragen wurde, ohne „Rückgängig“ | Tag bleibt, mit „Rückgängig“ |
| „Pausieren“ und „Fortsetzen“ ohne jede Rückmeldung | sagen, was jetzt gilt, mit „Rückgängig“ |
| Nach dem Bearbeiten einer regelmäßigen Buchung fragte die App erneut, ob sie noch gebraucht wird | die Antwort bleibt |
| Ausgeblendete Konten und Kategorien waren nicht mehr zu finden | zugeklappt am Ende der Liste, „Einblenden“ |
| „Sicherung speichern“ auf dem Start führte nur zu den Einstellungen, „Prüfen“ nur zur Kontenliste | tun, was darauf steht |
| Kontozeilen sahen nicht antippbar aus, Fixkosten im Monat ließen sich nicht öffnen | Pfeil; Fixkosten öffnen ihre Buchungen |
| „Macht mir Freude“ und „Einfach Lust drauf“ meinten fast dasselbe | „Ganz spontan“ |
| „6 % vom Sparziel“ ließ einen Kauf klein wirken | erst ab 10 % |

## Bringt die App etwas?

Das kann keine Prüfung vorab beweisen. Die App misst es deshalb selbst: Unter *Rückblick → Wochen* steht nach acht vollen Wochen (mit Ivy-Daten nach vier), was eine Woche am Anfang und zuletzt gekostet hat. Das ist ein Vorher-Nachher-Vergleich, kein Beweis: Auch Jahreszeit oder Zufall spielen mit.

## Was nur du testen kannst

1. **Woche 1:** Nach jedem Bezahlen sofort eintragen. Wo hakt es? Was fehlt als Kategorie?
2. **Einhändig, im Stehen, an der Kasse.** Triffst du Tasten und Kategorien?
3. **Woche 2–4:** Wie groß ist „Nicht eingetragen“? Das ist das ehrlichste Maß, ob das Eintragen klappt.
4. **Reichen dir die Worte zum Budget**, oder rechnest du im Kopf nach?
5. **Nach 8 Wochen:** Fühlst du dich klarer oder kontrollierter? Falls Letzteres: Budget entfernen und nur warten und zurückblicken.
