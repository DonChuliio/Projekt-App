-- #46: apply to the next round; existing rounds/roles/history are untouched.
alter table dock_game.players add column seat bigint generated always as identity;
alter table dock_game.players add column penalty smallint not null default 0 check(penalty between 0 and 3);
alter table dock_game.games add column selection_blocked boolean not null default false;
alter table dock_game.rounds add column weighted boolean not null default false;
create function dock_game.update_penalties() returns trigger language plpgsql security definer set search_path='' as $$begin
 if new.weighted and old.winner is null and new.winner is not null and new.phase='finished' then
  update dock_game.players p set penalty=greatest(0,least(3,p.penalty+case when r.is_imposter then 1 else -1 end)) from dock_game.roles r where r.round_id=new.id and r.player_id=p.id and p.id<>new.host_id;
 end if;return new;
end $$;
revoke all on function dock_game.update_penalties() from public,anon,authenticated;
create trigger update_penalties after update of winner on dock_game.rounds for each row execute function dock_game.update_penalties();
create or replace function dock_game.new_round(p_game uuid) returns void language plpgsql security definer set search_path='' as $$
declare g dock_game.games;previous bigint;host uuid;r uuid;num int;picked uuid[];begin
 select * into g from dock_game.games where id=p_game for update;
 if g.state<>'active' then raise exception 'Spiel nicht aktiv';end if;
 if (select count(*) from dock_game.players where game_id=g.id and active)<=g.imposters+1 then raise exception 'Zu wenige Spieler';end if;
 select p.seat into previous from dock_game.rounds x join dock_game.players p on p.id=x.host_id where x.id=g.current_round;
 select p.id into host from dock_game.players p where p.game_id=g.id and p.active order by case when previous is null or p.seat>previous then 0 else 1 end,p.seat limit 1;
 if (select count(*) from dock_game.players where game_id=g.id and active and id<>host and penalty<3)<g.imposters then
  update dock_game.games set selection_blocked=true where id=g.id;return;
 end if;
 select coalesce(max(number),0)+1 into num from dock_game.rounds where game_id=g.id;
 insert into dock_game.rounds(game_id,number,host_id,word,hint,imposters,phase,weighted) values(g.id,num,host,null,'',g.imposters,'choosing',true) returning id into r;
 -- Exponential race: weighted sampling without replacement; stage 3 never participates.
 select array_agg(x.id) into picked from(select q.id from dock_game.players q where q.game_id=g.id and q.active and q.id<>host and q.penalty<3 order by -ln(greatest(random(),1e-15))/(case q.penalty when 0 then 100 when 1 then 67 else 34 end) limit g.imposters)x;
 insert into dock_game.roles(round_id,player_id,is_imposter)
 select r,p.id,p.id=any(picked)
 from dock_game.players p where p.game_id=g.id and p.active and p.id<>host;
 update dock_game.games set current_round=r,selection_blocked=false where id=g.id;
end $$;
create function dock_game.weights(gid uuid,reset_weights boolean) returns jsonb language plpgsql security definer set search_path='' as $$declare g dock_game.games;begin
 select * into g from dock_game.games where id=gid and owner_id=auth.uid() for update;
 if not found then raise exception 'Spiel nicht verfügbar';end if;
 if reset_weights then
  if not g.selection_blocked or g.state<>'active' then raise exception 'Kein blockierter Rundenwechsel';end if;
  update dock_game.players set penalty=0 where game_id=gid;
  perform dock_game.new_round(gid);g.selection_blocked=false;
 end if;
 return jsonb_build_object('blocked',g.selection_blocked);
end $$;
revoke all on function dock_game.weights(uuid,boolean) from public,anon,authenticated;
grant execute on function dock_game.weights(uuid,boolean) to authenticated;
create function public.imposter_weights(p_game uuid,p_reset boolean default false) returns jsonb language sql security invoker set search_path='' as $$select dock_game.weights(p_game,p_reset);$$;
revoke all on function public.imposter_weights(uuid,boolean) from public,anon;
grant execute on function public.imposter_weights(uuid,boolean) to authenticated;
notify pgrst,'reload schema';
