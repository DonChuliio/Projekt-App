-- Independent checkboxes must not overwrite one another across devices.
create function public.fitness_check(p_day date,p_key text,p_value boolean) returns jsonb language plpgsql security invoker set search_path='' as $$declare entry public.fitness_days;begin
 if auth.uid() is null or p_day is null or p_value is null or p_key is null or p_key not in('training','protein','water') then raise exception 'Tageshäkchen prüfen';end if;
 insert into public.fitness_days as saved(user_id,day,planned,training,protein,water)
 values(auth.uid(),p_day,false,p_key='training' and p_value,p_key='protein' and p_value,p_key='water' and p_value)
 on conflict(user_id,day) do update set
 training=case when p_key='training' then p_value else saved.training end,
 protein=case when p_key='protein' then p_value else saved.protein end,
 water=case when p_key='water' then p_value else saved.water end
 returning * into entry;return to_jsonb(entry);
end $$;
revoke all on function public.fitness_check(date,text,boolean) from public,anon;
grant execute on function public.fitness_check(date,text,boolean) to authenticated;
notify pgrst,'reload schema';
