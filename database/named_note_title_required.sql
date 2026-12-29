alter table public.planner_texts drop constraint named_note_title_valid;
alter table public.planner_texts add constraint named_note_title_valid check(section is null or (title is not null and title=btrim(title) and length(title) between 1 and 80));
