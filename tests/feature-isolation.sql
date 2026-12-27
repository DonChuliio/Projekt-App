begin;
select set_config('request.jwt.claim.sub',(select id::text from auth.users order by id limit 1),true);
select set_config('feature.owner',current_setting('request.jwt.claim.sub'),true);
set local role authenticated;
insert into public.fishing_species(name) values('Synthetic isolation fish');
insert into storage.objects(bucket_id,name) values('dock-fishing-images',current_setting('feature.owner')||'/'||gen_random_uuid()||'.jpg');
do $$begin
 begin insert into storage.objects(bucket_id,name) values('dock-fishing-images',gen_random_uuid()||'/'||gen_random_uuid()||'.jpg');raise exception 'Foreign upload allowed';exception when insufficient_privilege then null;end;
 begin insert into storage.objects(bucket_id,name) values('dock-fishing-images',current_setting('feature.owner')||'/../foreign.jpg');raise exception 'Unsafe path allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);set local role authenticated;
do $$declare t text;n int;begin
 foreach t in array array['work_accounts','work_entries','fishing_species','fishing_rods','fishing_reels','fishing_combinations','fishing_notes','fitness_schedules','fitness_days'] loop
  execute format('select count(*) from public.%I where user_id=$1',t) into n using current_setting('feature.owner')::uuid;if n<>0 then raise exception 'Foreign rows visible %',t;end if;
 end loop;
 if exists(select 1 from storage.objects where bucket_id='dock-fishing-images' and name like current_setting('feature.owner')||'/%') then raise exception 'Foreign image visible';end if;
 update public.fishing_species set name='Foreign modification' where user_id=current_setting('feature.owner')::uuid;if found then raise exception 'Foreign update';end if;
 begin insert into public.fishing_species(user_id,name) values(current_setting('feature.owner')::uuid,'Foreign insert');raise exception 'Foreign insert';exception when insufficient_privilege then null;end;
end $$;
reset role;set local role anon;
do $$begin if exists(select 1 from storage.objects where bucket_id='dock-fishing-images') then raise exception 'Anonymous image access';end if;end $$;
reset role;
do $$begin if not exists(select 1 from storage.buckets where id='dock-fishing-images' and not public and file_size_limit=8388608 and allowed_mime_types=array['image/jpeg','image/png','image/webp']) then raise exception 'Bucket limits missing';end if;end $$;
rollback;
