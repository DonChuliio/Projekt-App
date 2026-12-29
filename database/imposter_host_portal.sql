-- #47: a revocable shared invitation, private named host areas and the existing game engine.
-- No account is created for guests. Name recovery is intentionally trust based.
create table dock_game.host_portals(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null unique references auth.users(id) on delete cascade,
 token text unique,
 created_at timestamptz not null default now()
);
create table dock_game.hosts(
 id uuid primary key default gen_random_uuid(),
 portal_id uuid not null references dock_game.host_portals(id) on delete cascade,
 name text not null check(length(name) between 1 and 100),
 name_key text not null check(name_key=lower(name)),
 secret text not null unique default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
 created_at timestamptz not null default now(),
 unique(portal_id,name_key)
);
alter table dock_game.host_portals enable row level security;
alter table dock_game.hosts enable row level security;
revoke all on dock_game.host_portals,dock_game.hosts from public,anon,authenticated;
alter table dock_game.games add column host_id uuid references dock_game.hosts(id);
create index games_host_idx on dock_game.games(host_id);
-- Existing Dock-owned games remain host_id NULL and are excluded from guest management.
CREATE OR REPLACE FUNCTION dock_game.manage_scoped(p_owner uuid, p_host uuid, p_action text, p_game uuid, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare g dock_game.games; r dock_game.rounds; pid uuid; participant_name text; n integer;begin
 if p_owner is null then raise exception 'Spiel nicht verfügbar';end if;
 if p_action='list' then return coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'state',state) order by created_at desc) from dock_game.games where owner_id=p_owner and host_id is not distinct from p_host),'[]');end if;
 if p_action='create' then insert into dock_game.games(owner_id,host_id,name) values(p_owner,p_host,trim(p_data->>'name')) returning * into g;return jsonb_build_object('id',g.id);end if;
 select * into g from dock_game.games where id=p_game and owner_id=p_owner and host_id is not distinct from p_host for update;
 if not found then raise exception 'Spiel nicht verfügbar';end if;
 if p_action='view' then
  select * into r from dock_game.rounds where id=g.current_round;
  return jsonb_build_object('game',jsonb_build_object('id',g.id,'name',g.name,'state',g.state,'token',case when g.state='active' then g.share_token else null end,'imposters',g.imposters,'expected_players',g.expected_players,'reveal_imposters',g.reveal_imposters),
   'players',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'claimed',exists(select 1 from dock_game.sessions s where s.game_id=g.id and s.player_id=p.id),'active',p.active) order by p.created_at) from dock_game.players p where p.game_id=g.id),'[]'),
   'round',case when r.id is null then null else jsonb_build_object('id',r.id,'number',r.number,'host_id',r.host_id,'phase',r.phase,'winner',r.winner,'closed',r.closed) end,
   'history',coalesce((select jsonb_agg(jsonb_build_object('number',x.number,'host',h.name,'winner',x.winner,'phase',x.phase,'imposters',coalesce((select jsonb_agg(p.name order by p.name) from dock_game.roles a join dock_game.players p on p.id=a.player_id where a.round_id=x.id and a.is_imposter),'[]')) order by x.number) from dock_game.rounds x join dock_game.players h on h.id=x.host_id where x.game_id=g.id and x.phase='finished' and x.winner is not null),'[]'),
   'stats',coalesce((select jsonb_agg(jsonb_build_object('name',p.name,'wins',(select count(*) from dock_game.roles a join dock_game.rounds x on x.id=a.round_id where a.player_id=p.id and x.game_id=g.id and x.winner is not null and ((x.winner='imposter' and a.is_imposter) or (x.winner='players' and not a.is_imposter))),'played',(select count(*) from dock_game.roles a join dock_game.rounds x on x.id=a.round_id where a.player_id=p.id and x.game_id=g.id and x.winner is not null)) order by p.created_at) from dock_game.players p where p.game_id=g.id),'[]'));
 elsif p_action='rename' then
  update dock_game.games set name=trim(p_data->>'name') where id=g.id;
 elsif p_action in('player','delete_player') then
  if g.state<>'draft' then raise exception 'Spielerliste ist nach Spielstart gesperrt';end if;
  pid=nullif(p_data->>'id','')::uuid;participant_name=trim(p_data->>'name');
  if p_action='delete_player' then update dock_game.players set active=false where id=pid and game_id=g.id and active;if not found then raise exception 'Spieler nicht verfügbar';end if;
  elsif pid is null then if (select count(*) from dock_game.players where game_id=g.id and active)>=100 then raise exception 'Maximal 100 Spieler';end if;insert into dock_game.players(game_id,name) values(g.id,participant_name);
  else update dock_game.players set name=participant_name where id=pid and game_id=g.id and active;if not found then raise exception 'Spieler nicht verfügbar';end if;end if;
 elsif p_action='configure' then
  if g.state<>'draft' then raise exception 'Konfiguration nur vor Spielstart';end if;
  update dock_game.games set imposters=(p_data->>'imposters')::integer,expected_players=(p_data->>'expected_players')::integer,reveal_imposters=coalesce((p_data->>'reveal_imposters')::boolean,g.reveal_imposters) where id=g.id;
 elsif p_action='start' then
  if g.state<>'draft' then raise exception 'Spiel bereits gestartet oder beendet';end if;
  select count(*) into n from dock_game.players where game_id=g.id and active;
  if n<=g.imposters+1 or (g.expected_players is not null and g.expected_players<>n) then raise exception 'Spielerzahl und Imposter-Anzahl prüfen';end if;
  update dock_game.games set state='active',share_token=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','') where id=g.id;
  perform dock_game.new_round(g.id);
 elsif p_action='end' then
  if g.state<>'active' then raise exception 'Spiel nicht aktiv';end if;
  update dock_game.games set state='ended',ended_at=now() where id=g.id;
  update dock_game.rounds set closed=true,phase='finished' where id=g.current_round;
 elsif p_action='delete' then
  delete from dock_game.sessions where game_id=g.id;
  delete from dock_game.rounds where game_id=g.id;
  delete from dock_game.games where id=g.id;
 elsif p_action='reset' then
  if g.state<>'active' then raise exception 'Spiel nicht aktiv';end if;
  if not exists(select 1 from dock_game.players where game_id=g.id and id=(p_data->>'id')::uuid and active) then raise exception 'Spieler nicht verfügbar';end if;
  delete from dock_game.sessions where game_id=g.id and player_id=(p_data->>'id')::uuid;
 else raise exception 'Unbekannte Aktion';end if;
 return jsonb_build_object('ok',true);
end $function$
;
revoke all on function dock_game.manage_scoped(uuid,uuid,text,uuid,jsonb) from public,anon,authenticated;

create or replace function dock_game.manage(p_action text,p_game uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$begin
 if auth.uid() is null then raise exception 'Bitte anmelden';end if;
 return dock_game.manage_scoped(auth.uid(),null,p_action,p_game,p_data);
end $$;

create function dock_game.weights_scoped(p_owner uuid,p_host uuid,gid uuid,reset_weights boolean) returns jsonb
language plpgsql security definer set search_path='' as $$declare g dock_game.games;begin
 select * into g from dock_game.games where id=gid and owner_id=p_owner and host_id is not distinct from p_host for update;
 if not found then raise exception 'Spiel nicht verfügbar';end if;
 if reset_weights then
  if not g.selection_blocked or g.state<>'active' then raise exception 'Kein blockierter Rundenwechsel';end if;
  update dock_game.players set penalty=0 where game_id=gid;
  perform dock_game.new_round(gid);g.selection_blocked=false;
 end if;
 return jsonb_build_object('blocked',g.selection_blocked);
end $$;
revoke all on function dock_game.weights_scoped(uuid,uuid,uuid,boolean) from public,anon,authenticated;
create or replace function dock_game.weights(gid uuid,reset_weights boolean) returns jsonb
language plpgsql security definer set search_path='' as $$begin
 if auth.uid() is null then raise exception 'Bitte anmelden';end if;
 return dock_game.weights_scoped(auth.uid(),null,gid,reset_weights);
end $$;

-- Owner operations serialize with guest requests. Rotation invalidates old invite + saved session
-- use through that invite, while preserving all hosts, games and separate participant links.
create function dock_game.portal_manage(p_action text) returns jsonb
language plpgsql security definer set search_path='' as $$declare p dock_game.host_portals;begin
 if auth.uid() is null then raise exception 'Bitte anmelden';end if;
 if p_action not in('view','enable','renew','revoke') or p_action is null then raise exception 'Unbekannte Aktion';end if;
 insert into dock_game.host_portals(owner_id) values(auth.uid()) on conflict(owner_id) do nothing;
 select * into p from dock_game.host_portals where owner_id=auth.uid() for update;
 if p_action in('enable','renew') then
  if p_action='renew' or p.token is null then
   update dock_game.host_portals set token=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','') where id=p.id returning * into p;
  end if;
 elsif p_action='revoke' then update dock_game.host_portals set token=null where id=p.id returning * into p;
 end if;
 return jsonb_build_object('token',p.token,'enabled',p.token is not null);
end $$;
revoke all on function dock_game.portal_manage(text) from public,anon,authenticated;
grant execute on function dock_game.portal_manage(text) to authenticated;
create function public.imposter_portal_manage(p_action text default 'view') returns jsonb
language sql security invoker set search_path='' as $$select dock_game.portal_manage(p_action);$$;
revoke all on function public.imposter_portal_manage(text) from public,anon,authenticated;
grant execute on function public.imposter_portal_manage(text) to authenticated;

-- One unique index arbitrates parallel first-time registrations. No list-by-name endpoint.
create function dock_game.host_enter(p_invite text,p_mode text,p_name text,p_secret text) returns jsonb
language plpgsql security definer set search_path='' as $$declare p dock_game.host_portals;h dock_game.hosts;clean text;begin
 select * into p from dock_game.host_portals where token=p_invite and token is not null for share;
 if not found then raise exception 'Host-Link nicht verfügbar. Bitte einen aktuellen Link anfordern.';end if;
 if p_mode='resume' then
  select * into h from dock_game.hosts where portal_id=p.id and secret=p_secret;
  if not found then raise exception 'Host-Zuordnung nicht verfügbar. Bitte Namen erneut eingeben.';end if;
 elsif p_mode in('register','login') then
  clean=regexp_replace(coalesce(p_name,''),'^\s+|\s+$','','g');
  if length(clean) not between 1 and 100 then raise exception 'Bitte einen Namen mit 1 bis 100 Zeichen eingeben.';end if;
  if p_mode='register' then
   insert into dock_game.hosts(portal_id,name,name_key) values(p.id,clean,lower(clean))
    on conflict(portal_id,name_key) do nothing returning * into h;
   if h.id is null then raise exception 'Dieser Name ist bereits vergeben. Bitte einen anderen Namen wählen.';end if;
  else
   select * into h from dock_game.hosts where portal_id=p.id and name_key=lower(clean);
   if not found then raise exception 'Dieser Host-Name ist nicht bekannt. Schreibweise prüfen oder erstmals registrieren.';end if;
  end if;
 else raise exception 'Unbekannte Aktion';end if;
 return jsonb_build_object('id',h.id,'name',h.name,'secret',h.secret);
end $$;
revoke all on function dock_game.host_enter(text,text,text,text) from public,anon,authenticated;
grant execute on function dock_game.host_enter(text,text,text,text) to anon,authenticated;
create function public.imposter_host_enter(p_invite text,p_mode text,p_name text default null,p_secret text default null) returns jsonb
language sql security invoker set search_path='' as $$select dock_game.host_enter(p_invite,p_mode,p_name,p_secret);$$;
revoke all on function public.imposter_host_enter(text,text,text,text) from public,anon,authenticated;
grant execute on function public.imposter_host_enter(text,text,text,text) to anon,authenticated;

-- All mutations, views and weight resets validate both invitation and host ownership before
-- calling the private shared engine. Neither a player token nor game UUID grants management.
create function dock_game.host_manage(p_invite text,p_secret text,p_action text,p_game uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$declare p dock_game.host_portals;h dock_game.hosts;begin
 select * into p from dock_game.host_portals where token=p_invite and token is not null for share;
 if not found then raise exception 'Host-Link nicht verfügbar. Bitte einen aktuellen Link anfordern.';end if;
 select * into h from dock_game.hosts where portal_id=p.id and secret=p_secret for update;
 if not found then raise exception 'Host-Zuordnung nicht verfügbar. Bitte Namen erneut eingeben.';end if;
 if p_action='weights' then
  return dock_game.weights_scoped(p.owner_id,h.id,p_game,coalesce((p_data->>'reset')::boolean,false));
 end if;
 return dock_game.manage_scoped(p.owner_id,h.id,p_action,p_game,coalesce(p_data,'{}'));
end $$;
revoke all on function dock_game.host_manage(text,text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function dock_game.host_manage(text,text,text,uuid,jsonb) to anon,authenticated;
create function public.imposter_host_manage(p_invite text,p_secret text,p_action text,p_game uuid default null,p_data jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$select dock_game.host_manage(p_invite,p_secret,p_action,p_game,p_data);$$;
revoke all on function public.imposter_host_manage(text,text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.imposter_host_manage(text,text,text,uuid,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
