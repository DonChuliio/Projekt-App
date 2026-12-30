# Dock v1.122 – UI/UX-Review, Umsetzung und Abnahme

Stand: 30.12.2026. Grundlage: produktive v1.121, Commit `e9ac9478c05bf1c72074a4c93f768e8b092b5447`. Reihenfolge: **49 → 50 → 51 → 52 → 59 → 54 → 53 → 55 → 56 → 57 → 58**. Alle elf Issue-Beschreibungen und Überschneidungen wurden vor Beginn gelesen. Es waren keine fachlichen Rückfragen nötig.

## Prüfumfang und Grenzen

Die originale dunkle Dock-Gestaltung mit Petrol und SVG-Piktogrammen bleibt bestehen. Zuerst Finanz-Ladefehler, dann gemeinsame Tokens/Komponenten und anschließend die Module angepasst. Die komplette Checkliste mit 96 einzeln zugeordneten Anforderungen, Dateien und Tests steht unten und in `ui-review-checklist.json`.

Automatisierte Abnahme: echte Chromium- und WebKit-Renderer mit Desktop 1280×900, iPhone-Breite 390×844 und schmalem Viewport 320×740. Getestet werden tatsächliche App-Dateien mit vollständig abgefangener synthetischer Supabase-API: keine produktiven Dokumente, Rezepte oder Runden verändert, keine echten Exporte oder Benachrichtigungen ausgelöst. Die Läufe prüfen Navigation, Überlauf, Touch-Höhen, Fokus, Formulare, leere/aktive/beendete Zustände, Fehler/Wiederholen und ausgewählte Schreibabläufe. Screenshots werden sieben Tage als Actions-Artefakt gespeichert. Dies ist keine physische iPhone-, Kamera-, Push-Zustellungs- oder Mehrhandy-Abnahme und kein vollständiges WCAG-Zertifikat.

Lokaler Gesamtlauf: `node scripts/test.cjs`, 57 aktive Suiten. Zusätzlich echte SQL-Transaktion mit zwei synthetischen Auth-Identitäten und anonymem Zugriff: `tests/sql/named-note-sections.sql`, vollständig zurückgerollt. Browser-Workflow: `.github/workflows/ui-review.yml`, Playwright 1.62.1 ausschließlich als isolierte Testabhängigkeit; Produktion bleibt ohne neue Laufzeitabhängigkeit.

## Daten und Sicherheit

`planner_texts` wird für verwaltbare Oberkacheln weiterverwendet: neue Metadaten `section`, `title`, `deleted_at`, benutzer-/bereichsbezogener Titelindex und authentifizierte Invoker-Funktion zum erstmaligen Anlegen der sechs Standardkacheln. Bestehende IDs, Schlüssel und Texte werden nicht verändert. Der vor und nach der Migration erhobene Fingerabdruck der fünf bestehenden Inhaltsdatensätze war identisch: `d88cfe3907d710d2358f6dbc95be8092`. Bestätigtes Löschen leert ausschließlich den gewählten eigenen Text und behält einen Löschmarker, damit gelöschte Standardkacheln nicht wieder erscheinen.

SQL-Prüfungen bestanden: Standardkacheln, stabile IDs und Inhalte beim Umbenennen, neue Kachel, getrennte Bereiche, doppelte/ungültige Namen, Löschmarker, Fremdlesen/-schreiben/-anlegen sowie anonymer Funktions-/Tabellenzugriff. Testkonten und Testzeilen durch Rollback vollständig entfernt. Kein privilegierter Testendpunkt eingerichtet.

Dokumenten-Bucket, Storage-Policies, Dateipfade, RLS-Regeln, Push-Edge-Functions und Cron-Zeitpläne wurden nicht geändert. Die früheren Storage-API-Ergebnisse werden nicht als erneut durchgeführte Tests ausgegeben. Kein Dokumentinhalt wird an KI übertragen. Supabase Security Advisor nach den Metadaten-Migrationen: keine neue tabellen-/funktionsbezogene Sicherheitswarnung; vorhandene Warnung zu deaktiviertem Leaked-Password-Schutz und INFO-Hinweise für bewusst RPC-geschützte interne Tabellen bleiben separat. Es wurde keine kostenpflichtige Auth-Funktion aktiviert.

## Überschneidungen und verbleibender Backlog

#7 bleibt die weitergehende CSS-Zerlegung; das zentrale UI-System ersetzt diesen Auftrag nicht. #11/#12 und die Dokument-Regeln #16–#24 bleiben erhalten. #14/#28 betreffen weiterhin umfassende Bild-/Push-/Geräteprüfungen. #32/#35/#36 erhalten neue UI-/Viewport-Nachweise, werden hier aber nicht stillschweigend mitgeschlossen. #34/#37/#41/#44/#45 bleiben bei den jeweiligen Wiedereinstiegs-, Mehrhandy-, Realtime- und Effekt-Abnahmen. #48 Passwort-Reset ist nicht Bestandteil dieses Durchgangs. #13/#33/#42 bleiben eigenständige Zukunfts-/Fachaufträge. Keine Musik-/Spotify-Erweiterung oder Änderung der Spielregeln.

## Verifizierter Release-Stand

Geprüfter Code-Commit: `71653060765183bcbdfb0ea94b4688edbcfff630`. [Erfolgreicher kompletter Actions-Lauf](https://github.com/DonChuliio/Projekt-App/actions/runs/52680435174): Chromium 1280×900 sowie WebKit 390×844 und 320×740 bestanden; 57/57 aktive Regressionstests. Der abschließende Veröffentlichungscommit ergänzt nur den Dokumentations-/Backlog-Status.

Die Richtlinien-Abnahme dieses Durchgangs ist geprüft: Navigationsebene, relevante Informationen/progressive Offenlegung, Komponentenwiederverwendung, konsistente Aktionen/Feedback, Desktop/mobile Breiten, zugängliche Interaktion, Abbrechen/Wiederholen/Bestätigungen, Regressionsfreiheit sowie Versions-/Issue-Abgleich. Jeder fachliche Nachweis ist unten einem Issue-Punkt zugeordnet.

## Einzelabnahme

### #49 – Finanzen – Ladefehler und fehlende Berechnungsergebnisse

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 49.1 | Sparen auf aktuellem Stand reproduzieren, Ursache in Datenabruf/Initialisierung/Rendering und ggf. Supabase prüfen; vorhandene Sparrechnung zuverlässig anzeigen. | Initialabrufe vor einer aktiven Sitzung sowie ungesicherte verspätete Antworten waren die Ursache. Sichtbarkeits-/Auth-Lebenszyklus lädt gespeicherte Werte beim Öffnen neu; alte Antworten werden verworfen. | Bestanden |
| 49.2 | Ausgabenübersicht bei Kaltstart sowie wiederholter Navigation prüfen und Ursache eines möglichen Race Conditions/Ladefehlers beheben. | Parallele, monatsbezogene Abrufe mit Generation und Benutzerbindung. Kaltstart, erneutes Öffnen und Fehler/Wiederholen im echten Browser geprüft. | Bestanden |
| 49.3 | Hausrechner mit gültigen Eingaben prüfen: berechnetes Ergebnis muss klar angezeigt werden; falls Ausgabe erst bei einer Eingabeaktion erwartet wird, diese erkennbar machen. | Platzhalter erzeugen keinen gespeicherten Standarddatensatz. Vollständige Eingaben zeigen die Rate sofort; 120.000 EUR, 0 Prozent, 10 Jahre ergeben 1.000 EUR monatlich. | Bestanden |
| 49.4 | Laden, tatsächliche Nullwerte, fehlende Daten und Fehler unterscheiden; keine scheinbaren Nullwerte bei fehlgeschlagenem Abruf. | Getrennte Zustände für Laden, keine gespeicherte Rechnung, echte Null, Ergebnis und Abruffehler; Fehler verstecken Ergebnisse. | Bestanden |
| 49.5 | Funktionierende Wiederholungsmöglichkeit für Abruf; keine bestehende Finanzkonfiguration überschreiben. | Wiederholen lädt neu; erst erfolgreiche Initialisierung erlaubt Autosave. Speicherversuche sind serialisiert; fehlgeschlagene Monatsentwürfe bleiben benutzergebunden erhalten. | Bestanden |
| 49.6 | Test jeweils nach Kaltstart und Navigation; Ergebnis und Fehlerursache dokumentieren. Berechnung mit bekannten Testwerten verifizieren. | Finanz-Lebenszyklustest, Sparmodelltests und Browserreise prüfen Anmeldung, Navigation, Null/leer, Fehlversuche sowie unabhängige Tilgung mit 4 Prozent. | Bestanden |
| 49.7 | Bestehendes Taschengeld-Layout-Issue #35 separat prüfen; keine komplette Finanz-Neukonzeption vorziehen. | #35 bleibt separat. Bestehende Breitenbegrenzungen und Buchungsbedingungen geprüft; Taschengeld-Formular zusätzlich bei 320/390/1280 Pixeln geöffnet. | Bestanden |

Dateien: `js/utils/view-state.js`, `js/data/client.js`, `js/finances/savings-calculator.js`, `js/finances/house-calculator.js`, `js/finances/loan-model.js`, `js/finances/expenses-overview.js`, `js/finances/pocket-money.js`.

Testnachweise: `tests/finance-lifecycle.test.cjs`, `tests/dashboard-savings.test.cjs`, `tests/pocket-money-layout.test.cjs`, `tests/browser/ui-review.cjs`.

### #50 – Gemeinsames Dock-Designsystem für Buttons, Formulare und Typografie

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 50.1 | Wiederverwendbare Styles/Komponenten bzw. CSS-Tokens für Farben, Typografie, Radien, Abstände und Formularbreiten definieren, vorhandene sinnvolle Komponenten bevorzugen. | Zentrale Tokens und DOM-Komponenten für Buttons, Felder, Piktogramme, Kacheln, Rückmeldungen, Fortschritt und native Aufklapp-Objekte; vorhandene dunkle Dock-Palette erhalten. | Bestanden |
| 50.2 | Primäre Aktion türkis (z. B. Speichern), sekundäre Aktion neutral (z. B. Abbrechen), destruktive Aktion rot (z. B. Löschen), positive Erledigt-Aktion passend positiv; Zustände zusätzlich durch Symbol/Text erkennbar, nicht nur Farbe. | Aktionen erhalten explizite Intents oder eine Kompatibilitätszuordnung: Petrol, neutral, destruktiv, positiv; Texte und zugängliche Symbole bleiben zusätzlich erhalten. | Bestanden |
| 50.3 | Formulare: gleiche Beschriftung, sinnvolle Abstände, einheitliche Feldhöhen und Abstände; Dropdowns, Datum/Uhrzeit, Text-, Zahlenfelder, Checkboxen auch im Dark Mode konsistent gestalten. Weiße Browser-Dropdowns u. a. bei Arbeitszeit, Dokumenten und wiederkehrenden Ausgaben adressieren. | Einheitliche Formularbreite und 16-Pixel-Felder mit dunklen Dropdowns, Datums-/Zeitfeldern und konsistenten Checkbox-Labels. | Bestanden |
| 50.4 | Lesbare sekundäre Texte, Fokus-/Hover-/Pressed-/Disabled-Zustände; lesbarer Kontrast auch bei markierten und deaktivierten Elementen. WCAG 2.2 AA als Ziel, Touch-Flächen möglichst 44×44 CSS-Pixel. | Fokus, Hover, Pressed und Disabled definiert. Textfarbpaare einschließlich markierter Wasserwerte rechnerisch mindestens 4,5:1; sichtbare Buttons im Browser auf mindestens 44 Pixel Höhe geprüft. | Bestanden |
| 50.5 | Deutsche Datums-/Zeitdarstellung für eigene UI-Elemente (TT.MM.JJJJ, 24h); native Eingabeelemente und Geräteeinstellungen berücksichtigen. | Deutsche Datumsanzeige für Dokumente, Arbeitszeit, Fitness und Fangdaten; Geburtstage bleiben TT.MM. Native Datums-/Zeitfelder berücksichtigen die Gerätelokalisierung. | Bestanden |
| 50.6 | Formulare bei schmalen iPhone-Viewports ohne unbeabsichtigtes horizontales Überlaufen; absichtlich horizontal scrollende KW-Tabelle ausgenommen. | Desktop und WebKit mit 390 sowie 320 Pixeln ohne Seitenüberlauf geprüft; die KW-Tabelle bleibt bewusst horizontal scrollbar. | Bestanden |
| 50.7 | Repräsentative Ansichten aus jedem Modul im Desktop- und iPhone-Viewport prüfen, auch Tastaturfokus. Keine Geschäftslogik ändern. | Alle sieben Hauptbereiche und repräsentative Unteransichten, Formulare sowie Tastaturfokus in Chromium/WebKit geprüft; Tests verwenden synthetische API-Daten. | Bestanden |
| 50.8 | Kurze Dokumentation der zentralen UI-Regeln im Repo erstellen, damit weitere Features konsistent umgesetzt werden. | UI-Konventionen in docs/ui-guidelines.md und AGENTS.md dokumentiert, einschließlich zusätzlicher Navigationsebene und geschlossener Objektlisten. | Bestanden |
| 50.9 | Zentrale versionierte UI-Richtlinie im Repository anlegen, bevorzugt `docs/ui-design-guidelines.md` (bestehende gleichwertige Dokumentation ggf. erweitern statt duplizieren). Dort Entscheidungskriterien, Beispiele, Komponentenübersicht, Design-Tokens und Anwendungsmethoden dokumentieren. Mit Umsetzung synchron halten. | Versionierte Richtlinie v1.122 mit Entscheidungskriterien, Komponentenübersicht und mindestens einem konkreten Beispiel pro zentralem Muster erweitert; bestehende gleichwertige docs/ui-guidelines.md weiterverwendet. | Bestanden |
| 50.10 | In der bestehenden Repository-`AGENTS.md` (bzw. an der Stelle der verbindlichen Projektanweisungen; falls noch nicht vorhanden, geeignete Projektanweisung ergänzen) einen klaren Verweis setzen: Vor jeder neuen oder veränderten UI die zentrale Richtlinie lesen und beachten; Abweichungen bewusst begründen. Bestehende Projektanweisungen erhalten. | AGENTS.md verlangt vor jeder UI-Änderung das vollständige Lesen der zentralen Richtlinie, begründete Abweichungen und dokumentierte Abnahme; bestehende Projektregeln erhalten. | Bestanden |
| 50.11 | Wiederverwendbare generische UI-Bausteine bereitstellen und dokumentieren: Navigationskachel, Zurück/Home-Header, kompakter Listeneintrag, aufklappbare Objektkarte (Accordion mit Chevron, Titel, ggf. Kurzstatus, Detailbereich und Aktionen), Kontextmenü, Text-/Zahlen-/Datum-/Uhrzeit-/Mehrzeilen-/Dropdown-/Checkbox-Felder einschließlich Labels und Validierung, primäre/sekundäre/destruktive Buttons, Icon-Button, Lade-/Leer-/Fehlerzustand und Speicherfeedback, Fortschrittsanzeige, Dialog/Bestätigung. Bestehende Implementierung und Framework/CSS berücksichtigen; unnötige neue Abhängigkeiten vermeiden. | Generische Header, kompakte Zeilen, native Objektkarten mit echter Schaltfläche, Kontextmenü, alle geforderten Feldtypen, Dialoge sowie vorhandene Zustands-/Fortschrittsbausteine bereitgestellt und als Browser-Komponentenvertrag geprüft. | Bestanden |
| 50.12 | Progressive Disclosure als Standard: Übersichten zeigen nur die für Orientierung und unmittelbare Nutzung nötigen Angaben (Titel, optional relevanter Status oder nächste Fälligkeit). Listen mit vielen Objektinformationen standardmäßig kompakt/eingeklappt; erst nach Aufklappen Details, Kommentare und objektspezifische Aktionen Bearbeiten/Löschen usw. zeigen. Keine permanent sichtbaren Verwaltungsbuttons auf jedem geschlossenen Eintrag. Neue Einträge und globale Hauptaktionen weiterhin gut sichtbar; sicherheitsrelevante Statusinformationen nicht verstecken. | Progressive Disclosure als Standard dokumentiert und bei Notizen, Ausrüstung, Spielarchiv sowie Kachel-Verwaltungsmodus angewandt; zentrale Hinzufügen-Aktionen und Sicherheitsstatus bleiben sichtbar. | Bestanden |
| 50.13 | Informationsarchitektur: Bei mehreren klar unterscheidbaren Objektarten oder überladenen Screens bevorzugt eigene Unterkacheln bzw. eine zusätzliche logisch benannte Navigationsebene prüfen (Beispiel Angeln → Meine Ausrüstung → Ruten / Rollen / Kombinationen → aufklappbare Einträge, siehe #56). Keine zusätzliche Ebene um ihrer selbst willen; häufige einfache Abläufe wie To-do-Abhaken, Fitness-Häkchen oder Wassertest ohne überflüssige Klicks belassen. Keine globale Suche hinzufügen. | Entscheidungsregeln für zusätzliche Unterebenen dokumentiert und bei Ruten/Rollen/Kombinationen angewandt. To-dos, Fitness-Haken und Wasserwerte bleiben direkt bedienbar. | Bestanden |
| 50.14 | Zugängliche Accordion-Semantik: echte Schaltfläche für den Header, `aria-expanded`, sinnvolle Fokus-/Tastaturbedienung, eindeutige Labels; Zustand klar erkennbar, auch bei Touch. Abbruch/Löschen und irreversible Aktionen gemäß bestehender Sicherheitslogik bestätigen. | Objektkarten besitzen eine tatsächliche Header-Schaltfläche mit aria-expanded/aria-controls. Enter und Leertaste, Chevron und Touch synchronisieren den Zustand; vorhandene fachliche Löschbestätigungen erhalten. | Bestanden |
| 50.15 | Unterkachel-Verwaltungen bei individuellen Kategorien (z. B. Wünsche/Empfehlungen, siehe #53) nach demselben Prinzip: Übersicht kompakt, Verwaltung per Bearbeitungsmodus/Kontextmenü, vorhandene Inhalte schützen. | Wünsche/Empfehlungen folgen demselben kompakten Muster mit Bearbeitungsmodus, stabilen IDs, expliziter Inhaltswarnung und verlustfreier Migration. | Bestanden |
| 50.16 | Für neue Features gilt eine UI-Abnahmecheckliste in der Richtlinie: passende Navigationsebene, nur relevante Informationen sichtbar, generische Komponenten wiederverwendet, konsistente Aktionen/Feedback, mobile sowie Desktop-Darstellung, zugängliche Interaktion, keine unnötigen Klicks und keine Regression. Head Developer prüft die Liste vor Abschluss jedes UI-Issues. | Verbindliche neun Punkte umfassende Abnahmecheckliste für kommende UI-Issues in der Richtlinie ergänzt; vor Abschluss von #49–#59 anhand der Einzelbelege geprüft. | Bestanden |
| 50.17 | Abnahme: Richtlinie, AGENTS-Verweis und tatsächlich wiederverwendbare Komponenten existieren im Repo; mindestens ein konkretes Beispiel pro zentralem Muster dokumentieren und bei den Folge-Issues anwenden. Keine neue Geschäftslogik allein aus dieser Richtlinie ableiten. | Richtlinie, AGENTS-Verweis, Beispiele und wiederverwendbare Komponenten vorhanden. Muster in Folge-Modulen angewandt; zentraler Browservertrag prüft zusätzlich Header, Zeile, Accordion, Menü, Felder und Dialog. | Bestanden |

Dateien: `css/ui-tokens.css`, `css/ui-components.css`, `js/ui/components.js`, `js/ui/enhance.js`, `js/ui/format.js`, `docs/ui-guidelines.md`, `AGENTS.md`.

Testnachweise: `tests/ui-foundations.test.cjs`, `tests/browser/ui-review.cjs`.

### #51 – Einheitliche Navigation, Kacheln und Piktogramme

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 51.1 | Bestehendes Home-Dashboard als optische Referenz nehmen; Icons aus vorhandenem Piktogrammstil verwenden. Keine Emojis. | Bestehende Dashboard-Kacheln und lineare SVG-Piktogramme als Referenz. Keine neuen Emoji-Piktogramme; vorhandene Spielreaktionen unverändert. | Bestanden |
| 51.2 | Untermenüs (Notizen, Planer, Finanzen, Hobby inkl. Angeln und Aquaristik, Spiele etc.) als einheitliche Navigationskacheln mit geeigneten Piktogrammen gestalten; nicht jede Navigationsoption als primären türkisfarbenen Aktionsbutton anzeigen. | Untermenüs als semantische Kachel-Buttons; dynamische Notizkacheln und Angel-Untermenüs verwenden dieselben Komponenten. | Bestanden |
| 51.3 | Bestehende „Zurück“ und „Home“-Navigation in allen Unterebenen beibehalten; Zurück führt genau eine Ebene zurück, Home zum Dashboard. Keine doppelten Navigationsbuttons ohne Zweck. | Zurück und Home getrennt erhalten. Doppelte Buzzer-Navigationsbehandlung korrigiert; benannte Notiztexte besitzen bereichsbezogenen Rückweg. | Bestanden |
| 51.4 | Touch-Flächen, einheitliche Ausrichtung und Abstände; verständliche Namen und zugängliche Beschriftungen auch für Icon-only-Buttons. | Beschriftete Icon-Buttons mit SVG aria-hidden und mindestens 44 Pixeln; Kacheln per Tastatur bedienbar. | Bestanden |
| 51.5 | Auf-/Zuklappen-Pfeile als konsistente Chevron-Piktogramme statt rohem >; Zustände auch für Assistenztechnik erkennbar. | Native Details/Summary und einheitliche Chevron-Piktogramme; eigene Umschalter mit aria-expanded. | Bestanden |
| 51.6 | Dokument-Unterebenen und Spielverwaltung mit ihren spezifischen Anforderungen aus den jeweiligen Detail-Issues abstimmen. | Dokument-Unterseiten behalten ihre interne Navigation. Spielverwaltung und separater Host-Einstieg verwenden gemeinsame Darstellung bei gleicher Berechtigungslogik. | Bestanden |
| 51.7 | Abnahme: alle sieben Hauptbereiche und ihre Untermenüs durchlaufen, Zurück/Home aus mindestens zwei Ebenen prüfen, keine Navigation in eine falsche Ansicht; Desktop/iPhone-Viewport. | Alle Hauptmenüs, zwei Navigationsebenen, dynamische Ordner-/Ablagepfade, Spiele und Home in DOM-Regressionen sowie Desktop-/iPhone-Breiten durchlaufen. | Bestanden |

Dateien: `index.html`, `js/navigation.js`, `js/ui/navigation.js`, `js/ui/components.js`, `js/games/buzzer-admin.js`, `js/planner-texts/planner-texts.js`.

Testnachweise: `tests/navigation.test.cjs`, `tests/documents-ui.test.cjs`, `tests/imposter-host-ui.test.cjs`, `tests/browser/ui-review.cjs`.

### #52 – Ladezustände, Speicherfeedback, Fehlermeldungen und Leerzustände vereinheitlichen

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 52.1 | Einheitlicher erkennbarer Ladezustand bei asynchronen Ansichten (keine nur leere Seite mit Überschrift beim Abruf). | Erkennbare Ladezustände in Finanzen, Notizen, Kachelverzeichnissen, Planer, Dokumenten, Packlisten, Hobbys und Spielverwaltung ergänzt. | Bestanden |
| 52.2 | Erfolgreiches Laden, leere Liste, Abruffehler und echte Nullwerte klar unterscheiden; neutrale hilfreiche Leerzustände und bei Abruffehlern eine passende Wiederholen-Aktion. | Leerzustände und Abruffehler getrennt; Wiederholen statt stiller leerer Listen oder vermeintlicher Finanznullen. | Bestanden |
| 52.3 | Speicherstatus bei explizitem Speichern und Autosave sichtbar machen (z. B. Speichert/Gespeichert/Speichern fehlgeschlagen); keine falsche Erfolgsmeldung. | Gemeinsames Autosave mit Speichert/Gespeichert/Fehler und Wiederholen; explizite Formulare sowie Packlisten-Editor zeigen bestätigte Ergebnisse. | Bestanden |
| 52.4 | Validierung erst nach Interaktion bzw. Speicherversuch, dann konkret am Feld; keine sofortige Fehlermeldung im unberührten Formular. | Gemeinsame native Feldvalidierung erst nach Speicherversuch, danach feldbezogene Meldung und Fokus; vorhandene Hilfetexte bleiben über aria-describedby erhalten. | Bestanden |
| 52.5 | Während Requests Doppelaktionen verhindern; bei Fehler Eingaben erhalten und erneuten Versuch ermöglichen; Abbrechen/Zurück sauber behandeln. | Schreibzugriffe gegen Doppelklick abgesichert. Snapshot-Queues verhindern überholte Bestätigungen; Fehler erhalten Eingaben und erlauben Wiederholen. | Bestanden |
| 52.6 | Datenschutz: keine vertraulichen Inhalte, Tokens oder internen Fehlerdetails in Nutzerfeedback/Logs. | Keine Rohantworten oder Fehlerobjekte mit internen Daten in den überarbeiteten Rückmeldungen/Logs. Eigener Negativtest für Client, Nährwerte und Spiel-APIs. | Bestanden |
| 52.7 | Abnahme mit langsamem Netz, Fehlerfall, leerer Liste, Autosave und Speicherversuch in repräsentativen Modulen. Finanzfehler separat beheben, nicht nur kosmetisch kaschieren. | Verzögertes Netz, HTTP-Fehler, leere Listen, Autosave, Eingabeerhalt und erneutes Speichern mit synthetischen Browserdaten sowie Lebenszyklustests geprüft. | Bestanden |

Dateien: `js/utils/view-state.js`, `js/ui/autosave.js`, `js/ui/enhance.js`, `js/data/client.js`, `js/features/core.js`, `js/notes/notes.js`, `js/packlists/packlist-editor.js`, `js/packlists/packlists.js`, `js/data/nutrition-data.js`, `js/auth/auth-view.js`, `js/games/api.js`, `js/games/buzzer-api.js`.

Testnachweise: `tests/autosave-ui.test.cjs`, `tests/finance-lifecycle.test.cjs`, `tests/features-core.test.cjs`, `tests/ui-error-privacy.test.cjs`, `tests/browser/ui-review.cjs`.

### #59 – Detailoptimierungen Home-Dashboard und Einstellungen

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 59.1 | Bestehendes Home-Dashboard mit sieben Hauptkacheln und Schnellzugriffen Taschengeld/Schnellnotiz/Einstellungen beibehalten, keine globale Suche. | Sieben Hauptkacheln sowie Taschengeld, Schnellnotiz und Einstellungen erhalten; keine globale Suche ergänzt. | Bestanden |
| 59.2 | Versionsnummer dezent in Einstellungen anzeigen statt als Badge direkt neben „Home“; bei Bedarf für Fehlerberichte leicht auffindbar. | Version in eigener Einstellungsgruppe statt im Home-Titel; Asset-/Modulverweise für Release 1.122 aktualisiert. | Bestanden |
| 59.3 | Manuelle Morgenansicht vom Dashboard über einen zusätzlichen dezenten, beschrifteten Schnellzugriff (Piktogramm Sonne) erreichbar machen; bisheriges automatisches Erscheinen unverändert. Bestehenden Einstieg in Einstellungen optional als sekundären Weg behalten. | Beschrifteter Sonnen-Schnellzugriff öffnet die Morgenansicht manuell; automatische Tagesprüfung unverändert. | Bestanden |
| 59.4 | Einstellungen: klare Gruppen Konto und Benachrichtigungen (und ggf. Versionsinfo), sinnvoller Abstand; Abmelden sekundär und nicht mit anderen Hauptaktionen verwechselbar. | Konto, Benachrichtigungen und Versionsinfo als klar getrennte Gruppen; Abmelden neutral. | Bestanden |
| 59.5 | Benachrichtigungsstatus ausdrücklich als Status dieses Geräts/Browsers anzeigen; Test-Benachrichtigung nur verfügbar, wenn Voraussetzungen erfüllt; neutrale Erklärung wenn nicht verfügbar. Keine Berechtigung ungefragt anfordern und keine Push-Zeitpläne verändern. | Browser-/Gerätestatus prüft Unterstützung, Installation, Freigabe und Subscription. Test nur bei erfüllten Voraussetzungen; keine ungefragte Berechtigungsanfrage, keine Zeitplanänderung. | Bestanden |
| 59.6 | Abnahme: alle vorhandenen Schnellzugriffe und Morgenansicht öffnen, Kontogruppierung, Status bei erlaubten/nicht erlaubten Pushs in Testumgebung prüfen, mobile Navigation und Platzbedarf. Passwort-Reset #48 bleibt separat. | Schnellzugriffe und manuelle Morgenansicht sowie mobile Einstellungen geprüft. Unitfälle für unsupported/default/denied/granted, fehlende Subscription und iPhone-Installation; #48 bleibt separat. | Bestanden |

Dateien: `index.html`, `js/push/push.js`, `js/push/device-state.js`, `js/morning/morning.js`, `css/ui-components.css`.

Testnachweise: `tests/push-device-state.test.cjs`, `tests/morning-window.test.cjs`, `tests/browser/ui-review.cjs`.

### #54 – Detailoptimierungen Planer und Guten-Morgen-Maske

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 54.1 | To-Do: Erledigt-Haken nicht rot; klar positiv/neutral entsprechend Designsystem. Wichtig/Später und bestehende Übergabe aus Routinen unverändert erhalten. | Erledigen ist eine positive Aktion mit Haken; Wichtig/Später und bestehende Routine-To-dos unverändert. | Bestanden |
| 54.2 | Routinen: aktuelle ISO-KW in Tabelle hervorheben und mit Schnellaktion „Aktuelle KW“ erreichbar machen; fixierte Aufgabenspalte, eine Zeile pro Aufgabe, horizontale KW-Liste erhalten (#36 abstimmen). Monatliche Erinnerungen optisch sauber gruppieren, Checkbox und Text ausrichten. | Aktuelle ISO-KW hervorgehoben und über Aktuelle KW erreichbar. Flaches Raster, fixierte Aufgabenspalte und 52/53 Wochen erhalten; Monats-Erinnerungen gruppiert. | Bestanden |
| 54.3 | Erinnerungen: Überschrift beim Neuanlegen „Neue Erinnerung“, beim Bearbeiten „Erinnerung bearbeiten“; vorhandene kommende Liste und Archiv erhalten (#32). Uhrzeitoptionalität wie definiert erhalten, Standardzeit klar machen; keine Änderung an Push-Verhalten. | Neue Erinnerung und Erinnerung bearbeiten als korrekte Überschriften; Standard 09:00 und optionale Uhrzeit bleiben erhalten. Liste/Archiv und Push-Regeln unverändert. | Bestanden |
| 54.4 | Geburtstage: übersichtliche Reihenfolge und Bearbeiten/Löschen erhalten, Eingabe TT.MM. verständlich. | Bestehende TT.MM.-Eingabe mit Punkten, Sortierung und Bearbeiten-/Löschen-Aktionen durch Regressionen abgesichert. | Bestanden |
| 54.5 | Arbeitszeit: kompakte Wochensteuerung mit sichtbarer KW/Jahr und eindeutigen Prev/Next-Aktionen; Kontierung mit Klartext, Zeitart und Von/Bis erhalten; Dropdowns dark, keine voreilige Validierung. | Kompakte Wochensteuerung mit KW/Jahr und eindeutigen Vor-/Zurück-Aktionen; Kontierung/Zeitart/Von/Bis erhalten. Neutrale anfängliche Dauerhilfe statt Fehlermeldung. | Bestanden |
| 54.6 | Guten Morgen: „Weiter zum Dashboard“ dauerhaft einfach erreichbar (z. B. mobile sticky Aktion mit Safe-Area und ausreichendem Inhaltsabstand); lange Listen dürfen Aktion nicht verstecken. Separate To-do-, Erinnerungs-, Geburtstags- und Fitness-Hinweise wie definiert, keine leeren Abschnitte. | Weiter zum Dashboard als feste Aktion mit Safe-Area und Inhaltsabstand; Browserprüfung auch mit 20 offenen Aufgaben. Bedingte Morgenabschnitte bleiben erhalten. | Bestanden |
| 54.7 | Abnahme: Routinentabelle auf KW 1/52/53 sowie Wechsel ISO-Jahr, Erinnerungsformular öffnen/abbrechen, Archiv, Geburtstags-/Arbeitszeitformular und Morgenansicht bei vielen/wenigen/keinen Terminen testen. Bestehende Termin- und Aufgabenlogik nicht ändern. | KW 1/52/53 und ISO-Jahreswechsel in Modell-/Rastertests; Erinnerungsformular/Abbrechen/Archiv, Geburtstags- und Arbeitszeitformulare sowie Morgenfenster geprüft. | Bestanden |

Dateien: `js/todo/todo.js`, `js/calendar/calendar.js`, `js/calendar/routine-editor.js`, `js/reminders/reminders.js`, `js/features/work.js`, `index.html`, `css/ui-components.css`.

Testnachweise: `tests/dynamic-routines.test.cjs`, `tests/routine-sync.test.cjs`, `tests/reminders-ui.test.cjs`, `tests/birthdays-ui.test.cjs`, `tests/new-feature-models.test.mjs`, `tests/morning-window.test.cjs`, `tests/browser/ui-review.cjs`.

### #53 – Detailoptimierungen Notizen, Rezepte und Lebensmittelbibliothek

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 53.1 | Allgemeine Notizen: Beim Klick auf „Neue Notiz“ nur Entwurf öffnen; leeren Entwurf bei Verlassen nicht dauerhaft anlegen. Bestehende Notizen/Autosave erhalten; leere Alt-Einträge nicht automatisch löschen. | Neue Notiz bleibt lokaler Entwurf bis zum ersten nichtleeren Autosave. Leerer Entwurf verschwindet beim Verlassen; leere Alt-Notizen bleiben bestehen. | Bestanden |
| 53.2 | Autosave-Rückmeldung in allgemeinen Notizen sowie freien Textfeldern Wünsche/Empfehlungen; keine unnötigen zusätzlichen Speicherschritte. | Gleiche serialisierte Autosave-Komponente in allgemeinen und benannten Texten mit sichtbarem Status und Wiederholen. | Bestanden |
| 53.3 | Rezept-Kontextmenü beibehalten, „Anzeigen“ als Hauptaktion hervorheben; Bearbeiten, Nährwerte ermitteln und Bring!-Export sekundär, Löschen klar destruktiv. | Rezept-Kontext bleibt bestehen: Anzeigen primär, weitere Aktionen neutral, Löschen destruktiv. | Bestanden |
| 53.4 | Zutaten und Beschreibung/Nährwerte weiterhin getrennt; unnötige doppelte Navigation entfernen, falls Zurück/Home ausreichen. | Zutaten, Beschreibung und Nährwerte getrennt; redundanter Zurück-Button aus der Rezeptanzeige entfernt, obere Navigation bleibt. | Bestanden |
| 53.5 | Rezepte- und persönliche Lebensmittel-Suche beibehalten; Formulare und Bibliotheksaktionen an Designsystem angleichen. Keine globale Suche oder automatische Nährwertberechnung hinzufügen. | Rezeptfilter und persönliche Lebensmittelsuche erhalten; manuelle Nährwerterfassung unverändert. Kein externer Export im Test. | Bestanden |
| 53.6 | Abnahme: alle Notizunterordner, Entwurf ohne Text verlassen (kein leerer Datensatz), vorhandene Notiz öffnen, Rezept-Kontextmenü/Anzeige/Bibliothek/Suche prüfen. Keine echten Rezepte löschen oder exportieren. | Alle sechs bisherigen Textbereiche und allgemeine Notizen im Browser geöffnet; Entwurf ohne POST, leere Alt-Notiz, Rezeptmenü/-anzeige, Bibliothek und Suche geprüft. | Bestanden |
| 53.7 | Unter Notizen → Wünsche sowie Notizen → Empfehlungen dynamische, selbst verwaltbare Oberkacheln (auf der Ebene der bisherigen Kacheln wie Ich/Family bzw. Filme / Serien/Sonstiges) anbieten. | Wünsche und Empfehlungen besitzen eigenständig verwaltbare Oberkacheln. | Bestanden |
| 53.8 | Je Bereich eine neue Kachel mit frei wählbarem Namen erstellen können; vorhandene Kachel umbenennen/bearbeiten und löschen können. Aktionen zur Verwaltung über Bearbeitungsmodus oder Kontextmenü, nicht dauerhaft als zusätzliche Buttons auf jeder Kachel anzeigen. | Neue Kachel und Bearbeitungsmodus mit Umbenennen/Löschen; Verwaltungsaktionen erscheinen nur im Modus. | Bestanden |
| 53.9 | Jede Kachel führt weiterhin zum eigenen freien Textfeld wie bisher, mit bestehender Autosave-Logik. Wünsche und Empfehlungen getrennt halten. | Jede Kachel öffnet ihr freies Textfeld mit Autosave; Bereiche werden getrennt geladen und gespeichert. | Bestanden |
| 53.10 | Bestehende festen Kacheln und deren Inhalte verlustfrei in die verwaltbare Struktur übernehmen; stabile IDs statt Name als Datensatzschlüssel, sodass Umbenennen den Inhalt nicht verändert. | Vorhandener planner_texts-Speicher um Metadaten ergänzt. Bestehende IDs, Schlüssel und Inhalte erhalten; Inhaltsfingerabdruck vor/nach Migration identisch. | Bestanden |
| 53.11 | Löschen ausdrücklich bestätigen und auf eventuell vorhandene Inhalte hinweisen; Abbrechen darf keine Daten ändern. Keine automatischen Löschungen. Leere/ungültige Namen verhindern; Dubletten im selben Bereich sinnvoll behandeln. | Frei wählbarer Name mit Pflicht-/Längenprüfung und Unique-Index je Benutzer/Bereich. Stabile ID statt Titel als Inhaltsreferenz; Wiederöffnen und Umbenennen getestet. | Bestanden |
| 53.12 | Ergänzende Abnahme: in beiden Bereichen mit Testdaten Kachel erstellen, öffnen, Text speichern, umbenennen (Inhalt bleibt), löschen/Abbrechen prüfen; nach Reload weiterhin korrekt. Bestand vollständig erhalten. | Bestätigtes Löschen erklärt Textverlust; Abbrechen ändert nichts. Löschmarker verhindern erneutes Anlegen gelöschter Standardkacheln. Zwei-Benutzer-/Anonym-RLS per SQL-Rollback geprüft. | Bestanden |

Dateien: `js/notes/notes.js`, `js/data/notes-data.js`, `js/ui/autosave.js`, `js/planner-texts/planner-texts.js`, `js/data/planner-text-data.js`, `js/recipes/recipes.js`, `database/named_note_sections.sql`, `database/named_note_title_required.sql`.

Testnachweise: `tests/autosave-ui.test.cjs`, `tests/recipes-regression.test.cjs`, `tests/nutrition-ui.test.cjs`, `tests/sql/named-note-sections.sql`, `tests/browser/ui-review.cjs`.

### #55 – Detailoptimierungen Dokumente

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 55.1 | Alle Standardordner mit passenden Piktogrammen im vorhandenen Stil, schwarze/dunkle Dropdowns, ausreichender Kontrast der Ablage-Metadaten auch bei Hover/Focus/Auswahl. | Alle Standardordner mit passenden SVG-Piktogrammen; dunkle Auswahlfelder und lesbare Metadaten auch bei Fokus/Hover. | Bestanden |
| 55.2 | Wiederholte Angaben vermeiden: z. B. „Altersvorsorge · 1 Dokumente · Altersvorsorge“ → einmal Kategorie und korrekt „1 Dokument“/„0 Dokumente“. | Kategorie im Pfad nur einmal; Dokumentzählung mit korrektem Singular/Plural. | Bestanden |
| 55.3 | Tiefe Ablagen mit kompaktem, verständlichem Pfad/übergeordnetem Ordner anzeigen; Zurück und Home unverändert. | Ordnerpfad in Ablagen und Dokumenten; tiefe Zuweisung und Zurück/Home unverändert. | Bestanden |
| 55.4 | Papierkorb: optional vorhandenes Löschdatum und ursprünglichen Ablageort (nur wenn Daten zuverlässig vorhanden) darstellen; keine scheinbaren Werte erfinden. Suche im Papierkorb passend beschriften, Wiederherstellen/Löschen klar unterscheiden. | Papierkorbsuche passend beschriftet. Vorhandenes Löschdatum und zuordenbarer ursprünglicher Ort sichtbar, keine erfundenen Daten. | Bestanden |
| 55.5 | Dokumentaufnahme: Fotografieren, Foto/Screenshot, PDF, mehrseitigen Scan beibehalten; Hinweis auf Dateigrößenlimit und Komprimierung sinnvoll platzieren, keinen alten pauschalen Speicher/Sicherheits-Hinweis wieder einführen. Doppelte zugängliche Bedienelemente für Datei-Buttons vermeiden. | Kamera, Foto, PDF und Scan samt Limit-/Komprimierungshinweis erhalten. Versteckter Dateiinput besitzt keinen zweiten zugänglichen Fokuspunkt. | Bestanden |
| 55.6 | Bestehende Regeln erhalten: Neue Dokumente nur Posteingang oder konkrete Ablage, neue Ablagen nur innerhalb von Ordnern; Unterordnerverwaltung nur bei Sonstiges; keine unnötigen Aktionsbuttons im Papierkorb. | Bestehende Upload-/Ablage-/Sonstiges-Regeln unverändert; keine zusätzlichen Papierkorb-Werkzeuge. | Bestanden |
| 55.7 | Vorlagenfelder/individuelle Felder weiterhin vollständig funktionsfähig. Keine RLS-/Storage-/Zugriffsänderung; keine KI-Erweiterung (#13). | Vorlagen und eigene Felder erhalten; Datumsausgaben lokalisiert. Keine Änderung an Storage, RLS, Dateipfaden oder KI-Verarbeitung. | Bestanden |
| 55.8 | Abnahme: alle Standardordner, Sonstiges-Unterordner, Ablageanlage ohne Speichern, Papierkorb-Zurück zum Posteingang, Datei-Auswahl UI und mobile Ansicht prüfen. Nur autorisierte Testdaten für Upload/Papierkorb. | Desktop-/WebKit-Ansichten sowie synthetische DOM-Abläufe für PDF/Kamera/Scan, Mehrfachzuordnung, tiefe Pfade, Abbrechen, Verschieben ohne Duplikate und Papierkorb geprüft. | Bestanden |

Dateien: `js/documents/documents.js`, `css/ui-components.css`.

Testnachweise: `tests/documents-ui.test.cjs`, `tests/documents-layout.test.cjs`, `tests/documents-data.test.cjs`, `tests/document-folder-rules.test.mjs`, `tests/browser/ui-review.cjs`.

### #56 – Detailoptimierungen Hobby (Aquaristik, MTG, Angeln)

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 56.1 | Aquaristik: schnelle Wassertest-Eingabe mit vorgegebenen Werten beibehalten; Auswahlzustand klar sichtbar/zugänglich, Beschriftungen und Dezimaldarstellung konsistent, einheitliche Touch-Flächen. | Vorgegebene Wasserwerte bleiben unverändert gespeichert; Dezimalkomma in der Anzeige, aria-pressed, klare Auswahlkontur und bisherige Statusfarben mit ausreichendem Textkontrast. | Bestanden |
| 56.2 | MTG: im Review war nur eine Überschrift sichtbar; prüfen, ob bewusst leer/Platzhalter oder Ladefehler. Wenn noch nicht umgesetzt, neutralen Leerzustand statt leerem Screen anzeigen; keine neuen MTG-Funktionen erfinden. | MTG war ein nicht angebundener Platzhalter. Neutraler Hinweis ergänzt, keine neuen Funktionen oder Abrufe erfunden. | Bestanden |
| 56.3 | Angeln: vier Unterbereiche (PBs & Fischarten, Ausrüstung, Hochseeangeln, Forellensee) als konsistente Navigationskacheln statt gleichrangiger kleiner Primärbuttons. | Vier Angel-Unterbereiche als einheitliche SVG-Navigationskacheln. | Bestanden |
| 56.4 | PBs: sinnvoller Leerzustand mit Aktion Fischart hinzufügen; bestehende optionale PBs/Bilder erhalten. | PB-Leerzustand mit Aktion Fischart hinzufügen; optionale Werte und vorhandene Bildlogik erhalten. | Bestanden |
| 56.5 | Ausrüstung: Ruten/Rollen/Kombinationen und freie Ausrüstung klar gruppieren; Frei/Zugeordnet gut erkennbar (nicht allein durch Farbe). Bearbeiten/Löschen konsistent ausrichten; bei gesperrtem Löschen Grund verständlich machen. Bestehende Zuordnungslogik und Schutzzustände erhalten (#14). | Frei/Zugeordnet als Text, Zuordnungsname und verständlicher Löschschutz. Bearbeiten/Löschen erst in offenen Objekten; Backend-Schutz unverändert. | Bestanden |
| 56.6 | Hochsee/Forellensee: freie Notizfelder ohne erzwungene Checklisten; Speichern primär, Abbrechen sekundär. | Hochsee-/Forellensee-Notizen bleiben freie Textfelder mit primärem Speichern und neutralem Abbrechen. | Bestanden |
| 56.7 | Abnahme: alle Hobby-Untermenüs und Formulare öffnen, keine Testwerte speichern; bestehende Kombinationen nicht auflösen. Fitness-Visualisierung in separatem Issue. | Hobby-Untermenüs und Formulare in Browser-/DOM-Tests geöffnet; keine produktiven Werte gespeichert oder Kombinationen aufgelöst. | Bestanden |
| 56.8 | „Meine Ausrüstung“ nicht mehr als eine lange Ansicht mit allen Daten zu Ruten, Rollen und Kombinationen darstellen. Stattdessen eigene Navigationspunkte/Kacheln „Ruten“, „Rollen“ und „Kombinationen“ anbieten. Freie und zugeordnete Ausrüstung in den jeweiligen Listen eindeutig kennzeichnen bzw. gruppieren, ohne redundante zusätzliche lange Listen. | Eigene Ausrüstungs-Navigation für Ruten, Rollen und Kombinationen; redundante freie Sammellisten entfernt. | Bestanden |
| 56.9 | In jeder Liste zunächst nur kompakte, standardmäßig eingeklappte Einträge mit Bezeichnung/Überschrift und Chevron anzeigen. Optional knapper Frei/Zugeordnet-Status, wenn dies die Orientierung verbessert. | Einträge standardmäßig geschlossen, mit Bezeichnung, Chevron und knappem Status. | Bestanden |
| 56.10 | Erst beim Aufklappen Details (Länge, Wurfgewicht, Rolle/Spule, Schnur, Kommentare, Zuordnung etc. je nach Typ) sowie zugehörige Aktionen Bearbeiten, Löschen bzw. Kombination auflösen anzeigen. Kein vollständiger Datensatz und keine Bearbeiten-/Löschen-Buttons in geschlossenen Einträgen. | Details und Aktionen ausschließlich im geöffneten Eintrag; typgerechte Angaben zu Rute, Rolle, Schnur und Kombination erhalten. | Bestanden |
| 56.11 | Je Unteransicht passende Aktion zum Hinzufügen (Rute, Rolle oder Kombination) anbieten; vorhandene Sperrregeln für zugeordnete Ausrüstung und bestehende Kombinationen erhalten. Zurück/Home und vorhandenes Designsystem einhalten. | Passende Hinzufügen-Aktion je Liste; Kombination nur bei freier Rute und Rolle. Zugeordnete Gegenstände bleiben gegen Löschen gesperrt. | Bestanden |
| 56.12 | Ergänzende Abnahme: alle drei Unteransichten, standardmäßig eingeklappte Einträge, Öffnen/Schließen, richtige Detailfelder und Aktionen, Status sowie Schutz vor Löschen zugeordneter Gegenstände prüfen. Keine Migration mit Datenverlust, keine Änderung bestehender Ausrüstungszuordnung. | Alle drei Listen, Öffnen/Schließen, Felder, Aktionen und Löschschutz in synthetischen Browser-/DOM-Tests geprüft. Keine Ausrüstungs-/Zuordnungsmigration. | Bestanden |

Dateien: `js/features/fishing.js`, `js/watertest/watertest.js`, `js/ui/format.js`, `index.html`, `css/ui-components.css`.

Testnachweise: `tests/new-feature-ui.test.cjs`, `tests/new-feature-models.test.mjs`, `tests/ui-foundations.test.cjs`, `tests/browser/ui-review.cjs`.

### #57 – Visuelle Fortschrittsanzeigen für Fitness und Packlisten

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 57.1 | Packlisten: numerischen Gesamtfortschritt (erledigt/gesamt) durch dezenten Fortschrittsbalken ergänzen; bei jeder Kategorie zusätzlich eigene Fortschrittsanzeige (Anzahl erledigt/gesamt), sinnvoller Zustand bei leerer Kategorie; konsistente Aufklapp-Pfeile. | Packlisten zeigen Gesamt- und Kategorie-Fortschritt mit Zahlen und Balken; leere Kategorie zeigt 0/0 mit neutralem Hinweis. | Bestanden |
| 57.2 | Fitness: Wochen- und Monatsfortschritt visuell in kompakten, getrennten Reihen für Training, Eiweißziel und Trinken darstellen (Piktogramm, erreicht/geplant, dezenter Balken oder Segmente). | Einheitliche zugängliche Chevron-Umschalter; gespeicherte Aufklappzustände bleiben erhalten. | Bestanden |
| 57.3 | Keine neuen Ziele, Kalorienvorgaben, Streaks, Bestrafung oder komplexe Motivationslogik. Drei bzw. zwei tägliche Häkchen und bestehende Trainingstage/Push-Regeln unverändert (#28). | Fitness zeigt Training, Eiweiß und Trinken je Woche/Monat als getrennte Piktogrammzeilen und Balken. | Bestanden |
| 57.4 | Nenner anhand der bestehenden fachlichen Zählregeln (geplante Trainingstage bzw. relevante Tage für Ziele); Monatslogik bei Teilmonaten und fehlenden Einträgen prüfen, nicht stillschweigend neu definieren. Null-Nenner korrekt behandeln und keine Fortschrittswerte erfinden. | Vorhandene Nenner unverändert: geplante Trainingstage, sieben Wochentage für Eiweiß/Trinken bzw. eingerichtete Monatstage. Keine neuen Ziele. | Bestanden |
| 57.5 | Farben nicht allein als Information nutzen; Zahlen bleiben lesbar. Keine automatische Änderung von Häkchen oder Historie durch die Anzeige. | Zahlen und Bezeichnungen zusätzlich zur Farbe. Darstellungsfunktionen ändern keine Historie; Null-Nenner ohne irreführenden Balken. | Bestanden |
| 57.6 | Abnahme: leer, teilweise erledigt, voll erledigt; Packlisten fortsetzen/neu starten nur mit Testdaten. Fitness an Trainings-/Nichttrainingstagen und KW-/Monatswechsel prüfen. | 0/0, teilweise und voll in Komponententests und Packlisten-Browserreise; Fitness-Trainings-/freie Tage, Planhistorie und Jahres-/Monatsgrenzen durch Modelle/Regressionen geprüft. | Bestanden |

Dateien: `js/features/fitness.js`, `js/packlists/packlist-run.js`, `js/packlists/packlist-editor.js`, `js/ui/components.js`, `css/ui-components.css`.

Testnachweise: `tests/ui-foundations.test.cjs`, `tests/new-feature-models.test.mjs`, `tests/new-feature-ui.test.cjs`, `tests/browser/ui-review.cjs`.

### #58 – Einheitliche Spielverwaltung (Imposter, Promi-Raten, Buzzer)

| Punkt | Anforderung | Umsetzung / Prüfung | Ergebnis |
|---|---|---|---|
| 58.1 | Für die drei aktuell vorhandenen Spiele konsistentes Erstellen-Formular, Spielübersicht und Aktionshierarchie (keine Änderung an jeweils unterschiedlichen fachlichen Eingaben). | Gemeinsame Listen-/Archivkomponente und einheitliche Formulargestaltung für alle drei Spiele; unterschiedliche Konfigurationsfelder bleiben erhalten. | Bestanden |
| 58.2 | Laufende Spiele oben eindeutig als aktiv kennzeichnen; laufende/abgeschlossene Zustände durch Text und nicht nur Farbe unterscheidbar. | Aktive Spiele zuerst mit sichtbarem Aktiv-Text, danach Einrichtungen. Status nicht allein durch Farbe. | Bestanden |
| 58.3 | Beendete Spiele in aufklappbarem Archiv mit lesbarer Beschriftung; Statistik und Zugriff auf bestehende abgeschlossene Spiele soweit vorgesehen behalten. Keine Altdaten löschen. | Beendete Spiele im standardmäßig geschlossenen Archiv mit Anzahl; bestehende Statistik und Detailaufrufe erhalten. | Bestanden |
| 58.4 | Imposter-Host-Link separat und verständlich von Spieler-Link/Spielverwaltung unterscheiden; keine Änderung der Host-Berechtigungslogik. | Host-Verwaltung und Spieler-Link eindeutig bezeichnet; separater Host-Einstieg nutzt gleiche Admin-Darstellung, unveränderte Berechtigungsprüfung. | Bestanden |
| 58.5 | Promi-Raten-Statistik und Buzzer-Konfiguration erhalten; vorhandene finale Spieleroberflächen als gestalterische Referenz nutzen. | Promi-Statistik und Buzzer-Konfiguration erhalten; gemeinsame Styles auf Verwaltung beschränkt, Spieleroberflächen fachlich unverändert. | Bestanden |
| 58.6 | Keine Änderung an Realtime, Rollenzuweisung, Wiedereinstieg, Buzzer-Punkten oder Konfetti/Emoji-Regeln; #34, #37, #41, #44, #45 auf Überschneidungen prüfen. Kein Spotify-Feature oder weiteres Spiel in diesem Issue (#42 separat). | Realtime, Rollen, Wiedereinstieg, Wertung und Effekte unverändert. #34/#37/#41/#44/#45 bleiben separate Funktions-/Geräteabnahmen; kein Spotify-Feature. | Bestanden |
| 58.7 | Abnahme: Host-Menüs für leer/laufend/beendet sowie Archiv, Statistik und Links in autorisierten Testspielen prüfen. Live-Mehrspielertest separat gemäß #37; keine produktive Runde beenden oder zurücksetzen. | Leere, aktive und beendete Listen aller drei Spiele, Archiv, Links, Statistiken und Host-Einstieg mit synthetischen Browserdaten sowie Admin-Regressionen geprüft. | Bestanden |

Dateien: `js/games/list-ui.js`, `js/games/admin-ui.js`, `js/games/buzzer-admin.js`, `js/games/celebrity-admin.js`, `js/games/host-portal.js`, `js/games/host-ui-entry.js`, `imposter-host.html`, `css/ui-components.css`.

Testnachweise: `tests/imposter-admin.test.cjs`, `tests/imposter-host-ui.test.cjs`, `tests/celebrity-admin.test.cjs`, `tests/buzzer-public.test.cjs`, `tests/browser/ui-review.cjs`.

## Abschlussstatus

Alle 96 Checklistenpunkte sind implementiert und innerhalb des oben beschriebenen Prüfrahmens bestanden. Keine offenen Implementierungs-/Abnahmepunkte dieser elf UI-Issues. Separate physische Geräte-, Push- und Mehrhandy-Aufträge bleiben wie beschrieben offen. Code, Version, Dokumentation, Backlog und GitHub-Issue-Status werden mit diesem geprüften Stand veröffentlicht und abgeglichen.
