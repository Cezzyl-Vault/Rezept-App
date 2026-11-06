-- ══════════════════════════════════════════════════════════
--  Rezept-App · Update 4: gemerkte Reihenfolge der Einkaufsliste
-- ══════════════════════════════════════════════════════════
--  Einmal im Supabase-Dashboard unter "SQL Editor" einfügen und "Run" klicken.
--  Darf mehrfach ausgeführt werden. Neuinstallationen brauchen das nicht
--  (setup.sql enthält es schon).
--
--  Pro Produkt (vereinfachter Name, z. B. "banan") merkt sich der Haushalt,
--  an welche Stelle es in der Einkaufsliste geschoben wurde.

create table if not exists public.reihenfolge (
  haushalt_id uuid not null references public.haushalte on delete cascade,
  id text not null,               -- Produkt-Schlüssel
  position double precision not null,
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now(),
  primary key (haushalt_id, id)
);

alter table public.reihenfolge enable row level security;

drop policy if exists "haushalt" on public.reihenfolge;
create policy "haushalt" on public.reihenfolge for all to authenticated
  using (haushalt_id = public.mein_haushalt())
  with check (haushalt_id = public.mein_haushalt());

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reihenfolge') then
    alter publication supabase_realtime add table public.reihenfolge;
  end if;
end $$;
