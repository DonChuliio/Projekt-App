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
