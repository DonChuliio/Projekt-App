# Dock

Persönliche Web-App mit Supabase-Anbindung. Produktiver Einstieg: https://donchuliio.github.io/Projekt-App/

- [UI-/UX-Review v1.122: alle 96 Einzelanforderungen und Testnachweise](docs/ui-review-v1.122-2026-12-30.md)
- [Imposter-Host-Link: Bedienung und Testnachweise v1.121](docs/imposter-host-issue-47-2026-12-29.md)
- [Aktueller Backlog und Status aller Issues](BACKLOG.md)
- [Umsetzung und Testnachweise für v1.120 vom 27.12.2026](docs/issues-14-28-40-44-45-46-2026-12-27.md)
- [Historischer Code-/Datenbankabgleich vom 26.12.2026](docs/code-backlog-audit-2026-12-26.md)
- [Einzelstatus mit Dateien und Tests als JSON](docs/issue-status.json)

Aktive lokale Tests: `node scripts/test.cjs`. Die archivierten Rotes-Sieb-Tests sind absichtlich ausgeschlossen. SQL-, Live-API- und physische Geräteprüfungen müssen separat und mit synthetischen Testdaten durchgeführt werden; ein lokaler Testlauf behauptet keine echte Push-Zustellung oder iPhone-Abnahme.

`database/` enthält historisch angewandte SQL-Skripte, keinen automatisch ausführbaren Neuinstallationslauf. Vorhandene Migrationen niemals blind erneut auf die Produktivdatenbank anwenden. Insbesondere Rotes Sieb ist entfernt; seine alten Erstellungsskripte dürfen es nicht wieder aktivieren.
