create extension if not exists btree_gist with schema extensions;
create table public.work_accounts(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,number text not null check(length(btrim(number)) between 1 and 80),name text not null check(length(btrim(name)) between 1 and 200),active boolean not null default true,unique(id,user_id),unique(user_id,number));
create table public.work_entries(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,day date not null,start_time time not null,end_time time not null,account_id uuid not null,account_number text not null default '',account_name text not null default '',kind text not null check(kind in('effective','travel')),check(end_time>start_time),foreign key(account_id,user_id) references public.work_accounts(id,user_id),exclude using gist(user_id with =,tsrange(day+start_time,day+end_time,'[)') with &&));
create function public.work_snapshot() returns trigger language plpgsql security invoker set search_path='' as $$begin
 if tg_op='INSERT' or new.account_id<>old.account_id then
  select number,name into new.account_number,new.account_name from public.work_accounts where id=new.account_id and user_id=auth.uid() and active;
  if not found then raise exception 'Aktive eigene Kontierung auswählen';end if;
 else new.account_number=old.account_number;new.account_name=old.account_name;end if;return new;
end $$;
create trigger work_snapshot before insert or update on public.work_entries for each row execute function public.work_snapshot();
create table public.fishing_species(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,name text not null check(length(btrim(name)) between 1 and 200),length_cm numeric check(length_cm>0),weight_kg numeric check(weight_kg>0),caught_on date,place text not null default '',image_path text,check(image_path is null or image_path ~ ('^'||user_id::text||'/[0-9a-f-]{36}\.(jpg|png|webp)$')));
create table public.fishing_rods(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,name text not null check(length(btrim(name)) between 1 and 200),model text not null default '',length_cm numeric check(length_cm>0),casting_min numeric check(casting_min>=0),casting_max numeric check(casting_max>=casting_min),test_lbs numeric check(test_lbs>0),notes text not null default '',check(test_lbs is null or (casting_min is null and casting_max is null)),unique(id,user_id));
create table public.fishing_reels(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,name text not null check(length(btrim(name)) between 1 and 200),model text not null default '',size text not null default '',line_name text not null default '',line_type text check(line_type in('mono','braided')),diameter_mm numeric check(diameter_mm>0),line_m numeric check(line_m>0),notes text not null default '',unique(id,user_id));
create table public.fishing_combinations(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,name text not null check(length(btrim(name)) between 1 and 200),rod_id uuid not null,reel_id uuid not null,notes text not null default '',foreign key(rod_id,user_id) references public.fishing_rods(id,user_id),foreign key(reel_id,user_id) references public.fishing_reels(id,user_id),unique(rod_id),unique(reel_id));
create table public.fishing_notes(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,kind text not null check(kind in('sea','trout')),text text not null default '' check(length(text)<=20000),unique(user_id,kind));
create table public.fitness_schedules(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,effective_from date not null,days integer[] not null default '{}',check(days <@ array[1,2,3,4,5,6,7]),unique(user_id,effective_from));
create table public.fitness_days(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,day date not null,planned boolean not null,training boolean not null default false,protein boolean not null default false,water boolean not null default false,check(not training or planned),unique(user_id,day));
create schema dock_fitness;
revoke all on schema dock_fitness from public,anon,authenticated;
grant usage on schema dock_fitness to authenticated;
create function dock_fitness.day_snapshot() returns trigger language plpgsql security definer set search_path='' as $$declare d integer[];begin
 if tg_op='INSERT' then
  if new.day>(clock_timestamp() at time zone 'Europe/Berlin')::date then raise exception 'Keine zukünftigen Häkchen';end if;
  select days into d from public.fitness_schedules where user_id=new.user_id and effective_from<=new.day order by effective_from desc limit 1;
  if not found then raise exception 'Für diesen Tag ist Fitness noch nicht eingerichtet';end if;
  new.planned=extract(isodow from new.day)::int=any(d);
 else if new.day<>old.day or new.user_id<>old.user_id then raise exception 'Tag nicht verschieben';end if;new.planned=old.planned;
 end if;return new;
end $$;
revoke all on function dock_fitness.day_snapshot() from public,anon,authenticated;
create trigger fitness_day_snapshot before insert or update on public.fitness_days for each row execute function dock_fitness.day_snapshot();
create function dock_fitness.schedule(new_days integer[]) returns void language plpgsql security definer set search_path='' as $$declare starts date;begin
 if auth.uid() is null or new_days is null or not new_days <@ array[1,2,3,4,5,6,7] then raise exception 'Trainingstage prüfen';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 starts=(clock_timestamp() at time zone 'Europe/Berlin')::date;
 if exists(select 1 from public.fitness_schedules where user_id=auth.uid()) then starts=starts+1;end if;
 insert into public.fitness_schedules(user_id,effective_from,days) values(auth.uid(),starts,new_days) on conflict(user_id,effective_from) do update set days=excluded.days;
end $$;
revoke all on function dock_fitness.schedule(integer[]) from public,anon;
grant execute on function dock_fitness.schedule(integer[]) to authenticated;
create function public.fitness_schedule(p_days integer[]) returns void language sql security invoker set search_path='' as $$select dock_fitness.schedule(p_days);$$;
revoke all on function public.fitness_schedule(integer[]) from public,anon;
grant execute on function public.fitness_schedule(integer[]) to authenticated;
do $$declare t text;begin
 foreach t in array array['work_accounts','work_entries','fishing_species','fishing_rods','fishing_reels','fishing_combinations','fishing_notes','fitness_schedules','fitness_days'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('create policy own_select on public.%I for select to authenticated using(user_id=(select auth.uid()))',t);
  if t<>'fitness_schedules' then
   execute format('grant insert,update,delete on public.%I to authenticated',t);
   execute format('create policy own_insert on public.%I for insert to authenticated with check(user_id=(select auth.uid()))',t);
   execute format('create policy own_update on public.%I for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()))',t);
   execute format('create policy own_delete on public.%I for delete to authenticated using(user_id=(select auth.uid()))',t);
  end if;
  execute format('create index on public.%I(user_id)',t);
 end loop;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('dock-fishing-images','dock-fishing-images',false,8388608,array['image/jpeg','image/png','image/webp']);
create policy fishing_image_select on storage.objects for select to authenticated using(bucket_id='dock-fishing-images' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy fishing_image_insert on storage.objects for insert to authenticated with check(bucket_id='dock-fishing-images' and name ~ ('^'||(select auth.uid())::text||'/[0-9a-f-]{36}\.(jpg|png|webp)$'));
create policy fishing_image_delete on storage.objects for delete to authenticated using(bucket_id='dock-fishing-images' and (storage.foldername(name))[1]=(select auth.uid())::text);
notify pgrst,'reload schema';
