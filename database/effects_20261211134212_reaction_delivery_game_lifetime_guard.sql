create or replace function dock_effects.react(p_kind text,p_token text,p_identity text,p_action text,p_to uuid,p_emoji text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ctx jsonb;gid uuid;pid uuid;own dock_effects.inboxes;target text;eid uuid;begin
 ctx=dock_effects.reaction_context(p_kind,p_token,p_identity);
 if ctx is null then raise exception 'Spieler nicht mehr zugeordnet.';end if;
 gid=(ctx->>'game')::uuid;pid=(ctx->>'player')::uuid;
 -- Hold the verified game through delivery, so concurrent end/delete cannot orphan inboxes.
 if p_kind='imposter' then perform 1 from dock_game.games where id=gid and state='active' for share;
 elsif p_kind='celebrity' then perform 1 from dock_celebrity.games where id=gid and state='active' for share;
 else perform 1 from dock_buzzer.games where id=gid and state in('lobby','active') for share;end if;
 if not found then raise exception 'Spiel nicht mehr verfügbar.';end if;
 if p_action not in('join','send') or p_action is null then raise exception 'Unbekannte Aktion.';end if;
 if p_action='send' then
  if not exists(select 1 from jsonb_array_elements(ctx->'players') p where (p->>'id')::uuid=p_to) then raise exception 'Mitspieler gehört nicht zu diesem Spiel.';end if;
  if p_emoji is null or octet_length(p_emoji)>256 or not exists(select 1 from dock_effects.emoji_catalog where value=p_emoji) then raise exception 'Bitte ein Emoji aus der Auswahl verwenden.';end if;
 end if;
 -- Deterministic insert order also protects simultaneous reciprocal first sends.
 insert into dock_effects.inboxes(kind,game_id,player_id)
  select p_kind,gid,id from (select pid id union select p_to where p_action='send') people order by id on conflict do nothing;
 select * into own from dock_effects.inboxes where kind=p_kind and game_id=gid and player_id=pid for update;
 if p_action='join' then
  return jsonb_build_object('inbox',own.inbox,'players',ctx->'players','server_now',extract(epoch from clock_timestamp())*1000);
 end if;
 if own.last_sent>clock_timestamp()-interval '1 second' then raise exception 'Bitte kurz warten, bevor du erneut sendest.';end if;
 select inbox into target from dock_effects.inboxes where kind=p_kind and game_id=gid and player_id=p_to;
 update dock_effects.inboxes set last_sent=clock_timestamp() where kind=p_kind and game_id=gid and player_id=pid;
 eid=gen_random_uuid();
 perform realtime.send(jsonb_build_object('id',eid,'emoji',p_emoji,'from',ctx->>'name','at',extract(epoch from clock_timestamp())*1000),'reaction','dock-reactions:'||target,false);
 return jsonb_build_object('ok',true,'id',eid);
end $$;
