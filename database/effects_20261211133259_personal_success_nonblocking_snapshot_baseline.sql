drop function public.game_success(text,text,text,bigint);
drop function dock_effects.read_success(text,text,text,bigint);
create or replace function dock_effects.read_success(p_kind text,p_token text,p_identity text,p_after bigint,p_anchor text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare gid uuid;pid uuid;num integer;last_id bigint;epoch text;events jsonb;begin
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' or p_after<0 then return null;end if;
 if p_kind='imposter' then
  select g.id,s.player_id,r.number into gid,pid,num from dock_game.games g
   join dock_game.sessions s on s.game_id=g.id join dock_game.rounds r on r.id=g.current_round
   where g.share_token=p_token and g.state='active' and s.secret=p_identity;
 elsif p_kind='celebrity' then
  select g.id,c.player_id,r.number into gid,pid,num from dock_celebrity.games g
   join dock_celebrity.rounds r on r.id=g.current_round join dock_celebrity.claims c on c.round_id=r.id
   where g.share_token=p_token and g.state='active' and c.secret=p_identity;
 elsif p_kind='buzzer' then
  select g.id,p.id,g.round into gid,pid,num from dock_buzzer.games g join dock_buzzer.players p on p.game_id=g.id
   where g.token=p_token and g.state in('lobby','active') and p.id::text=p_identity and p.joined;
 else return null;end if;
 if gid is null then return null;end if;
 select coalesce(max(id),0) into last_id from dock_effects.successes where kind=p_kind and game_id=gid and player_id=pid;
 select e.epoch::text into epoch from dock_effects.generations e where kind=p_kind and game_id=gid;
 -- The initial status snapshot distinguishes historical wins from commits while the first read is in flight.
 select coalesce(jsonb_agg(jsonb_build_object('id',id::text) order by id),'[]') into events
 from dock_effects.successes where kind=p_kind and game_id=gid and player_id=pid and valid
  and ((p_after is not null and id>p_after) or
   (p_after is null and p_anchor is not null and not txid_visible_in_snapshot(transaction_id,p_anchor::txid_snapshot)))
  and round_number between num-1 and num
  and created_at>=clock_timestamp()-interval '10 seconds';
 return jsonb_build_object('cursor',last_id::text,'epoch',coalesce(epoch,'initial'),'events',events);
end $$;
revoke all on function dock_effects.read_success(text,text,text,bigint,text) from public,anon,authenticated;
grant execute on function dock_effects.read_success(text,text,text,bigint,text) to anon,authenticated;
create or replace function public.game_success(p_kind text,p_token text,p_identity text,p_after bigint default null,p_anchor text default null) returns jsonb
language sql security invoker set search_path='' as $$select dock_effects.read_success(p_kind,p_token,p_identity,p_after,p_anchor);$$;
revoke all on function public.game_success(text,text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.game_success(text,text,text,bigint,text) to anon,authenticated;

-- Read-only snapshot fences avoid delaying the game while effects initialize.
create or replace function public.imposter_status(p_token text) returns jsonb language sql security invoker set search_path='' as $$
 select dock_game.status(p_token)||jsonb_build_object('effects_anchor',txid_current_snapshot()::text);
$$;
create or replace function public.celebrity_status(p_token text) returns jsonb language sql security invoker set search_path='' as $$
 select dock_celebrity.status(p_token)||jsonb_build_object('effects_anchor',txid_current_snapshot()::text);
$$;
create or replace function dock_buzzer.snapshot(g dock_buzzer.games) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('effects_anchor',txid_current_snapshot()::text,'id',g.id,'name',g.name,'state',g.state,'round',g.round,'attempt',g.attempt,'revision',g.revision,'active_player',g.active_player,
 'players',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'joined',p.joined,'blocked',p.blocked,'score',p.score) order by p.score desc,p.name,p.id) from dock_buzzer.players p where p.game_id=g.id),'[]'));
$$;

NOTIFY pgrst, 'reload schema';
