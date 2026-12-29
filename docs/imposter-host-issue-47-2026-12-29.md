# Imposter: gemeinsamer Host-Link – v1.121, 29.12.2026

## Bedienung

In Dock unter **Spiele → Imposter → Host-Link teilen** den gemeinsamen Link aktivieren und kopieren. Alle eingeladenen Personen verwenden denselben Link. „Zum ersten Mal Host“ legt einen benannten persönlichen Bereich an; „Bereits Host gewesen“ öffnet den Bereich anhand des Namens. Der Browser merkt sich nur eine zufällige Host-Kennung pro Einladung. „Host wechseln“ entfernt diese lokale Zuordnung. Ohne lokale Speicherung funktioniert der Wiedereinstieg per Name weiterhin.

Der Host kann mehrere benannte Spiele anlegen, umbenennen, konfigurieren, starten, beenden und löschen. Spieler hinzufügen/entfernen und die Imposter-Anzahl werden wie bisher vor Spielstart eingestellt; nach dem Start sind die Namen fest. Die Spieleranzahl ergibt sich aus der Spielerliste und wird beim Start exakt geprüft. Jedes gestartete Spiel erhält einen eigenen Spielerlink. Zum Mitspielen öffnet auch der verwaltende Host diesen Spielerlink. Die wechselnde Rundenleitung ist davon unabhängig.

„Zurück“ führt zur übergeordneten Host-/Spielansicht. „Home“ im öffentlichen Host-Bereich führt direkt zu dessen eigener Spieleliste. Der Host-Zugang öffnet keine anderen Dock-Module. Innerhalb Dock bleibt Home das normale Dashboard. Abbrechen der Einrichtung löscht nur diesen Entwurf; Zurück erhält ihn. Belegungs-Reset betrifft wie bisher genau einen Spielernamen, erhält Zugang und Statistik und startet kein anderes Spiel neu. Der zusätzliche Gewichte-Reset wird nur bei blockiertem Rundenwechsel nach bewusster Bestätigung angeboten.

Link erneuern oder sperren benötigt eine Bestätigung in der App. Die alte Einladung kann danach auch mit einer gespeicherten Host-Kennung keine Verwaltung mehr ausführen. Bereiche und Spiele bleiben erhalten. Mit dem neuen gemeinsamen Link ist der Wiedereinstieg per Name möglich. Separate Spielerlinks bleiben beim Sperren der Host-Verwaltung gültig; Spiel beenden/deletieren deaktiviert weiterhin nur den jeweiligen Spielerlink.

## Architektur und Zugriffsgrenzen

- `js/games/admin-ui.js`: dieselbe Verwaltungsoberfläche für Dock und den öffentlichen Host-Einstieg. `admin.js` bindet die bestehende Authentifizierung ein; `host.js` verwendet ausschließlich die Einladung und die Host-Kennung. Die öffentliche Seite importiert keine Dock-Auth-Verwaltung.
- `host-portal.js`: Eigentümerfunktionen in Dock, abgesichert durch die bestehende Anmeldung. `host-session.js`: nur die einladungsbezogene Kennung im Browser; keine Änderung an Dock-Sitzungen. Veraltete Antworten nach Host-/Auth-Wechsel werden verworfen. Hintergrund-Einstieg lädt beim Sichtbarwerden nach.
- `dock_game.host_portals` und `dock_game.hosts`: private Tabellen mit RLS, ohne direkte Client-Tabellenrechte. Einladung und Host-Zuordnung werden bei jeder Aktion geprüft. Namensschlüssel normalisiert Rand-Leerraum und Groß-/Kleinschreibung; ein Unique-Constraint entscheidet parallele Registrierungen atomar.
- `dock_game.games.host_id` bezeichnet den persönlichen Verwaltungsbereich, während `dock_game.rounds.host_id` weiterhin die Rundenleitung bezeichnet. Die Verweise werden getrennt geprüft. Bestehende Dock-Spiele behalten eine leere Bereichszuordnung. Die private gemeinsame Verwaltung prüft Besitzer und Bereich zusammen; öffentliche Client-Rollen dürfen sie nicht direkt aufrufen.
- Die Verwaltung liefert keine Wörter/Hinweise oder Rollen der laufenden Runde. Nur bestätigte abgeschlossene Ergebnisse erscheinen in der Historie. Spielerlink und Spielerkennung erlauben keine Host-Verwaltung. Nicht erratbare Einladungs-/Spieler-/Host-Kennungen verwenden die vorhandene UUID-Erzeugung.
- Keine Kopie der Rundenlogik: bestehende Rundenleitung, gewichtete Auswahl (#46), Rollenprüfung, Wiederverbindung, Konfetti und Reaktionen werden weiterverwendet.

**Bewusstes Vertrauensmodell:** Einladung und Kenntnis eines Namens genügen zur Wiederübernahme seines Bereichs. Das ist keine Identitätsprüfung und kein Kontoschutz. Beide Einstiege und die Dock-Linkverwaltung erklären diese Eigenschaft. Es gibt keine öffentliche Host-Liste und keine PIN-/Passwortverwaltung.

## Prüfungen

| Prüfung | Ergebnis |
|---|---|
| Lokale aktive Tests | **52/52 bestanden**, einschließlich bisheriger Module und zweier neuer UI-/Sitzungssuiten |
| Host-Einstieg und Verwaltung als DOM-Test | Registrierung, Namenskonflikt, unbekannter Name, Wiederladen, zweites Gerät, mehrere Spiele, Umbenennen, Spieler/Start, getrennte Links, Zurück/Home, Abbrechen, Wechsel, Hintergrund, Speicherfehler und verspätete Antwort bestanden |
| Dock-Linkverwaltung als DOM-Test | Erst beim Aufklappen laden, Aktivieren, Kopieren, Erneuern/Sperren mit Abbruch/Bestätigung, Auth-Wechsel und Fehlerbehandlung bestanden |
| Echte SQL-Rollbacks | **7/7 bestanden**: `imposter-host.sql`, `imposter.sql`, `imposter-weighted.sql`, `imposter-summary.sql`, `imposter-teammates.sql`, `imposter-finish-delete.sql`, `game-effects.sql` |
| Echte parallele HTTP-Registrierung | **12 gleichzeitige Anfragen: genau ein Host**, übrige melden Namenskollision; normalisierter Wiedereinstieg liefert denselben Bereich |
| Echte API-Mehrhost-Prüfung | Zwei Einladungen, Hosts A/B, mehrere Spiele, fremde Aktionen verweigert, getrennte Spielerlinks, sechs Spieler/zwei Imposter, Wortschutz, Rundenrotation, Statistik, Belegungs-Reset, Beenden/Löschen bestanden |
| Testdatenbereinigung | API-Spiele entfernt; erste Fixture-Runde mit **0 Hosts / 0 Portalen / 0 synthetischen Auth-Datensätzen** bestätigt. Keine echten Benachrichtigungen oder Nutzerdokumente verwendet |
| Security Advisors | Keine neue Warnung. RLS-ohne-Policy-INFO für absichtlich private Tabellen; bestehende separate Leaked-Password-Protection-Warnung unverändert |
| Browser/iPhone | Lokaler Chromium-Lauf konnte nicht starten: das installierte Startskript verweist auf eine nicht verfügbare Binärdatei. DOM-Tests sind keine physische iPhone-Abnahme; tatsächliche Safari-/Mehrhandy-Bedienung wird nicht behauptet |

Der neue Bereichsverweis erforderte in einem bestehenden SQL-Test die explizite Qualifizierung von `rounds.host_id`; anschließend bestand die komplette gewichtete Auswahlprüfung erneut. Es wurde keine Spiellogik für diesen Test abgeschwächt.

## Technischer Abschluss und optionale Geräteprüfung

`database/imposter_host_portal.sql` ist auf Supabase angewandt. Die vorhandenen Daten und laufenden Runden wurden nicht migriert oder neu ausgewürfelt. Versionierte Einstiegspunkte laden v1.121.

Die Implementierung und alle im Issue geforderten Funktionsprüfungen sind technisch abgeschlossen. Beim erneuten Abschlusscheck besteht der unveränderte Code erneut in **52/52 lokalen Testsuiten**; GitHub und der lokale Stand stimmen überein. Die zuvor zusätzlich angesetzte persönliche iPhone-Abnahme ist keine noch fehlende Implementierung und wird nicht länger als Blockade für #47 geführt.

Eine physische Safari-/iPhone-/Mehrhandy-Probe wurde nicht durchgeführt. Sie bleibt eine empfohlene Nachkontrolle: Host-Link öffnen, private Tabs vermeiden, Host wechseln, Spielerlink teilen und gemeinsam eine Runde spielen. Daraus wird keine bestandene Geräteprüfung abgeleitet. Die frühere Offline-Blockade ist behoben.

| Abnahmepunkt aus #47 | Nachweis |
|---|---|
| Erstregistrierung und normalisierte Namenskollision, auch parallel | SQL-Rollback und echter API-Test mit zwölf konkurrierenden Anfragen; genau eine Registrierung |
| Wiedereinstieg per Name, Browserzustand und Gerätewechsel | SQL/API für dieselbe serverseitige Identität; DOM-Test für gespeicherte Kennung, Reload und getrennte Browserzustände |
| Unbekannter Name legt keinen Bereich an | SQL-, API- und DOM-Test |
| Mehrere benannte Spiele anlegen, bearbeiten, starten und löschen | Gemeinsamer Verwaltungs-DOM-Test, Host-DOM-Test und echte API-Prüfung |
| Parallele Hosts ohne gegenseitige Anzeige oder Überschreiben; Dock unabhängig | Scope-Prüfungen für alle Aktionen in SQL/API; Dock-Spiele separat |
| Separate Spielerlinks ohne Verwaltungsrechte und ohne laufende Rollen im Verwaltungsbereich | Negative SQL-/API-Prüfungen und eigener Wort-/Rollenabruf für sechs Teilnehmer |
| Reset/Löschen betrifft nur das ausgewählte Spiel und erhält Host-Zugang | API-Belegungsreset/erneuter Namenseinstieg; SQL-Gewichtereset ohne Statistikverlust; getrennte Löschprüfungen |
| Bestehende Spiellogik, Rotation und gewichtete Auswahl | Bestehende Imposter-/Gewichtungs-/Zusammenfassungs-/Mitspieler-/Ende-/Effekt-SQL-Suiten bestanden |
| Generischen Link sperren/erneuern ohne Spielverlust | SQL-Rollback und Dock-DOM-Test; alter Link verweigert, neuer Link stellt denselben Host wieder her |

Die synthetischen Testspiele und beide Fixture-Runden wurden vollständig bereinigt. Abschließende serverseitige Prüfung: **0 synthetische Auth-Datensätze, 0 Testportale, 0 Testhosts**. Die veröffentlichte Einstiegsseite wurde zusätzlich im Cloud-Browser geöffnet; beide Formulare und Zurück waren sichtbar bedienbar. Der danach unterbrochene zusätzliche Browserlauf wird nicht als vollständiger Durchspieltest gewertet.
