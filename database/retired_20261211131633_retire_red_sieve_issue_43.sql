-- Issue 43: retire the game engine and API, preserve historical rows.
-- Run after red_sieve*.sql on existing installations; never reapply those legacy scripts.
-- Deliberately no CASCADE, no table/schema drops and no data deletion.
-- Apply transactionally. Unexpected dependencies abort the change.
DROP FUNCTION IF EXISTS
  public.sieve_manage(text,uuid,jsonb),
  public.sieve_status(text),
  public.sieve_claim(text,uuid,text),
  public.sieve_player(text,text),
  public.sieve_word(text,text,uuid,integer),
  public.sieve_action(text,text,uuid,text,jsonb);

DROP FUNCTION IF EXISTS
  dock_sieve.manage(text,uuid,jsonb),
  dock_sieve.status(text),
  dock_sieve.claim(text,uuid,text),
  dock_sieve.player(text,text),
  dock_sieve.word(text,text,uuid,integer),
  dock_sieve.action(text,text,uuid,text,jsonb),
  dock_sieve.begin_category(uuid,integer),
  dock_sieve.finish_category(uuid),
  dock_sieve.next_turn(uuid,text);

REVOKE ALL ON SCHEMA dock_sieve FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA dock_sieve FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA dock_sieve FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA dock_sieve FROM PUBLIC, anon, authenticated;
COMMENT ON SCHEMA dock_sieve IS 'Retired in Dock v1.119 (issue 43). Historical data only; no game engine or client access.';
NOTIFY pgrst, 'reload schema';
