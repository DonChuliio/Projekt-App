begin;
select set_config('request.jwt.claim.sub',(select id::text from auth.users order by id limit 1),true);
do $$declare owner uuid:=auth.uid();ids bigint[]:='{}';sid bigint;today date:=(clock_timestamp() at time zone 'Europe/Berlin')::date;at20 timestamptz;key text;i int;begin
 at20=(today::timestamp+interval '20 hours') at time zone 'Europe/Berlin';
 for i in 1..5 loop
  insert into public.push_subscriptions(user_id,endpoint,p256dh,auth) values(owner,'https://web.push.apple.com/synthetic-'||gen_random_uuid(),'synthetic','synthetic') returning id into sid;ids=array_append(ids,sid);
 end loop;
 perform public.fitness_schedule(array[extract(isodow from today)::int]);
 if not dock_fitness.claim_at(ids[1],at20) or dock_fitness.claim_at(ids[1],at20) then raise exception 'Zero-check claim/deduplication';end if;
 insert into public.fitness_days(user_id,day,planned) values(owner,today,true);
 i=1;
 foreach key in array array['training','protein','water'] loop
  i=i+1;update public.fitness_days set training=false,protein=false,water=false where user_id=owner and day=today;
  execute format('update public.fitness_days set %I=true where user_id=$1 and day=$2',key) using owner,today;
  if dock_fitness.claim_at(ids[i],at20) then raise exception 'Checked day sent push %',key;end if;
 end loop;
 update public.fitness_days set training=false,protein=false,water=false where user_id=owner and day=today;
 if dock_fitness.claim_at(ids[5],at20+interval '1 minute') or dock_fitness.claim_at(ids[5],at20-interval '1 minute') then raise exception 'Late/early push';end if;
 if not dock_fitness.claim_at(ids[5],timestamptz '2027-07-01 18:00:00+00') then raise exception 'Summer 20:00 failed';end if;
 if not dock_fitness.claim_at(ids[5],timestamptz '2027-01-01 19:00:00+00') then raise exception 'Winter 20:00 failed';end if;
 if dock_fitness.claim_at(ids[5],timestamptz '2027-07-02 19:00:00+00') then raise exception 'Summer wrong hour';end if;
end $$;
set local role service_role;
do $$begin begin perform dock_fitness.claim_at(1,now());raise exception 'Private test clock exposed';exception when insufficient_privilege then null;end;end $$;
reset role;rollback;
