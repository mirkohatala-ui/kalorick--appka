-- Databáza kalorickej appky (Supabase / Postgres).
-- Každý riadok patrí prihlásenému používateľovi, RLS nedovolí čítať ani meniť cudzie dáta.

create table if not exists public.entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  meal text not null default '',
  name text not null default '',
  amount numeric,
  kcal numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  extra jsonb not null default '{}'::jsonb,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists entries_user_updated on public.entries (user_id, updated_at);

create table if not exists public.weights (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  kg numeric,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table if not exists public.docs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  key text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- updated_at vždy nastaví server (podľa neho sa sťahujú zmeny)
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists entries_touch on public.entries;
create trigger entries_touch before insert or update on public.entries for each row execute function public.touch_updated_at();
drop trigger if exists weights_touch on public.weights;
create trigger weights_touch before insert or update on public.weights for each row execute function public.touch_updated_at();
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before insert or update on public.docs for each row execute function public.touch_updated_at();

alter table public.entries enable row level security;
alter table public.weights enable row level security;
alter table public.docs enable row level security;

drop policy if exists own_entries on public.entries;
create policy own_entries on public.entries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists own_weights on public.weights;
create policy own_weights on public.weights for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists own_docs on public.docs;
create policy own_docs on public.docs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
