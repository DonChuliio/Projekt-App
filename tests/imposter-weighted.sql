begin;
select set_config('request.jwt.claim.sub',(select id::text from auth.users order by id limit 1),true);
do $$declare g uuid;v jsonb;s jsonb;person record;host uuid;previous bigint:=0;rid uuid;secret text;expected bigint;j int;i int;credentials jsonb:='{}';begin
 g=(public.imposter_manage('create',null,'{"name":"Synthetic weighted rollback"}')->>'id')::uuid;
 for i in 1..6 loop perform public.imposter_manage('player',g,jsonb_build_object('name','Synthetic P'||i));end loop;
 perform public.imposter_manage('configure',g,'{"expected_players":6,"imposters":2}');perform public.imposter_manage('start',g);
 for person in select * from dock_game.players where game_id=g loop s=public.imposter_claim((select share_token from dock_game.games where id=g),(select current_round from dock_game.games where id=g),person.id);credentials=credentials||jsonb_build_object(person.id::text,s->>'secret');end loop;
 for j in 1..12 loop
  select current_round into rid from dock_game.games where id=g;select host_id into host from dock_game.rounds where id=rid;
  select min(seat) into expected from dock_game.players where game_id=g and seat>previous;if expected is null then select min(seat) into expected from dock_game.players where game_id=g;end if;
  if (select seat from dock_game.players where id=host)<>expected then raise exception 'Not round robin';end if;previous=expected;
  if (select count(*) from dock_game.roles where round_id=rid and is_imposter)<>2 or exists(select 1 from dock_game.roles r join dock_game.players x on x.id=r.player_id where r.round_id=rid and r.is_imposter and x.penalty=3) then raise exception 'Invalid weighted draw';end if;
  secret=credentials->>host::text;
  perform public.imposter_host_action((select share_token from dock_game.games where id=g),rid,secret,'prepare','{"word":"Synthetic"}');
  perform public.imposter_host_action((select share_token from dock_game.games where id=g),rid,secret,'finish_next','{"winner":"imposter"}');
  if (select selection_blocked from dock_game.games where id=g) then perform public.imposter_weights(g,true);end if;
 end loop;
 -- Force the corner case without changing old round winners or scores.
 update dock_game.players set penalty=3 where game_id=g;
 select current_round into rid from dock_game.games where id=g;update dock_game.rounds set phase='finished' where id=rid;
 perform dock_game.new_round(g);if not (select selection_blocked from dock_game.games where id=g) or (select current_round from dock_game.games where id=g)<>rid then raise exception 'No explicit blockage';end if;
 perform public.imposter_weights(g,true);if exists(select 1 from dock_game.players where game_id=g and penalty<>0) then raise exception 'Reset missing';end if;
 if (select current_round from dock_game.games where id=g)=rid then raise exception 'Reset did not continue';end if;
 -- Completed rounds change only active-player stages; host stays unchanged.
 select g2.current_round,rr.host_id into rid,host from dock_game.games g2 join dock_game.rounds rr on rr.id=g2.current_round where g2.id=g;
 update dock_game.players set penalty=2 where game_id=g;
 update dock_game.rounds set winner='players',phase='finished' where id=rid;
 if (select penalty from dock_game.players where id=host)<>2 then raise exception 'Host penalized';end if;
 if exists(select 1 from dock_game.roles r join dock_game.players p on p.id=r.player_id where r.round_id=rid and p.penalty<>case when r.is_imposter then 3 else 1 end) then raise exception 'Wrong stage change';end if;
 update dock_game.rounds set winner='players' where id=rid;
 if exists(select 1 from dock_game.roles r join dock_game.players p on p.id=r.player_id where r.round_id=rid and p.penalty<>case when r.is_imposter then 3 else 1 end) then raise exception 'Duplicate penalty';end if;
 select id into host from dock_game.players where game_id=g order by seat limit 1;
 select id into rId from dock_game.players where game_id=g and id<>host order by seat limit 1;
 perform set_config('weighted.victim',rid::text,true);
 update dock_game.players set penalty=3 where id=rid;
 for i in 1..3 loop
  insert into dock_game.rounds(game_id,number,host_id,word,hint,imposters,phase,weighted) values(g,(select max(number)+1 from dock_game.rounds where game_id=g),host,'Synthetic','',1,'live',true) returning id into rid;
  insert into dock_game.roles(round_id,player_id,is_imposter) values(rid,current_setting('weighted.victim')::uuid,false);
  update dock_game.rounds set winner='players',phase='finished' where id=rid;
  if (select penalty from dock_game.players where id=current_setting('weighted.victim')::uuid)<>3-i then raise exception 'Stage recovery failed';end if;
 end loop;
 -- An already running pre-migration round must not retrospectively change stages.
 insert into dock_game.rounds(game_id,number,host_id,word,hint,imposters,phase,weighted) values(g,(select max(number)+1 from dock_game.rounds where game_id=g),host,'Synthetic','',1,'live',false) returning id into rid;
 insert into dock_game.roles(round_id,player_id,is_imposter) values(rid,current_setting('weighted.victim')::uuid,true);
 update dock_game.rounds set winner='imposter',phase='finished' where id=rid;
 if (select penalty from dock_game.players where id=current_setting('weighted.victim')::uuid)<>0 then raise exception 'Old round changed stages';end if;
end $$;
set local role anon;
do $$begin begin perform public.imposter_weights(gen_random_uuid(),true);raise exception 'Anonymous reset';exception when insufficient_privilege then null;end;end $$;
reset role;
rollback;
