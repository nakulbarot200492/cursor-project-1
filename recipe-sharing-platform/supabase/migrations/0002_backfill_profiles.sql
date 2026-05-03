-- ============================================================
-- STEP 1: Fix the broken trigger (had 4 values for 3 columns)
-- This ensures new signups correctly save their display name
-- ============================================================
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
      nullif(trim(new.raw_user_meta_data->>'username'), ''),
      'user_' || substr(replace(new.id::text, '-', ''), 1, 8)
    ),
    nullif(trim(new.raw_user_meta_data->>'full_name'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ============================================================
-- STEP 2: Update existing profiles with real display names
-- from auth.users metadata (username + full_name from signup)
-- ============================================================
update public.profiles p
set
  username  = coalesce(
                nullif(trim(u.raw_user_meta_data->>'username'), ''),
                p.username
              ),
  full_name = coalesce(
                nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
                p.full_name
              )
from auth.users u
where p.id = u.id;

-- ============================================================
-- STEP 3: Insert profiles for any recipe creators that still
-- have no profile row at all (safe fallback, no auth.users needed)
-- ============================================================
insert into public.profiles (id, username, full_name)
select distinct
  r.user_id                                                    as id,
  'user_' || substr(replace(r.user_id::text, '-', ''), 1, 8)  as username,
  null                                                         as full_name
from public.recipes r
left join public.profiles p on p.id = r.user_id
where p.id is null
on conflict (id) do nothing;
