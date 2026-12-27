create function dock_fitness.claim_at(p_subscription bigint,p_now timestamptz) returns boolean language plpgsql security definer set search_path='' as $$declare owner uuid;today date;clock timestamp;begin
 clock=p_now at time zone 'Europe/Berlin';today=clock::date;
 if extract(hour from clock)<>20 or extract(minute from clock)<>0 then return false;end if;
 select user_id into owner from public.push_subscriptions where id=p_subscription;
 if owner is null or not exists(select 1 from public.fitness_schedules where user_id=owner and effective_from<=today) then return false;end if;
 if exists(select 1 from public.fitness_days where user_id=owner and day=today and (training or protein or water)) then return false;end if;
 insert into public.push_deliveries(subscription_id,local_date,kind) values(p_subscription,today,'fitness') on conflict do nothing;
 return found;
end $$;
revoke all on function dock_fitness.claim_at(bigint,timestamptz) from public,anon,authenticated,service_role;
create or replace function dock_fitness.claim_push(p_subscription bigint) returns boolean language sql security definer set search_path='' as $$select dock_fitness.claim_at(p_subscription,clock_timestamp());$$;
