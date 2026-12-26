-- Synthetic fixtures only, fully rolled back. Uses the real public game actions.
begin;
select set_config('request.jwt.claim.sub',(select id::text from auth.users order by id limit 1),true);
do $$declare g uuid;v jsonb;s jsonb;p jsonb;c jsonb;credentials jsonb;token text;r uuid;host uuid;i int;j int;win text;cursor bigint;expected boolean;actual jsonb;begin
 for i in 1..2 loop
  foreach win in array array['imposter','players'] loop
   g=(public.imposter_manage('create',null,'{"name":"Synthetic effects rollback"}')->>'id')::uuid;
   for j in 1..6 loop perform public.imposter_manage('player',g,jsonb_build_object('name','Synthetic P'||j));end loop;
   perform public.imposter_manage('configure',g,jsonb_build_object('expected_players',6,'imposters',i));perform public.imposter_manage('start',g);
   v=public.imposter_manage('view',g);token=v->'game'->>'token';s=public.imposter_status(token);r=(s->>'round_id')::uuid;host=(s->>'host_id')::uuid;credentials='{}';
   for p in select value from jsonb_array_elements(s->'players') loop c=public.imposter_claim(token,r,(p->>'id')::uuid);credentials=credentials||jsonb_build_object(p->>'id',c->>'secret');end loop;
   perform public.imposter_host_action(token,r,credentials->>host::text,'prepare','{"word":"Synthetic word"}');
   perform public.imposter_host_action(token,r,credentials->>host::text,'finish_next',jsonb_build_object('winner',win));
   if public.imposter_status(token)->>'round_id'=r::text then raise exception 'Immediate round advance failed';end if;
   for p in select value from jsonb_array_elements(s->'players') loop
    expected=exists(select 1 from dock_game.roles a where a.round_id=r and a.player_id=(p->>'id')::uuid and a.player_id<>host and a.is_imposter=(win='imposter'));
    actual=public.game_success('imposter',token,credentials->>(p->>'id'),0);
    if jsonb_array_length(actual->'events')<>(case when expected then 1 else 0 end) then raise exception 'Old round recipient mismatch % imposters / %',i,win;end if;
    if actual::text like '%role%' or actual::text like '%word%' then raise exception 'Secret payload';end if;
    if jsonb_array_length(public.game_success('imposter',token,credentials->>(p->>'id'),(actual->>'cursor')::bigint)->'events')<>0 then raise exception 'Duplicate event';end if;
    if jsonb_array_length(public.game_success('imposter',token,credentials->>(p->>'id'))->'events')<>0 then raise exception 'Reload replay';end if;
   end loop;
   v=public.game_reactions('imposter',token,credentials->>host::text);
   perform public.imposter_manage('reset',g,jsonb_build_object('id',host));
   if public.game_success('imposter',token,credentials->>host::text,0) is not null then raise exception 'Reset identity still accepted';end if;
   c=public.imposter_claim(token,(public.imposter_status(token)->>'round_id')::uuid,host);
   if public.game_reactions('imposter',token,c->>'secret')->>'inbox'=v->>'inbox' then raise exception 'Reset kept old mailbox';end if;
   perform public.imposter_manage('end',g);
   if public.game_success('imposter',token,credentials->>host::text,0) is not null then raise exception 'Ended read';end if;
  end loop;
 end loop;
end $$;
do $$declare g uuid;v jsonb;s jsonb;p jsonb;people jsonb:='[]';token text;secret text;r uuid;j int;n int:=0;actual jsonb;begin
 g=(public.celebrity_manage('create',null,'{"name":"Synthetic celebrity effects rollback"}')->>'id')::uuid;
 for j in 1..3 loop perform public.celebrity_manage('player',g,jsonb_build_object('name','Synthetic C'||j));end loop;
 perform public.celebrity_manage('start',g);v=public.celebrity_manage('view',g);token=v->'game'->>'token';s=public.celebrity_status(token);r=(s->>'round_id')::uuid;
 for p in select value from jsonb_array_elements(s->'players') loop
  secret=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');perform public.celebrity_claim(token,r,(p->>'id')::uuid,secret);perform public.celebrity_action(token,r,secret,'submit','{"celebrity":"Synthetic term"}');people=people||jsonb_build_array(p||jsonb_build_object('secret',secret));
 end loop;
 for p in select value from jsonb_array_elements(people) loop
  n=n+1;secret=p->>'secret';perform public.celebrity_action(token,r,secret,'win');perform public.celebrity_action(token,r,secret,'win');actual=public.game_success('celebrity',token,secret,0);
  if jsonb_array_length(actual->'events')<>(case when n<3 then 1 else 0 end) then raise exception 'Rank/final exception mismatch';end if;
 end loop;
 if public.celebrity_status(token)->>'round_id'=r::text then raise exception 'No next celebrity round';end if;
 p=people->0;secret=p->>'secret';v=public.game_reactions('celebrity',token,secret);
 perform public.celebrity_manage('reset_claim',g,jsonb_build_object('id',p->>'id'));
 if public.game_success('celebrity',token,secret,0) is not null then raise exception 'Reset celebrity identity still accepted';end if;
 r=(public.celebrity_status(token)->>'round_id')::uuid;secret=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');perform public.celebrity_claim(token,r,(p->>'id')::uuid,secret);
 if public.game_reactions('celebrity',token,secret)->>'inbox'=v->>'inbox' then raise exception 'Celebrity reset kept old mailbox';end if;
end $$;
do $$declare g jsonb;token text;pid uuid;other uuid;s jsonb;actual jsonb;begin
 g=public.buzzer_manage('create',null,'{"name":"Synthetic buzzer effects rollback","names":["Synthetic A","Synthetic B"]}');token=g->>'token';pid=(g->'players'->0->>'id')::uuid;other=(g->'players'->1->>'id')::uuid;
 perform public.buzzer_play(token,'join',pid);perform public.buzzer_play(token,'join',other);perform public.buzzer_manage('start',(g->>'id')::uuid);
 perform public.buzzer_play(token,'buzz',pid,1,1);if jsonb_array_length(public.game_success('buzzer',token,pid::text,0)->'events')<>0 then raise exception 'Buzz success';end if;
 perform public.buzzer_play(token,'correct',other,1,1);perform public.buzzer_play(token,'correct',pid,1,1);perform public.buzzer_play(token,'correct',pid,1,1);
 actual=public.game_success('buzzer',token,pid::text,0);if jsonb_array_length(actual->'events')<>1 then raise exception 'Correct not exactly once';end if;
 if jsonb_array_length(public.game_success('buzzer',token,other::text,0)->'events')<>0 then raise exception 'Foreign success';end if;
 s=public.buzzer_play(token);if s->>'round'<>'2' then raise exception 'Not immediately advanced';end if;
 perform public.buzzer_play(token,'buzz',other,2,(s->>'attempt')::int);perform public.buzzer_play(token,'wrong',other,2,(s->>'attempt')::int);
 if jsonb_array_length(public.game_success('buzzer',token,other::text,0)->'events')<>0 then raise exception 'Wrong success';end if;
 perform public.buzzer_manage('release',(g->>'id')::uuid,jsonb_build_object('round',2,'attempt',(s->>'attempt')::int+1));
 if exists(select 1 from dock_effects.successes where game_id=(g->>'id')::uuid and valid) then raise exception 'Release did not invalidate';end if;
end $$;
set local role anon;
do $$begin
 begin perform 1 from dock_effects.inboxes;raise exception 'Mailbox exposed';exception when insufficient_privilege then null;end;
 begin perform 1 from dock_effects.successes;raise exception 'Successes exposed';exception when insufficient_privilege then null;end;
 if public.game_success('buzzer',repeat('0',64),gen_random_uuid()::text,0) is not null then raise exception 'Unknown identity access';end if;
end $$;
reset role;
rollback;
