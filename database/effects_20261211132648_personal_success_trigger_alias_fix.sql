create or replace function dock_effects.record_success() returns trigger language plpgsql security definer set search_path='' as $$
declare g dock_buzzer.games; n integer;begin
 if tg_table_schema='dock_game' then
  if old.winner is null and new.winner in('imposter','players') and new.phase='finished' then
   insert into dock_effects.successes(kind,game_id,player_id,event_key,round_number)
    select 'imposter',new.game_id,a.player_id,new.id::text,new.number
    from dock_game.roles a where a.round_id=new.id and a.player_id<>new.host_id
    and a.is_imposter=(new.winner='imposter') on conflict do nothing;
  end if;
 elsif tg_table_schema='dock_celebrity' then
  if old.position is null and new.position is not null then
   select r.number into n from dock_celebrity.rounds r join dock_celebrity.games cg on cg.id=r.game_id
    where r.id=new.round_id and cg.current_round=r.id and cg.state='active' and r.phase='guessing'
    -- User refinement: the final player may skip confetti on the immediate round change.
    and exists(select 1 from dock_celebrity.entries pending where pending.round_id=r.id and pending.position is null);
   if found then
    insert into dock_effects.successes(kind,game_id,player_id,event_key,round_number)
     select 'celebrity',r.game_id,new.player_id,new.round_id::text,n from dock_celebrity.rounds r where r.id=new.round_id on conflict do nothing;
   end if;
  end if;
 elsif tg_table_schema='dock_buzzer' and new.score=old.score+1 then
  select * into g from dock_buzzer.games where id=new.game_id and state='active' and active_player=new.id;
  if found then insert into dock_effects.successes(kind,game_id,player_id,event_key,round_number)
   values('buzzer',g.id,new.id,g.round::text||':'||g.attempt::text,g.round) on conflict do nothing;end if;
 end if;
 return new;
end $$;
