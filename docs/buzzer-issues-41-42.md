# Buzzer, v1.118

## Issue 41

Neue Kachel Spiele → Buzzer. In Dock Spielname, Spieleranzahl (2–30) und Namen einrichten, Gruppenlink teilen, nach Beitritt aller Spieler starten. „Selbst mitspielen“ öffnet dieselbe öffentliche Teilnehmeransicht für den Besitzer. Link kopieren, Rundenfreigabe, Spielende und Löschen stehen in Dock bereit; beendete Spiele behalten Punkte und erscheinen ausgegraut.

Die gemeinsame Datenbanklogik in `dock_buzzer` sperrt die Spielzeile während jeder Aktion. Die erste akzeptierte Buzzer-Anfrage belegt den aktiven Spieler. Rundennummer und Antwortversuch schützen gegen verspätete Anfragen und doppelte Wertung. Richtig gibt einen Punkt und startet die nächste Runde. Falsch sperrt diesen Spieler; sind alle gesperrt, startet die nächste Runde. Nur die aktive Identität sieht die Antwort-Piktogramme. Gespeicherte Browseridentität und erneute Namensauswahl verwenden denselben Spielerplatz. Die Namenswahl erfolgt auf Vertrauensbasis innerhalb der Gruppe, ohne Identitätskontrolle.

Supabase Realtime Broadcast über einen zufälligen Gruppentoken überträgt ausschließlich Invalidierungen. Danach wird der aktuelle Zustand über das tokengeprüfte RPC geladen. Keine Statusabfragen per Intervall. Der WebSocket-Heartbeat ist Verbindungskontrolle, kein Spiel-Polling. Nach Wiederverbindung wird der Zustand vollständig nachgeladen; bei Verbindungsverlust und fehlgeschlagener Synchronisierung ist Buzzern gesperrt. HTTP-Zeitlimit: 12 Sekunden. Realtime-Nachrichten selbst werden nicht als Spielzustand vertraut; sie können weder Punkte setzen noch Spieler aktivieren.

Private Tabellen mit RLS, keine direkten Rechte für `anon`/`authenticated`. Die vorhandenen Spiele verwenden ebenfalls geprüfte Funktionen im privaten Schema für öffentliche Gruppenlinks. Neue Owner-Funktionen prüfen `auth.uid()`, öffentliche Funktionen den unvorhersagbaren 64-stelligen Gruppentoken und die Spielerzugehörigkeit. Broadcast enthält keine Namen, Owner-IDs oder Spielgeheimnisse. Die zwei INFO-Advisories „RLS ohne Policies“ sind wegen bewusst fehlender Direktzugriffe auf private Tabellen beabsichtigt; die vorhandene Auth-Warnung zu kompromittierten Passwörtern besteht unabhängig weiter.

Tests bestanden:

- Echte Datenbanktransaktion: Lobby/Beitritt, erster/zweiter Buzzer, fremde Antwort, Sperren, alle falsch, alte Runde, doppelte Wertung, Wiedereinstieg, Spielende, fremde Verwaltung, anonyme Direktzugriffe und ungültiger Link. Vollständig zurückgerollt.
- Zwei reale Realtime-WebSocket-Verbindungen und öffentliche API-Aufrufe mit ausschließlich synthetischem Spiel: konkurrierende Buzzer, gemeinsamer aktiver Spieler, doppelte richtige Antwort nur einmal gewertet, falsche Antworten, Rundenwechsel, Wiederbeitritt. Testspiel mit Spielern anschließend vollständig gelöscht; null Testspiele bestätigt.
- Public-DOM-Test: Namensauswahl und Browserkennung, Verbindungsverlust, nur eigene Antwort-Controls, Runden-/Versuchsnummern und Ende. Bestehende automatisierte Tests ohne Fehler, Syntax- und Navigationstest bestanden.
- Real-Browser-Test vorbereitet, aber Chromium startet in dieser Umgebung nicht (Binary fehlt). Physische Mehrhandy-/iPhone-Prüfung bleibt offen. Keine gemessene End-to-End-Latenz zugesichert.

## Issue 42 – offen

Gemeinsame Buzzer-Basis ist vorhanden. Liederspiel und Spotify-Verbindung wurden nicht veröffentlicht: Der Nutzer hat bestätigt, dass noch keine Spotify-Developer-App/Client-ID existiert. Das normale Spotify-Premium-Konto reicht für OAuth-Integration und Wiedergabesteuerung nicht aus. Eine freigegebene Developer-App mit Redirect-Konfiguration und sicher hinterlegtem Client-Secret wird zuerst benötigt. Keine Tokens abgerufen oder gespeichert, keine Spotify-Wiedergabe gestartet. Manuelle Musiksteuerung wurde als Alternative angeboten, aber bislang nicht gewählt.

Die aktuelle offizielle Developer Policy schließt Spiele/Trivia aus: https://developer.spotify.com/personal/documentation/policy . Eine tatsächliche Freigabe und iPhone-Prüfung der Musiksteuerung dürfen daher nicht behauptet werden. Es gibt keine funktionslosen Spotify-Schaltflächen und keinen vermeintlich fertigen Liederspiel-Modus.
