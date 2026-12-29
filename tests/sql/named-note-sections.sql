-- Synthetic rows and identities only. Entire test is rolled back, including Auth rows.
begin;
insert into auth.users(id,aud,role,email) values
 ('a5300000-0000-4000-8000-000000000001','authenticated','authenticated','dock-ui53-a@example.invalid'),
 ('a5300000-0000-4000-8000-000000000002','authenticated','authenticated','dock-ui53-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','a5300000-0000-4000-8000-000000000001',true);
select public.ensure_note_sections();
do $$declare n bigint;before_id bigint;begin
 select count(*) into n from public.planner_texts;assert n=6,'six defaults for A';
 update public.planner_texts set content='Synthetic preserved text' where page_key='wishes-me';
 select id into before_id from public.planner_texts where page_key='wishes-me';
 update public.planner_texts set title='Umbenannt' where page_key='wishes-me';
 assert (select content='Synthetic preserved text' and id=before_id from public.planner_texts where page_key='wishes-me'),'rename preserves ID and content';
 insert into public.planner_texts(page_key,section,title,content) values ('named-test','wishes','Zusätzlich','Synthetic new text');
 begin
  insert into public.planner_texts(page_key,section,title) values ('named-duplicate','wishes','zusätzlich');
  raise exception 'duplicate accepted';
 exception when unique_violation then null;end;
 begin
  insert into public.planner_texts(page_key,section,title) values ('named-invalid','wishes',null);
  raise exception 'null title accepted';
 exception when check_violation then null;end;
 insert into public.planner_texts(page_key,section,title) values ('named-other-area','recommendations','Zusätzlich');
 update public.planner_texts set deleted_at=now(),content='' where page_key='wishes-me';
 perform public.ensure_note_sections();
 assert (select count(*)=1 from public.planner_texts where page_key='wishes-me' and deleted_at is not null),'deleted default never reseeded';
 assert (select content='Synthetic new text' from public.planner_texts where page_key='named-test'),'other content untouched';
end $$;
select set_config('request.jwt.claim.sub','a5300000-0000-4000-8000-000000000002',true);
do $$begin
 assert (select count(*)=0 from public.planner_texts),'B cannot read A';
 update public.planner_texts set content='foreign overwrite' where page_key='named-test';
 assert not found,'B cannot update A';
 begin
  insert into public.planner_texts(user_id,page_key,section,title) values ('a5300000-0000-4000-8000-000000000001','foreign','wishes','Foreign');
  raise exception 'foreign insert accepted';
 exception when insufficient_privilege then null;end;
 perform public.ensure_note_sections();
 assert (select count(*)=6 from public.planner_texts),'B independent defaults';
end $$;
reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$begin
 begin perform public.ensure_note_sections();raise exception 'anonymous RPC accepted';exception when insufficient_privilege then null;end;
 begin assert (select count(*)=0 from public.planner_texts),'anonymous read denied by RLS';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
select 'PASS: rollback, stable IDs/content, defaults, deletion markers, names, two-user RLS and anonymous denial' as result;
