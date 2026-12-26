# Code, Backlog und Issues – Abgleich 26.12.2026

## Gesicherter Ausgangspunkt

GitHub `main` stand auf `9afaf3604ca4883e9655aafbb913a616f7ec5a77` (v1.118). Nur ein Branch, keine Pull Requests. Die wiederhergestellte Arbeitskopie war ein Archiv ohne eigene Git-Metadaten. Ihre Dateien wurden anhand der tatsächlichen GitHub-Blob-/Tree-SHAs verglichen und der identische Ausgangscommit als verifizierter flacher Checkout wiederhergestellt. Es gab 33 abweichende/neue Dateien, keine gegenüber main fehlenden Dateien: die bislang nicht veröffentlichten #44/#45-Änderungen samt Tests und SQL-Nachweisen sowie zwei reine Unicode-Quelldownloads.

Die Unicode-Quelldownloads wurden aus dem Projektverzeichnis in separate Eingabedateien verschoben; der lokale Datenbestand, die Unicode-Lizenz und ein reproduzierbarer Generator bleiben im Repository. Keine Testkonten, Testtokens oder privilegierten Schlüssel werden committed. Die alte lokale Testfixture-Datei wurde entfernt; Supabase bestätigte null zurückgebliebene synthetische Testspiele. Andere begonnene Faktenhilfe-/Spotify-/Arbeitszeit-Dateien wurden nicht gefunden. Es gibt keinen versteckten fertigen Stand dieser Features.

## Code-/Datenbankabweichungen

- #43: Supabase-Historie enthält `retire_red_sieve_issue_43` und `purge_red_sieve_authorized_issue_43` vom 11.12.2026; Schema und öffentliche Spiel-API sind bereits entfernt. Menü, Bootstrap, JS-Dateien und aktive Tests waren in main noch vorhanden. Diese Frontend-Reste sind jetzt entfernt, der frühere Link zeigt eine statische Hinweisseite ohne Skript/API-Aufruf. Alte SQL-/HTTP-Tests liegen explizit im Archiv. Die bereits angewandten Stilllegungen wurden aus der Migrationshistorie als Nachweis aufgenommen, **nicht erneut ausgeführt**. Es wurden bei diesem Abgleich keine historischen Spiele gelöscht.
- #44/#45: bestehende private Erfolgs-/Reaktionslogik war bereits in Supabase; die lokale UI-/Overlay-/Realtime-Einbindung fehlte auf GitHub. Dieser Stand wird jetzt nachvollziehbar gesichert. Native Unicode-16-Daten: 3781 Sequenzen, neun Kategorien, rund 39 KB lazy geladenes Datenmodul; vollständige Hauttöne/ZWJ, mitgelieferte Unicode-Lizenz. Eigener begrenzter Picker, keine externe Grafik-/Emoji-API. Overlay blockiert keine Bedienelemente. Rotes Sieb ist ausdrücklich nicht angebunden. Liederspiel fehlt noch.
- Namens-Reset widerruft auch den bisherigen Reaktionskanal und alte persönliche Erfolgsereignisse. Die bereits vorhandene Migration `revoke_reset_player_effect_identity` bleibt dokumentiert. Keine zweite parallele Datenbank-/Ereignisverwaltung angelegt.
- #42: die alte Dokumentation „keine Developer-App/Client-ID“ wurde berichtigt. Der Benutzer hat inzwischen eine App/Client-ID genannt. In der produktiven Funktionsliste existieren nur Bring-Export, Bring-Seite, Push und der stillgelegte Food-Search-Endpunkt; keine Spotify-Function und keine Spotify-RPC. Ein hinterlegtes Secret oder eine besondere Freigabe wurde nicht geprüft oder behauptet.
- #33: die früher in einem Bericht erwähnten unveröffentlichten Faktenhilfe-Dateien sind im aktuellen Bestand nicht vorhanden. Fragezeichen-UI und Wissensproxy fehlen. Der Backlog sagt ausdrücklich offen.
- #34: Imposter nutzt localStorage, Promi-Raten sessionStorage und lokale Notizen. Belegte Namen bleiben gesperrt. Kein fertiger browserübergreifender Wiedereinstieg und keine serverseitige Notizwiederherstellung.
- #7: eigene Stylesheets einzelner Module sind vorhanden, `style.css` bleibt jedoch 1755 Zeilen groß. Der pauschale alte Schließstatus war für eine vollständige CSS-Zerlegung nicht belastbar; Issue wird wieder geöffnet.

## Tests dieses Abgleichs

`node scripts/test.cjs`: **46/46 aktive Testsuiten bestanden**. Der Bestand hatte vor Entfernung der drei Rotes-Sieb-Mocktests 48 bestandene Suiten; ein neuer Stilllegungstest ergibt jetzt 46. Tests für archivierte Funktionalität werden nicht als aktive Funktionsnachweise gezählt. Syntaxprüfung geänderter JavaScript-Einstiegspunkte und Diff-Prüfung gehören zum Abschluss.

Alle sieben nachfolgenden SQL-Prüfungen wurden im echten Supabase-Projekt durchgeführt und ihre ausschließlich synthetischen Änderungen anschließend per Rollback entfernt:

| Test | Ergebnis |
|---|---|
| `tests/game-effects.sql` | Bestanden, Rollback |
| `tests/buzzer.sql` | Bestanden, Rollback |
| `tests/imposter.sql` | Bestanden, Rollback |
| `tests/celebrity.sql` | Bestanden, Rollback |
| `tests/recipe-nutrition-manual.sql` | Bestanden, Rollback |
| `tests/reminder-archive.sql` | Bestanden, Rollback |
| `tests/routine-grid-storage.sql` | Bestanden, Rollback |

Der Effekt-Test prüft alte Rundengewinner mit einem/zwei Impostern und beiden Gewinnergruppen, Host-/Verliererausschluss, sofortigen Rundenwechsel, Deduplizierung, Reload-Baseline, Promi-Platzierungen und erlaubte Letzter-Spieler-Ausnahme, Buzzer-Richtig/Falsch sowie neue private Mailbox nach Namens-Reset. Die übrigen Prüfungen decken bestehende Spiele, Rezeptbibliothek/Portionen, Archiv-/Zugriffsregeln und Routinen-Daten ab. Keine tatsächlichen Pushs oder Musik gestartet. Keine neuen Storage-Testkonten angelegt; frühere Zwei-Konten-Storage-Ergebnisse bleiben historischer Nachweis und werden nicht als heute erneut ausgeführt dargestellt.

## Grenzen und ehrlicher Abnahmestand

- Kein physisches iPhone/PWA, keine echte WhatsApp-/Mehrhandy- oder Push→Geräteanzeige-Abnahme in diesem Durchgang.
- Der API-/Realtime-Reaktionstest vom 11.12.2026 belegte gezielte Zustellung, Fremd-/Selbst-/Ungültig-Abweisung, Spam-Schutz und Wiederverbindung für Imposter, Promi-Raten und Buzzer. Das ist historischer Mehrclient-Nachweis, kein heutiger Handynachweis.
- Der HTTP-Konfetti-Timinglauf vom 11.12.2026 war **nicht vollständig erfolgreich**: Timeout bzw. abgefragtes Ereignis außerhalb der bewusst kurzen 10-Sekunden-Grenze. SQL-/DOM-Erfolg ersetzt diese Latenzprüfung nicht. #44 bleibt mit diesem Prüfpunkt und dem fehlenden Liederspiel offen. Alte Effekte werden absichtlich nicht verspätet nachgespielt.
- #37 ist eine persönliche Test-Erinnerung; keine Kästchen ohne echten eigenen Durchlauf abgehakt.
- Bekannte Supabase-Auth-Warnung zu deaktivierter Leaked Password Protection bleibt separat offen: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection . Kein kostenpflichtiges Upgrade oder Auth-Umbau durchgeführt. Acht INFO-Meldungen betreffen absichtlich private RLS-Tabellen ohne direkte Client-Policies; kein Freigeben dieser Tabellen zur Beseitigung der INFOs.
- Food-Search-Edge-Function liefert bewusst 410; alte private Cachetabellen werden erhalten und nicht wieder als aktive Nährwertsuche angebunden. Keine unaufgeforderte Bereinigung fremder/realer Daten.

## Verbindlicher Backlog

Alle 45 Issues besitzen einen aktuellen Status mit konkreten Dateien/Tests bzw. ausdrücklich fehlenden Bausteinen. Historische Anforderungen bleiben im Issue erhalten; ein neuer oberer Statusblock benennt die heute gültigen späteren Nutzerentscheidungen. Die Fälle #12, #38, #39 und #43 sind funktional abgeschlossen; #7 wird wieder geöffnet. Alle übrigen Schließ-/Offenstände bleiben bestehen. 30 geschlossen, 15 offen. Eine offene Geräteabnahme wird nicht als fehlender kompletter Neuaufbau geführt; fehlende Implementierung bleibt dagegen ausdrücklich offen/teilweise/blockiert.

Siehe [BACKLOG.md](../BACKLOG.md) und [strukturierte Einzelbelege](issue-status.json). GitHub-Issue-Texte werden auf denselben Commit/Stand abgeglichen. Der Git-Commit ist die nachprüfbare Codequelle; eine Pages-Veröffentlichung wird separat kontrolliert.
