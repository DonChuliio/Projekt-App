create or replace function public.imposter_status(p_token text) returns jsonb language sql security invoker set search_path='' as $$
 select case when s->>'state'='unavailable' then s else s||jsonb_build_object('effects_anchor',txid_current_snapshot()::text) end from (select dock_game.status(p_token) s) state;
$$;
create or replace function public.celebrity_status(p_token text) returns jsonb language sql security invoker set search_path='' as $$
 select case when s->>'state'='unavailable' then s else s||jsonb_build_object('effects_anchor',txid_current_snapshot()::text) end from (select dock_celebrity.status(p_token) s) state;
$$;
