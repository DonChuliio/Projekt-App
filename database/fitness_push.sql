create function dock_fitness.claim_push(p_subscription bigint) returns boolean language plpgsql security definer set search_path='' as $$declare owner uuid;today date;clock timestamp;begin
 clock=clock_timestamp() at time zone 'Europe/Berlin';today=clock::date;
 if extract(hour from clock)<>20 or extract(minute from clock)<>0 then return false;end if;
 select user_id into owner from public.push_subscriptions where id=p_subscription;
 if owner is null or not exists(select 1 from public.fitness_schedules where user_id=owner and effective_from<=today) then return false;end if;
 if exists(select 1 from public.fitness_days where user_id=owner and day=today and (training or protein or water)) then return false;end if;
 insert into public.push_deliveries(subscription_id,local_date,kind) values(p_subscription,today,'fitness') on conflict do nothing;
 return found;
end $$;
revoke all on function dock_fitness.claim_push(bigint) from public,anon,authenticated;
grant usage on schema dock_fitness to service_role;
grant execute on function dock_fitness.claim_push(bigint) to service_role;
create function public.claim_fitness_push(p_subscription bigint) returns boolean language sql security invoker set search_path='' as $$select dock_fitness.claim_push(p_subscription);$$;
revoke all on function public.claim_fitness_push(bigint) from public,anon,authenticated;
grant execute on function public.claim_fitness_push(bigint) to service_role;
notify pgrst,'reload schema';
