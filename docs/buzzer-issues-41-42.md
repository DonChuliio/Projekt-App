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

## Issue 42 – offen (Abgleich 26.12.2026)

Die Buzzer-Basis ist vorhanden, das Liederspiel und die Spotify-Verbindung sind nicht implementiert. Die frühere Aussage, es gebe noch keine Developer-App/Client-ID, ist überholt: Der Benutzer hat inzwischen eine App angelegt und eine Client-ID genannt. Das ist noch kein Nachweis einer besonderen Spotify-Freigabe oder einer funktionierenden OAuth-Verbindung.

Es fehlen OAuth-Callback/Verbindungsverwaltung, sichere serverseitige Tokenablage und Erneuerung, Playlist-/Geräteauswahl, Wiedergabesteuerung sowie der eigentliche Liederspiel-Ablauf. In Supabase sind aktuell weder eine Spotify-Edge-Function noch entsprechende öffentliche RPCs vorhanden. Ob ein Client-Secret in den Projekteinstellungen hinterlegt wurde, wurde nicht ausgelesen und wird nicht behauptet. Keine Tokens abgerufen, keine Musik geladen oder abgespielt.

Die im Issue dokumentierte Einschränkung der Spotify-Nutzungsbedingungen und die offene iPhone-Latenz-/Geräteabnahme bleiben zu klären. Die manuelle Musiksteuerung ist eine besprochene Alternative, aber keine bereits implementierte Lösung. #42 bleibt offen; die Liederspiel-Anteile von #44 und #45 hängen davon ab.
