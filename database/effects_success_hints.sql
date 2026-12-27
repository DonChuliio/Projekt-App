-- Wake only the recipient's checked success reader; never broadcast roles or names.
create function dock_effects.success_hint() returns trigger language plpgsql security definer set search_path='' as $$declare channel text;begin
 select inbox into channel from dock_effects.inboxes where kind=new.kind and game_id=new.game_id and player_id=new.player_id;
 if channel is not null then perform realtime.send(jsonb_build_object('id',new.id::text,'at',extract(epoch from clock_timestamp())*1000),'success','dock-reactions:'||channel,false);end if;
 return new;exception when others then return new;
end $$;
revoke all on function dock_effects.success_hint() from public,anon,authenticated;
create trigger personal_success_hint after insert on dock_effects.successes for each row execute function dock_effects.success_hint();
