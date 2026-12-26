-- Issue 44: transactionally confirmed personal successes. No role data in API payloads.
create schema dock_effects;
revoke all on schema dock_effects from public,anon,authenticated;
grant usage on schema dock_effects to anon,authenticated;
create table dock_effects.successes(
 id bigint generated always as identity primary key,
 kind text not null, game_id uuid not null, player_id uuid not null,
 event_key text not null, round_number integer not null,
 created_at timestamptz not null default clock_timestamp(),
 transaction_id bigint not null default txid_current(), valid boolean not null default true,
 unique(kind,game_id,player_id,event_key)
);
create index successes_recipient on dock_effects.successes(kind,game_id,player_id,id);
create table dock_effects.generations(kind text not null,game_id uuid not null,epoch uuid not null default gen_random_uuid(),primary key(kind,game_id));
alter table dock_effects.successes enable row level security;
alter table dock_effects.generations enable row level security;
revoke all on all tables in schema dock_effects from public,anon,authenticated;
revoke all on all sequences in schema dock_effects from public,anon,authenticated;

create function dock_effects.record_success() returns trigger language plpgsql security definer set search_path='' as $$
declare g dock_buzzer.games; n integer;begin
 if tg_table_schema='dock_game' then
  if old.winner is null and new.winner in('imposter','players') and new.phase='finished' then
   insert into dock_effects.successes(kind,game_id,player_id,event_key,round_number)
    select 'imposter',new.game_id,a.player_id,new.id::text,new.number
    from dock_game.roles a where a.round_id=new.id and a.player_id<>new.host_id
    and a.is_imposter=(new.winner='imposter') on conflict do nothing;
  end if;
 elsif tg_table_schema='dock_celebrity' then
  if old.position is null and new.position is not null then
   select r.number into n from dock_celebrity.rounds r join dock_celebrity.games g on g.id=r.game_id
    where r.id=new.round_id and g.current_round=r.id and g.state='active' and r.phase='guessing'
    -- User refinement: the final player may skip confetti on the immediate round change.
    and exists(select 1 from dock_celebrity.entries pending where pending.round_id=r.id and pending.position is null);
   if found then
    insert into dock_effects.successes(kind,game_id,player_id,event_key,round_number)
     select 'celebrity',r.game_id,new.player_id,new.round_id::text,n from dock_celebrity.rounds r where r.id=new.round_id on conflict do nothing;
   end if;
  end if;
 elsif tg_table_schema='dock_buzzer' and new.score=old.score+1 then
  select * into g from dock_buzzer.games where id=new.game_id and state='active' and active_player=new.id;
  if found then insert into dock_effects.successes(kind,game_id,player_id,event_key,round_number)
   values('buzzer',g.id,new.id,g.round::text||':'||g.attempt::text,g.round) on conflict do nothing;end if;
 end if;
 return new;
end $$;
revoke all on function dock_effects.record_success() from public,anon,authenticated;
create trigger personal_success after update of winner on dock_game.rounds for each row execute function dock_effects.record_success();
create trigger personal_success after update of position on dock_celebrity.entries for each row execute function dock_effects.record_success();
create trigger personal_success after update of score on dock_buzzer.players for each row execute function dock_effects.record_success();

-- Normal immediate round changes preserve the confirmed celebration. Resets/end invalidate it.
create function dock_effects.invalidate() returns trigger language plpgsql security definer set search_path='' as $$
declare k text;cancel boolean:=false;begin
 k=case tg_table_schema when 'dock_game' then 'imposter' when 'dock_celebrity' then 'celebrity' else 'buzzer' end;
 if tg_op='DELETE' then
  delete from dock_effects.successes where kind=k and game_id=old.id;
  delete from dock_effects.generations where kind=k and game_id=old.id;return old;
 end if;
 if new.state in('ended','draft','lobby') and new.state is distinct from old.state then cancel:=true;
 else
  case k
  when 'imposter' then
   if new.current_round is distinct from old.current_round then
    cancel:=not exists(select 1 from dock_game.rounds where id=old.current_round and winner is not null);
   end if;
  when 'celebrity' then
   if new.current_round is distinct from old.current_round then
    cancel:=not exists(select 1 from dock_celebrity.rounds r where r.id=old.current_round and r.phase='completed'
     and not exists(select 1 from dock_celebrity.entries e where e.round_id=r.id and e.position is null));
   end if;
  when 'buzzer' then
   if new.round is distinct from old.round then
    cancel:=not exists(select 1 from dock_effects.successes where kind=k and game_id=old.id and round_number=old.round and transaction_id=txid_current());
   end if;
  end case;
 end if;
 if cancel then
  update dock_effects.successes set valid=false where kind=k and game_id=old.id and valid;
  insert into dock_effects.generations(kind,game_id) values(k,old.id)
   on conflict(kind,game_id) do update set epoch=gen_random_uuid();
 end if;return new;
end $$;
revoke all on function dock_effects.invalidate() from public,anon,authenticated;
create trigger success_lifecycle after update or delete on dock_game.games for each row execute function dock_effects.invalidate();
create trigger success_lifecycle after update or delete on dock_celebrity.games for each row execute function dock_effects.invalidate();
create trigger success_lifecycle after update or delete on dock_buzzer.games for each row execute function dock_effects.invalidate();

create function dock_effects.read_success(p_kind text,p_token text,p_identity text,p_after bigint) returns jsonb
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
 -- A null cursor establishes a baseline: reload/rejoin never replays old celebrations.
 select coalesce(jsonb_agg(jsonb_build_object('id',id::text) order by id),'[]') into events
 from dock_effects.successes where kind=p_kind and game_id=gid and player_id=pid and valid
  and p_after is not null and id>p_after and round_number between num-1 and num
  and created_at>=clock_timestamp()-interval '10 seconds';
 return jsonb_build_object('cursor',last_id::text,'epoch',coalesce(epoch,'initial'),'events',events);
end $$;
revoke all on function dock_effects.read_success(text,text,text,bigint) from public,anon,authenticated;
grant execute on function dock_effects.read_success(text,text,text,bigint) to anon,authenticated;
create function public.game_success(p_kind text,p_token text,p_identity text,p_after bigint default null) returns jsonb
language sql security invoker set search_path='' as $$select dock_effects.read_success(p_kind,p_token,p_identity,p_after);$$;
revoke all on function public.game_success(text,text,text,bigint) from public,anon,authenticated;
grant execute on function public.game_success(text,text,text,bigint) to anon,authenticated;
