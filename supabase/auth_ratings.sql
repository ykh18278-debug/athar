-- ============================================================================
-- Athar (أثر) - User Profiles (Unique Username, Phone & Email) + 1-Time Rating
-- ============================================================================

-- 1. User Profiles Table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-zA-Z0-9_]{3,24}$'),
  phone text not null unique check (phone ~ '^\+?[0-9]{8,16}$'),
  email text unique,
  phone_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

grant select, insert, update on public.profiles to authenticated;

-- 2. Safe Availability Check RPC (prevents duplicate usernames & phones)
create or replace function public.check_registration_availability(p_username text, p_phone text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  u_taken boolean;
  p_taken boolean;
begin
  select exists(select 1 from public.profiles where lower(username) = lower(trim(p_username))) into u_taken;
  select exists(select 1 from public.profiles where phone = trim(p_phone)) into p_taken;
  return jsonb_build_object('username_taken', u_taken, 'phone_taken', p_taken);
end;
$$;

grant execute on function public.check_registration_availability(text, text) to anon, authenticated;

-- 3. Safe Username/Phone -> Email Lookup for Password Login
create or replace function public.get_login_email_by_identifier(p_identifier text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select email
    from public.profiles
   where lower(username) = lower(trim(p_identifier))
      or phone = trim(p_identifier)
   limit 1;
$$;

grant execute on function public.get_login_email_by_identifier(text) to anon, authenticated;

-- 4. One-Time Rating Enforcement in Database (1 account = 1 rating per item)
alter table public.testimonials
  add column if not exists item_key text not null default 'athar-service';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'uq_testimonials_user_item'
  ) then
    alter table public.testimonials
      add constraint uq_testimonials_user_item unique (user_id, item_key);
  end if;
end $$;

drop policy if exists "Owner or user deletes testimonial" on public.testimonials;
drop policy if exists "Only owner deletes testimonial" on public.testimonials;
create policy "Only owner deletes testimonial"
  on public.testimonials for delete to authenticated
  using (public.is_admin());
