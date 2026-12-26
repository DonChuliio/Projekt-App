-- Issue 43: user explicitly authorized deleting the former game's historical data.
-- Run after retire_red_sieve.sql. No CASCADE: unexpected external dependencies abort.
DROP TABLE IF EXISTS dock_sieve.receipts, dock_sieve.claims, dock_sieve.deck,
  dock_sieve.turns, dock_sieve.words, dock_sieve.categories,
  dock_sieve.players, dock_sieve.games;
DROP SCHEMA IF EXISTS dock_sieve;
NOTIFY pgrst, 'reload schema';
