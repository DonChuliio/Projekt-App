create unique index fishing_unique_species_name on public.fishing_species(user_id,lower(btrim(name)));
alter table public.fishing_rods add constraint rod_casting_pair check((casting_min is null)=(casting_max is null));
