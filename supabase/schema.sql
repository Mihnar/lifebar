-- Lifebar: baza de date în Supabase.
-- Cum se folosește: Supabase → SQL Editor → New query → lipești tot fișierul → Run.
-- Se poate rula de mai multe ori fără să strice ce există deja.

-- 1. Profilul public din clasament: nume, niveluri, puncte. Îl vede oricine.
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nk text not null check (char_length(nk) between 1 and 24),
  lv jsonb not null default '{"h":1,"s":1,"f":1}',
  tot integer not null default 0 check (tot >= 0),
  tk jsonb not null default '{"h":0,"s":0,"f":0}',
  wk text,
  wp jsonb not null default '{"h":0,"s":0,"f":0}',
  st integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles: oricine citește" on public.profiles;
create policy "profiles: oricine citește" on public.profiles for select using (true);
drop policy if exists "profiles: fiecare își scrie profilul" on public.profiles;
create policy "profiles: fiecare își scrie profilul" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles: fiecare își schimbă profilul" on public.profiles;
create policy "profiles: fiecare își schimbă profilul" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "profiles: fiecare își șterge profilul" on public.profiles;
create policy "profiles: fiecare își șterge profilul" on public.profiles for delete to authenticated using (id = auth.uid());

-- 2. Progresul complet (jurnal, greutate, înălțime). Privat: îl vede doar proprietarul.
create table if not exists public.states (
  id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.states enable row level security;
drop policy if exists "states: doar al meu" on public.states;
create policy "states: doar al meu" on public.states for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- 3. Locurile de meditație. Le vede oricine; fiecare le adaugă și le șterge doar pe ale lui.
create table if not exists public.spots (
  id uuid primary key default gen_random_uuid(),
  author uuid not null default auth.uid() references auth.users on delete cascade,
  nk text not null check (char_length(nk) between 1 and 24),
  title text not null check (char_length(title) between 1 and 60),
  descr text not null default '' check (char_length(descr) <= 280),
  url text not null check (url like 'https://%' and char_length(url) <= 500),
  lat double precision,
  lng double precision,
  photo text check (photo is null or photo ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
  created_at timestamptz not null default now()
);
alter table public.spots enable row level security;
drop policy if exists "spots: oricine citește" on public.spots;
create policy "spots: oricine citește" on public.spots for select using (true);
drop policy if exists "spots: adaugi ca tine" on public.spots;
create policy "spots: adaugi ca tine" on public.spots for insert to authenticated with check (author = auth.uid());
drop policy if exists "spots: ștergi doar ale tale" on public.spots;
create policy "spots: ștergi doar ale tale" on public.spots for delete to authenticated using (author = auth.uid());

-- 4. Rapoarte pentru locuri nepotrivite. Le vezi doar tu, din Table Editor.
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  spot_id uuid not null references public.spots on delete cascade,
  author uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  unique (spot_id, author)
);
alter table public.reports enable row level security;
drop policy if exists "reports: oricine cu cont raportează" on public.reports;
create policy "reports: oricine cu cont raportează" on public.reports for insert to authenticated with check (author = auth.uid());

-- 5. Pozele locurilor: un folder public, max 3 MB pe poză, doar imagini.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('spots', 'spots', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "spots photos: oricine vede" on storage.objects;
create policy "spots photos: oricine vede" on storage.objects for select using (bucket_id = 'spots');
drop policy if exists "spots photos: urci în folderul tău" on storage.objects;
create policy "spots photos: urci în folderul tău" on storage.objects for insert to authenticated
  with check (bucket_id = 'spots' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "spots photos: ștergi din folderul tău" on storage.objects;
create policy "spots photos: ștergi din folderul tău" on storage.objects for delete to authenticated
  using (bucket_id = 'spots' and (storage.foldername(name))[1] = auth.uid()::text);

-- 6. Ștergerea contului din aplicație (cerută de GDPR). Șterge utilizatorul și tot ce ține de el.
create or replace function public.delete_me()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
