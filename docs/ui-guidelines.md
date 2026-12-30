# Verbindliche UI-Regeln für Dock

Die sieben Home-Kacheln, dunkle Flächen, petrolfarbene Akzente und vorhandene Linienpiktogramme bleiben die Referenz. Kein Redesign und keine Emojis als Bedienelemente. Die ausdrücklich gewünschten Spielreaktionen sind davon unabhängig.

- Gemeinsame Werte stehen in `css/ui-tokens.css`, Komponenten in `css/ui-components.css`. Neue Ansichten verwenden `js/ui/components.js`; `enhance.js` unterstützt bestehende Formulare und Aktionen. Geschäftsdaten und Auth gehören nicht in UI-Komponenten.
- Primär = Speichern/Erstellen/Starten (Petrol). Sekundär = Bearbeiten/Abbrechen (neutral). Destruktiv = Löschen/Entfernen/Auflösen (Rot). Erledigen = positiv. Text oder zugänglich beschriftetes Symbol erklärt die Aktion zusätzlich zur Farbe. Nicht jeden Navigationseintrag als Primäraktion darstellen.
- Navigation: neutrale Kacheln mit SVG-Piktogramm. Zurück führt genau eine Ebene zurück, Home zum Dashboard. Der öffentliche Imposter-Host-Bereich behält seine persönliche Spieleliste als Home; er eröffnet keinen Dock-Kontozugriff.
- Pro Ansicht eine klare Hauptaktion. Neue Dinge in einem eigenen, klar bezeichneten Formular mit gleichartigen Beschriftungen, Feldhöhen, Hilfen und Abständen erfassen. Keine Validierungsfehler vor Interaktion/Speicherversuch. Bei Fehler bleiben Eingaben erhalten; Abbrechen speichert nichts.
- Objektlisten zeigen zunächst Bezeichnung und gegebenenfalls knappen Status. Details und Bearbeiten/Löschen erst beim Öffnen (`disclosure`). Bei zu vielen Objektarten eine Ebene mehr: z. B. Ausrüstung → Ruten/Rollen/Kombinationen → einzelne Einträge. Native Details mit konsistentem Chevron verwenden; keine rohen >-Zeichen.
- Datenzustände ausdrücklich unterscheiden: Laden, leer, geladen (auch echte Null), fehlgeschlagen mit Wiederholen. Autosave: Speichert/Gespeichert/Fehlgeschlagen. Keine scheinbaren Nullwerte oder Erfolgsmeldungen. Doppelaktionen sperren, veraltete Antworten nach Navigation/Auth-Wechsel verwerfen. Keine vertraulichen Inhalte, Tokens oder Serverdetails im Feedback/Log.
- Felder: 16 px Eingabetext, dunkle native Steuerelemente, lesbare Sekundärtexte, sichtbarer Tastaturfokus. Touch-Ziele möglichst 44×44 CSS-Pixel. Eigene Datumsanzeigen deutsch, Uhrzeiten 24h; native Picker respektieren Geräte-/Browserdarstellung.
- Responsive Formulare ohne seitliches Überlaufen bei 320/390 px; Desktop mit begrenzter Formularbreite. Einzige absichtlich horizontale Hauptausnahme: KW-Raster, dessen Aufgabenspalte fixiert bleibt.
- Fortschritt zusätzlich als lesbare Anzahl darstellen. Nenner/Statistik nie durch eine Grafik neu definieren; bei Nenner null keinen erfundenen Prozentwert anzeigen.
- Neue und geänderte Module an Desktop und iPhone-Viewport, mit Tastatur, leer/geladen/Fehler/langsam sowie Erstellen/Abbrechen prüfen. Geräteemulation und echte Hardwareprüfung im Bericht unterscheiden. Bestehende Daten/RLS/Storage-Regeln erhalten.

Die vollständigen Anforderungen und Einzelnachweise dieses Durchgangs werden in `ui-review-checklist.json` geführt. Ein Eintrag bleibt offen, solange Implementierung oder Nachweis fehlt.

## Version und verbindliche Anwendung

Richtlinienstand **v1.122 · 30.12.2026**. Vor jeder neuen oder veränderten UI lesen. Abweichungen im Änderungsbericht bewusst begründen und ihre Bedienungs-/Zugriffsauswirkungen prüfen. Bei einer UI-Änderung diese Beispiele und die Komponentenübersicht mitpflegen. Es gibt keine zusätzliche pauschale Freigabehürde; bestehende fachliche Sicherheitsbestätigungen bleiben erhalten.

## Komponentenübersicht mit Beispielen

Alle Beispiele nutzen bestehende DOM-/CSS-Bausteine ohne neue Produktionsabhängigkeit. Imports aus `js/ui/components.js` versionieren. Die App startet `initUI()` aus `js/ui/enhance.js`; es ergänzt Aktionszustände und feldbezogene Validierung. Vorhandene statische Zurück/Home-Leisten bleiben über `initNavigation()` aus `js/navigation.js` unterstützt.

| Muster | Baustein / Beispiel | Verwendung im Projekt |
|---|---|---|
| Navigationskachel | `navTile('Ruten', 'rod', openRods)` | Angel-Untermenüs, Wünsche/Empfehlungen |
| Zurück/Home | `navigationHeader({back: openParent, home: goToDashboard})` | Generische neue Leisten; vorhandene App-Leisten über `initNavigation()` |
| Kompakter Listeneintrag | `compactRow('Vertrag', {meta:'1 Dokument', iconName:'document', onOpen:openContract})` | Wiederverwendbare Variante des kompakten Dokument-Listenmusters |
| Aufklappbares Objekt | `const {box, body}=disclosure('Rute', {meta:'Zugeordnet'}); body.append(details, editButton); root.append(box)` | Ausrüstung, allgemeine Notizen, Spielarchiv |
| Kontextmenü | `contextMenu('Aktionen', [{label:'Bearbeiten', onSelect:edit}, {label:'Löschen', intent:'danger', onSelect:askDelete}])` | Generischer Baustein; Dokumente behalten ihr bereits getestetes Zahnrad-/Außenklick-Menü |
| Aktionen | `button('Speichern', save, {intent:'primary'})`, `button('Abbrechen', cancel)`, `button('Löschen', askDelete, {intent:'danger'})` | Neue Formulare, Kacheln, Ausrüstung, Notizen |
| Icon-Button | `button('Eintrag löschen', askDelete, {iconName:'trash', iconOnly:true, intent:'danger'})` | Verwaltungsmodus und offene Objektkarten |
| Text / Zahl | `field(form,'Name',{required:true})`, `field(form,'Betrag',{type:'number',step:'0.01',min:'0'})` | Neue Notizkacheln und Taschengeld; bestehende Formulare werden angeglichen |
| Datum / Uhrzeit | `field(form,'Datum',{type:'date'})`, `field(form,'Uhrzeit',{type:'time',value:'09:00'})` | Gemeinsames Feldmuster für Dokumente/Erinnerungen |
| Mehrzeilig / Dropdown | `field(form,'Kommentar',{type:'textarea'})`, `field(form,'Intervall',{choices:[['monthly','Monatlich'],['yearly','Jährlich']]})` | Eigene Felder, Notizen und wiederkehrende Ausgaben |
| Checkbox | `field(form,'Aktiv',{type:'checkbox',value:true})` | Generischer beschrifteter boolescher Wert; Routine-/Fitness-Fachfelder bleiben unverändert |
| Validierung / Hilfen | `field(form,'Bezeichnung',{required:true,help:'Frei wählbarer Name'})` | `initUI()` ergänzt nach Speicherversuch Fehlermeldung, `aria-invalid`, Fehlerreferenz und Fokus; bestehende Hilfereferenz bleibt erhalten |
| Laden / leer / Fehler | `messageNode(root,'Wird geladen …')`, `messageNode(root,'Noch keine Einträge.')`, `messageNode(root,'Abruf fehlgeschlagen.',{error:true,retry:reload})` aus `js/utils/view-state.js` | Finanzen, Notizen, Aufgaben und Packlisten |
| Speicherfeedback | `status(root,'Speichert …')`, danach erst nach bestätigter Antwort `status(root,'Gespeichert.')`; für Autosave `autosave({input,feedback,retry,save})` | Notizen, benannte Texte, Packlisten, Fachformulare |
| Fortschritt | `progress('Training', reached, planned, 'fitness')` | Fitness und Packlisten; 0-Nenner ohne Prozentanzeige |
| Bestätigungsdialog | `const d=confirmationDialog({title:'Löschen',message:'Der Inhalt geht verloren.',onConfirm:remove}); root.append(d); d.showModal()` | Wiederverwendbarer nativer Dialog mit Abbrechen, Fokusführung und gesperrter Doppelaktion; vorhandene Sicherheitsdialoge bleiben fachlich maßgeblich |

### Entscheidungskriterien

1. Ein einfacher direkt genutzter Zustand (To-do-Haken, Fitness-Haken, Wasserwert) bleibt ohne zusätzliche Ebene erreichbar.
2. Mehrere verschiedene Objektarten oder eine überladene Liste: zuerst passende Unterkacheln prüfen. Beispiel: Angeln → Meine Ausrüstung → Ruten/Rollen/Kombinationen.
3. Ein Objekt mit zahlreichen Eigenschaften oder Verwaltungsaktionen: zunächst Titel und gegebenenfalls Status, weitere Daten in einer standardmäßig geschlossenen Objektkarte. Beispiel: Ausrüstung.
4. Seltene Verwaltungsaktionen: Bearbeitungsmodus oder Kontextmenü. Beispiel: Wünsche/Empfehlungen. Sicherheitsinformationen und zentrale Hinzufügen-Aktionen bleiben sichtbar.
5. Eine sicherheitsrelevante irreversible Aktion bestätigt den tatsächlichen Verlust entsprechend der bestehenden Fachlogik. Abbrechen verändert nichts. Nicht jede harmlose Navigation benötigt einen Dialog.

`disclosure` verwendet ein natives `details` mit einer tatsächlichen Header-Schaltfläche, `aria-expanded` und `aria-controls`. Tab erreicht die Schaltfläche, Enter/Leertaste schaltet sie; Zustand und Chevron werden synchronisiert. Bestehende native Details/Summary-Kontrollen behalten ihre native Tastaturbedienung. Keine selbst gebauten klickbaren Div-Header.

## Verbindliche UI-Abnahmecheckliste für neue Änderungen

Der Head Developer prüft vor Abschluss jedes UI-Issues und dokumentiert:

- [ ] Passende Navigationsebene; Zurück genau eine Ebene, Home zum vorgesehenen Einstieg.
- [ ] Nur relevante Informationen auf der Übersicht, progressive Offenlegung ohne unnötige Klicks.
- [ ] Generische Komponenten/Tokens wiederverwendet; begründete Abweichungen dokumentiert.
- [ ] Einheitliche Aktionen, Labels, Validierung und wahrheitsgemäßes Lade-/Speicher-/Fehlerfeedback.
- [ ] Desktop und schmale iPhone-Breiten, lange Namen, leere und umfangreiche Listen geprüft.
- [ ] Echte Schaltflächen, beschriftete Icons, Fokus, Tastatur-/Touch-Bedienung und Aufklappzustand zugänglich.
- [ ] Abbrechen, Wiederholen und fachlich notwendige Bestätigungen erhalten Inhalte und Rechte.
- [ ] Keine geänderten Geschäftsregeln, unnötigen Datenbestände oder unbeabsichtigten Regressionen.
- [ ] Testbelege, Versionsnummer, Dokumentation und Issue-Status stimmen überein; Simulation und Hardwareprüfung klar unterschieden.

## Design-Tokens im Richtlinienstand v1.122

Verbindliche Quelle ist `css/ui-tokens.css`; die Tabelle erklärt die Anwendung und legt keinen zweiten Satz CSS-Werte an.

| Zweck | Tokens | Aktueller Wert / Verwendung |
|---|---|---|
| Flächen | `--ui-bg`, `--ui-surface`, `--ui-surface-hover` | Bestehendes Dark Mode: #121212, #1e1e1e, #262626 |
| Text | `--ui-text`, `--ui-muted`, `--ui-disabled` | #eaeaea, #afb4ba, #b7bbc0; keine sehr dunklen Sekundärtexte |
| Aktionen | `--ui-primary`, `--ui-danger`, `--ui-success` | Petrol #2bb0a6, Rot #ff766e, positiv #77d6a1; Gegenfarben ebenfalls tokenisiert |
| Fokus / Grenze | `--ui-focus`, `--ui-border` | Sichtbarer Fokus #a0e9e3; Grenze #454545 |
| Typografie | `--ui-font`, `--ui-text-base`, `--ui-text-sm` | Systemschrift; Basis 1rem, Sekundärtext .9rem; Eingaben mindestens 16px |
| Radien | `--ui-radius`, `--ui-card-radius` | 10px für Bedienelemente, 14px für Karten |
| Abstände | `--ui-space-1/2/3/4/6` | 4/8/12/16/24px statt willkürlicher Einzelabstände |
| Größen | `--ui-form-width`, `--ui-hit` | Formulare bis 680px, Touch-Ziel mindestens 44px; schmale Breiten bleiben begrenzt |
