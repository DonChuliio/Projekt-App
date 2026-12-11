-- Shared capability-based engine. Private tables, sanitized state RPC, no player secrets in broadcasts.
create schema dock_buzzer;
revoke all on schema dock_buzzer from public,anon,authenticated;
grant usage on schema dock_buzzer to anon,authenticated;
create table dock_buzzer.games(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references auth.users on delete cascade,
 token text not null unique default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
 name text not null check(length(btrim(name)) between 1 and 100),
 state text not null default 'lobby' check(state in('lobby','active','ended')),
 round integer not null default 1,attempt integer not null default 1,active_player uuid,
 revision bigint not null default 0,created_at timestamptz not null default now()
);
create table dock_buzzer.players(
 id uuid primary key default gen_random_uuid(),game_id uuid not null references dock_buzzer.games on delete cascade,
 name text not null check(length(btrim(name)) between 1 and 80),joined boolean not null default false,
 blocked boolean not null default false,score integer not null default 0 check(score>=0),
 unique(game_id,name)
);
create index buzzer_games_owner on dock_buzzer.games(owner_id);
create index buzzer_players_game on dock_buzzer.players(game_id);
alter table dock_buzzer.games enable row level security;
alter table dock_buzzer.players enable row level security;
revoke all on dock_buzzer.games,dock_buzzer.players from public,anon,authenticated;
create function dock_buzzer.snapshot(g dock_buzzer.games) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',g.id,'name',g.name,'state',g.state,'round',g.round,'attempt',g.attempt,'revision',g.revision,'active_player',g.active_player,
 'players',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'joined',p.joined,'blocked',p.blocked,'score',p.score) order by p.score desc,p.name,p.id) from dock_buzzer.players p where p.game_id=g.id),'[]'));
$$;
revoke all on function dock_buzzer.snapshot(dock_buzzer.games) from public,anon,authenticated;
create function dock_buzzer.manage(action text,gid uuid,params jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare g dock_buzzer.games;names jsonb;n text;begin
 if auth.uid() is null then raise exception 'Bitte anmelden.';end if;
 if action='list' then return coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'state',state) order by created_at desc) from dock_buzzer.games where owner_id=auth.uid()),'[]');end if;
 if action='create' then
  names:=params->'names';
  if jsonb_typeof(names) is distinct from 'array' or jsonb_array_length(names) not between 2 and 30 then raise exception 'Bitte 2 bis 30 Spielernamen eingeben.';end if;
  insert into dock_buzzer.games(owner_id,name) values(auth.uid(),btrim(params->>'name')) returning * into g;
  for n in select jsonb_array_elements_text(names) loop insert into dock_buzzer.players(game_id,name) values(g.id,btrim(n));end loop;
 else
  select * into g from dock_buzzer.games where id=gid and owner_id=auth.uid() for update;
  if not found then raise exception 'Spiel nicht verfügbar.';end if;
  if action='start' then
   if g.state<>'lobby' or exists(select 1 from dock_buzzer.players where game_id=g.id and not joined) then raise exception 'Alle Spieler müssen zuerst beitreten.';end if;
   update dock_buzzer.games set state='active',revision=revision+1 where id=g.id returning * into g;
  elsif action='release' then
   if g.state<>'active' or g.round is distinct from (params->>'round')::int or g.attempt is distinct from (params->>'attempt')::int then raise exception 'Runde wurde bereits geändert.';end if;
   update dock_buzzer.players set blocked=false where game_id=g.id;
   update dock_buzzer.games set round=round+1,attempt=attempt+1,active_player=null,revision=revision+1 where id=g.id returning * into g;
  elsif action='end' then
   update dock_buzzer.games set state='ended',active_player=null,revision=revision+1 where id=g.id returning * into g;
  elsif action='delete' then
   perform realtime.send('{}'::jsonb,'changed','dock-buzzer:'||g.token,false);
   delete from dock_buzzer.games where id=g.id;return '{}';
  elsif action<>'view' then raise exception 'Unbekannte Aktion.';
  end if;
 end if;
 if action<>'view' then perform realtime.send('{}'::jsonb,'changed','dock-buzzer:'||g.token,false);end if;
 return dock_buzzer.snapshot(g)||jsonb_build_object('token',g.token);
end $$;
revoke all on function dock_buzzer.manage(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function dock_buzzer.manage(text,uuid,jsonb) to authenticated;
create function public.buzzer_manage(p_action text,p_game uuid default null,p_data jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select dock_buzzer.manage(p_action,p_game,p_data);$$;
revoke all on function public.buzzer_manage(text,uuid,jsonb) from public,anon;
grant execute on function public.buzzer_manage(text,uuid,jsonb) to authenticated;
create function dock_buzzer.play(token text,action text,pid uuid,round_number int,attempt_number int) returns jsonb language plpgsql security definer set search_path='' as $$
declare g dock_buzzer.games;p dock_buzzer.players;changed boolean:=false;begin
 if token is null or token !~ '^[a-f0-9]{64}$' then raise exception 'Ungültiger Link.';end if;
 select * into g from dock_buzzer.games where games.token=play.token for update;
 if not found then raise exception 'Spiel nicht mehr verfügbar.';end if;
 if action='status' then return dock_buzzer.snapshot(g);end if;
 if g.state='ended' then raise exception 'Spiel ist beendet.';end if;
 select * into p from dock_buzzer.players where game_id=g.id and id=pid;
 if not found then raise exception 'Bitte deinen Namen auswählen.';end if;
 if action='join' then
  if not p.joined then update dock_buzzer.players set joined=true where id=p.id;changed:=true;end if;
 else
  if not p.joined or g.state<>'active' then raise exception 'Spiel noch nicht gestartet.';end if;
  -- Both round and attempt are mandatory. Replayed wins cannot award a second point.
  if g.round is distinct from round_number or g.attempt is distinct from attempt_number then return dock_buzzer.snapshot(g);end if;
  if action='buzz' then
   if g.active_player is null and not p.blocked then update dock_buzzer.games set active_player=p.id where id=g.id;changed:=true;end if;
  elsif action in('correct','wrong') then
   if g.active_player is distinct from p.id then return dock_buzzer.snapshot(g);end if;
   if action='correct' then
    update dock_buzzer.players set score=score+1 where id=p.id;
    update dock_buzzer.players set blocked=false where game_id=g.id;
    update dock_buzzer.games set round=round+1 where id=g.id;
   else
    update dock_buzzer.players set blocked=true where id=p.id;
    if not exists(select 1 from dock_buzzer.players where game_id=g.id and not blocked) then
     update dock_buzzer.players set blocked=false where game_id=g.id;
     update dock_buzzer.games set round=round+1 where id=g.id;
    end if;
   end if;
   update dock_buzzer.games set active_player=null,attempt=attempt+1 where id=g.id;changed:=true;
  else raise exception 'Unbekannte Aktion.';end if;
 end if;
 if changed then
  update dock_buzzer.games set revision=revision+1 where id=g.id returning * into g;
  perform realtime.send('{}'::jsonb,'changed','dock-buzzer:'||g.token,false);
 end if;
 return dock_buzzer.snapshot(g);
end $$;
revoke all on function dock_buzzer.play(text,text,uuid,int,int) from public,anon,authenticated;
grant execute on function dock_buzzer.play(text,text,uuid,int,int) to anon,authenticated;
create function public.buzzer_play(p_token text,p_action text default 'status',p_player uuid default null,p_round int default null,p_attempt int default null) returns jsonb language sql security invoker set search_path='' as $$select dock_buzzer.play(p_token,p_action,p_player,p_round,p_attempt);$$;
revoke all on function public.buzzer_play(text,text,uuid,int,int) from public;
grant execute on function public.buzzer_play(text,text,uuid,int,int) to anon,authenticated;
