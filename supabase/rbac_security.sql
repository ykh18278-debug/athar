-- ============================================================================
-- Athar (أثر) - Complete Security, RBAC, Audit Log, RLS & Storage Setup
-- ============================================================================
-- Owner: ykh18278@gmail.com (verified email in auth.users)
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Owner & Role-Based Access Control (RBAC) Tables
-- ----------------------------------------------------------------------------
create table if not exists public.admin_roles (
  email text primary key check (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'),
  role text not null default 'admin' check (role in ('admin')),
  can_manage_orders boolean not null default true,
  can_manage_services boolean not null default false,
  can_manage_settings boolean not null default false,
  can_view_audit boolean not null default false,
  created_by text not null default 'ykh18278@gmail.com',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.security_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  action text not null check (char_length(action) between 2 and 80),
  target text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_created on public.security_audit_logs (created_at desc);

-- ----------------------------------------------------------------------------
-- 2. Strict Backend Authorization Helpers (Never trust frontend)
-- ----------------------------------------------------------------------------
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = auth.uid()
      and lower(coalesce(u.email, '')) = lower('ykh18278@gmail.com')
      and u.email_confirmed_at is not null
  );
$$;

create or replace function public.has_permission(perm text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    public.is_owner()
    or exists (
      select 1
      from auth.users u
      join public.admin_roles ar on lower(ar.email) = lower(coalesce(u.email, ''))
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
        and (
          (perm = 'orders' and ar.can_manage_orders)
          or (perm = 'services' and ar.can_manage_services)
          or (perm = 'settings' and ar.can_manage_settings)
          or (perm = 'audit' and ar.can_view_audit)
        )
    );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    public.is_owner()
    or exists (
      select 1
      from auth.users u
      join public.admin_roles ar on lower(ar.email) = lower(coalesce(u.email, ''))
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
    );
$$;

create or replace function public.get_my_role()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  u_email text;
  u_confirmed timestamptz;
  ar_row public.admin_roles%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('role', 'anon', 'permissions', '{}'::jsonb);
  end if;

  select u.email, u.email_confirmed_at
    into u_email, u_confirmed
    from auth.users u
   where u.id = auth.uid();

  if u_confirmed is null then
    return jsonb_build_object('role', 'unverified', 'permissions', '{}'::jsonb);
  end if;

  if lower(coalesce(u_email, '')) = lower('ykh18278@gmail.com') then
    return jsonb_build_object(
      'role', 'owner',
      'email', u_email,
      'permissions', jsonb_build_object(
        'orders', true,
        'services', true,
        'settings', true,
        'audit', true,
        'manage_admins', true
      )
    );
  end if;

  select * into ar_row
    from public.admin_roles
   where lower(email) = lower(coalesce(u_email, ''));

  if found then
    return jsonb_build_object(
      'role', 'admin',
      'email', u_email,
      'permissions', jsonb_build_object(
        'orders', ar_row.can_manage_orders,
        'services', ar_row.can_manage_services,
        'settings', ar_row.can_manage_settings,
        'audit', ar_row.can_view_audit,
        'manage_admins', false
      )
    );
  end if;

  return jsonb_build_object(
    'role', 'user',
    'email', u_email,
    'permissions', jsonb_build_object(
      'orders', false,
      'services', false,
      'settings', false,
      'audit', false,
      'manage_admins', false
    )
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Automatic Audit Log Triggers
-- ----------------------------------------------------------------------------
create or replace function public.log_admin_role_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if TG_OP = 'INSERT' then
    insert into public.security_audit_logs (actor_id, actor_email, action, target, details)
    values (auth.uid(), auth.jwt() ->> 'email', 'ADMIN_ADDED', new.email, to_jsonb(new));
    return new;
  elsif TG_OP = 'UPDATE' then
    insert into public.security_audit_logs (actor_id, actor_email, action, target, details)
    values (auth.uid(), auth.jwt() ->> 'email', 'ADMIN_UPDATED', new.email, to_jsonb(new));
    return new;
  elsif TG_OP = 'DELETE' then
    insert into public.security_audit_logs (actor_id, actor_email, action, target, details)
    values (auth.uid(), auth.jwt() ->> 'email', 'ADMIN_REMOVED', old.email, to_jsonb(old));
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_audit_admin_roles on public.admin_roles;
create trigger trg_audit_admin_roles
  after insert or update or delete on public.admin_roles
  for each row execute function public.log_admin_role_changes();

create or replace function public.log_order_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status or new.admin_notes is distinct from old.admin_notes then
    insert into public.security_audit_logs (actor_id, actor_email, action, target, details)
    values (
      auth.uid(),
      auth.jwt() ->> 'email',
      'ORDER_STATUS_UPDATED',
      new.id::text,
      jsonb_build_object('old_status', old.status, 'new_status', new.status)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_audit_orders_update on public.orders;
create trigger trg_audit_orders_update
  after update on public.orders
  for each row execute function public.log_order_updates();

-- ----------------------------------------------------------------------------
-- 4. Row Level Security (RLS) for RBAC & Audit Logs
-- ----------------------------------------------------------------------------
alter table public.admin_roles enable row level security;
alter table public.security_audit_logs enable row level security;

drop policy if exists "Owner or self reads admin_roles" on public.admin_roles;
create policy "Owner or self reads admin_roles"
  on public.admin_roles for select
  to authenticated
  using (public.is_owner() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "Only owner manages admin_roles" on public.admin_roles;
create policy "Only owner manages admin_roles"
  on public.admin_roles for all
  to authenticated
  using (public.is_owner())
  with check (public.is_owner() and lower(email) <> lower('ykh18278@gmail.com'));

drop policy if exists "Owner or audit-permitted admin reads logs" on public.security_audit_logs;
create policy "Owner or audit-permitted admin reads logs"
  on public.security_audit_logs for select
  to authenticated
  using (public.has_permission('audit'));

drop policy if exists "Authenticated users log own auth events" on public.security_audit_logs;
create policy "Authenticated users log own auth events"
  on public.security_audit_logs for insert
  to authenticated
  with check (actor_id = auth.uid());

-- Update existing policies on orders, services, site_settings to use RBAC permissions
drop policy if exists "Users read own orders or admin reads all" on public.orders;
create policy "Users read own orders or admin reads all"
  on public.orders for select
  to authenticated
  using (auth.uid() = user_id or public.has_permission('orders'));

drop policy if exists "Only admin updates orders" on public.orders;
create policy "Only admin updates orders"
  on public.orders for update
  to authenticated
  using (public.has_permission('orders'))
  with check (public.has_permission('orders'));

drop policy if exists "Only admin deletes orders" on public.orders;
create policy "Only admin deletes orders"
  on public.orders for delete
  to authenticated
  using (public.is_owner());

drop policy if exists "Only admin modifies services" on public.services;
create policy "Only admin modifies services"
  on public.services for all
  to authenticated
  using (public.has_permission('services'))
  with check (public.has_permission('services'));

drop policy if exists "Only admin modifies site settings" on public.site_settings;
create policy "Only admin modifies site settings"
  on public.site_settings for all
  to authenticated
  using (public.has_permission('settings'))
  with check (public.has_permission('settings'));

-- ----------------------------------------------------------------------------
-- 5. Grants
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.orders to authenticated;
grant select on public.services, public.site_settings to anon, authenticated;
grant insert, update, delete on public.services, public.site_settings to authenticated;
grant select, insert, update, delete on public.admin_roles to authenticated;
grant select, insert on public.security_audit_logs to authenticated;
grant execute on function public.get_my_role() to authenticated;
