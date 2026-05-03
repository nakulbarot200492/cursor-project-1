-- Recipe Sharing Platform - Minimal Schema
-- Only two tables: profiles and recipes

create extension if not exists "pgcrypto";

-- =========================
-- TABLES
-- =========================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(trim(username)) between 3 and 30),
  full_name text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 120),
  ingredients jsonb not null check (jsonb_typeof(ingredients) = 'array'),
  instructions text[] not null,
  cooking_time integer not null check (cooking_time > 0 and cooking_time <= 1440),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  category text not null check (char_length(trim(category)) between 2 and 40)
);

create index if not exists idx_recipes_user_id on public.recipes (user_id);
create index if not exists idx_recipes_created_at on public.recipes (created_at desc);

-- =========================
-- TRIGGERS
-- =========================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, full_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
      'user_' || substr(replace(new.id::text, '-', ''), 1, 8)
    ),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- =========================
-- RLS
-- =========================

alter table public.profiles enable row level security;
alter table public.recipes enable row level security;

drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
create policy "Public profiles are viewable by everyone"
on public.profiles
for select
to public
using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "recipes readable by everyone" on public.recipes;
create policy "recipes readable by everyone"
on public.recipes
for select
to public
using (true);

drop policy if exists "users can insert own recipes" on public.recipes;
create policy "users can insert own recipes"
on public.recipes
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "users can update own recipes" on public.recipes;
create policy "users can update own recipes"
on public.recipes
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "users can delete own recipes" on public.recipes;
create policy "users can delete own recipes"
on public.recipes
for delete
to authenticated
using (auth.uid() = user_id);
