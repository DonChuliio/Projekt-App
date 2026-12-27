begin;
select set_config('request.jwt.claim.sub',(select id::text from auth.users order by id limit 1),true);
set local role authenticated;
do $$declare d date:=(clock_timestamp() at time zone 'Europe/Berlin')::date;r jsonb;begin
 perform public.fitness_schedule(array[extract(isodow from d)::int]);
 perform public.fitness_check(d,'protein',true);
 perform public.fitness_check(d,'water',true);
 perform public.fitness_check(d,'training',true);
 r=public.fitness_check(d,'training',false);
 if not (r->>'protein')::boolean or not (r->>'water')::boolean or (r->>'training')::boolean then raise exception 'Independent checkbox write lost another field';end if;
end $$;
reset role;set local role anon;
do $$begin begin perform public.fitness_check(current_date,'water',true);raise exception 'Anonymous checkbox';exception when insufficient_privilege then null;end;end $$;
reset role;rollback;
