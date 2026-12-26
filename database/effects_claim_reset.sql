-- A reset name allocation revokes the previous browser's reaction mailbox too.
create function dock_effects.forget_identity() returns trigger language plpgsql security definer set search_path='' as $$
declare k text;gid uuid;begin
 if tg_table_schema='dock_game' then k='imposter';gid=old.game_id;
 else
  k='celebrity';select r.game_id into gid from dock_celebrity.rounds r join dock_celebrity.games g on g.current_round=r.id where r.id=old.round_id;
 end if;
 if gid is not null then
  update dock_effects.inboxes set inbox=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),last_sent=null where kind=k and game_id=gid and player_id=old.player_id;
  update dock_effects.successes set valid=false where kind=k and game_id=gid and player_id=old.player_id and valid;
 end if;return old;
end $$;
revoke all on function dock_effects.forget_identity() from public,anon,authenticated;
create trigger revoke_effect_identity after delete on dock_game.sessions for each row execute function dock_effects.forget_identity();
create trigger revoke_effect_identity after delete on dock_celebrity.claims for each row execute function dock_effects.forget_identity();
