create function dock_game.blocked(p_token text) returns boolean language sql stable security definer set search_path='' as $$select selection_blocked from dock_game.games where share_token=p_token and state='active';$$;
revoke all on function dock_game.blocked(text) from public;
grant execute on function dock_game.blocked(text) to anon,authenticated;
create or replace function public.imposter_status(p_token text) returns jsonb language sql security invoker set search_path='' as $$
 select case when s->>'state'='unavailable' then s else s||jsonb_build_object('effects_anchor',txid_current_snapshot()::text,'selection_blocked',coalesce(dock_game.blocked(p_token),false)) end from(select dock_game.status(p_token)s)x;
$$;
