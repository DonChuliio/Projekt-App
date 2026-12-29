-- #53: metadata on the existing single text store. IDs, keys and text are preserved.
alter table public.planner_texts add column section text check(section in('wishes','recommendations'));
alter table public.planner_texts add column title text;
alter table public.planner_texts add column deleted_at timestamptz;
alter table public.planner_texts add constraint named_note_title_valid check(section is null or (title is not null and title=btrim(title) and length(title) between 1 and 80));
update public.planner_texts p set section=x.section,title=x.title from (values
 ('wishes-me','wishes','Ich'),('wishes-lissy','wishes','Lissy'),('wishes-family','wishes','Family'),('wishes-boys','wishes','Jungs'),
 ('movies-series','recommendations','Filme / Serien'),('recommendations-other','recommendations','Sonstiges')
) as x(page_key,section,title) where p.page_key=x.page_key and p.section is null;
create unique index named_note_titles on public.planner_texts(user_id,section,lower(btrim(title))) where section is not null and deleted_at is null;

-- Retained deletion markers prevent deleted default cards from reappearing on the next visit.
-- Only an explicit confirmed UI action clears that card's text; migration never clears content.
create function public.ensure_note_sections() returns void language plpgsql security invoker set search_path='' as $$begin
 if auth.uid() is null then raise exception 'Bitte anmelden';end if;
 insert into public.planner_texts(page_key,section,title) values
 ('wishes-me','wishes','Ich'),('wishes-lissy','wishes','Lissy'),('wishes-family','wishes','Family'),('wishes-boys','wishes','Jungs'),
 ('movies-series','recommendations','Filme / Serien'),('recommendations-other','recommendations','Sonstiges')
 on conflict(user_id,page_key) do nothing;
end $$;
revoke all on function public.ensure_note_sections() from public,anon,authenticated;
grant execute on function public.ensure_note_sections() to authenticated;
notify pgrst,'reload schema';
