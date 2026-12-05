-- ============================================================================
-- Athar (أثر) - Complete Supabase Database, RLS, Rate-Limiting & Storage Setup
-- ============================================================================
-- IMPORTANT:
-- Replace 'ADMIN_EMAIL@gmail.com' below (in is_admin()) with your real Gmail
-- address before running this script in the Supabase SQL Editor.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Helper: Strict Verified Single-Admin Check
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ykh18278@gmail.com')
    and coalesce((auth.jwt() ->> 'email_verified')::boolean, false) = true;
$$;

-- ----------------------------------------------------------------------------
-- 2. Tables
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  user_email text not null,
  client_name text not null check (char_length(trim(client_name)) between 2 and 100),
  whatsapp_number text not null check (whatsapp_number ~ '^\+?[0-9]{8,16}$'),
  website_type text not null check (website_type in ('restaurant', 'portfolio', 'teacher')),
  preferred_colors text not null default '' check (char_length(preferred_colors) <= 120),
  description text not null check (char_length(trim(description)) between 10 and 2000),
  deadline date check (deadline is null or deadline >= current_date),
  logo_path text check (logo_path is null or char_length(logo_path) <= 300),
  status text not null default 'جديد' check (status in ('جديد', 'قيد التنفيذ', 'تم التسليم')),
  admin_notes text not null default '' check (char_length(admin_notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user_created
  on public.orders (user_id, created_at desc);

create table if not exists public.services (
  slug text primary key check (slug in ('restaurant', 'portfolio', 'teacher')),
  title text not null check (char_length(trim(title)) between 2 and 120),
  subtitle text not null check (char_length(trim(subtitle)) between 2 and 240),
  features jsonb not null default '[]'::jsonb,
  price_label text not null check (char_length(trim(price_label)) between 1 and 80),
  image_url text not null check (char_length(trim(image_url)) between 1 and 300),
  theme_color text not null check (theme_color ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order int not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Triggers: updated_at + Input Sanitization + DB Rate Limiting
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists trg_services_updated_at on public.services;
create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

create or replace function public.enforce_order_insert_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count int;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED: يجب تسجيل الدخول أولاً.';
  end if;

  -- Force ownership and initial status server-side
  new.user_id := auth.uid();
  new.user_email := coalesce(auth.jwt() ->> 'email', '');
  new.status := 'جديد';
  new.admin_notes := '';
  new.client_name := trim(new.client_name);
  new.description := trim(new.description);
  new.whatsapp_number := regexp_replace(trim(new.whatsapp_number), '[\s\-()]', '', 'g');

  -- Rate limit: max 3 orders per hour per user (admin exempt for testing)
  if not public.is_admin() then
    select count(*)
      into recent_count
      from public.orders
     where user_id = auth.uid()
       and created_at > now() - interval '1 hour';

    if recent_count >= 3 then
      raise exception 'RATE_LIMIT_EXCEEDED: يمكنك إرسال 3 طلبات كحد أقصى في الساعة الواحدة.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_orders_insert_rules on public.orders;
create trigger trg_orders_insert_rules
  before insert on public.orders
  for each row execute function public.enforce_order_insert_rules();

-- ----------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.orders enable row level security;
alter table public.services enable row level security;
alter table public.site_settings enable row level security;

-- Orders policies
drop policy if exists "Users read own orders or admin reads all" on public.orders;
create policy "Users read own orders or admin reads all"
  on public.orders for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Authenticated users insert own orders" on public.orders;
create policy "Authenticated users insert own orders"
  on public.orders for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Only admin updates orders" on public.orders;
create policy "Only admin updates orders"
  on public.orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admin deletes orders" on public.orders;
create policy "Only admin deletes orders"
  on public.orders for delete
  to authenticated
  using (public.is_admin());

-- Services policies (public read, admin write)
drop policy if exists "Public read services" on public.services;
create policy "Public read services"
  on public.services for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admin modifies services" on public.services;
create policy "Only admin modifies services"
  on public.services for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Site settings policies (public read, admin write)
drop policy if exists "Public read site settings" on public.site_settings;
create policy "Public read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admin modifies site settings" on public.site_settings;
create policy "Only admin modifies site settings"
  on public.site_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. Storage Bucket & RLS for Client Logos/Images
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'order-files',
  'order-files',
  false,
  2097152, -- 2 MB max
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
on conflict (id) do update
set public = false,
    file_size_limit = 2097152,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

drop policy if exists "Users upload to own folder" on storage.objects;
create policy "Users upload to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'order-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users view own files or admin views all" on storage.objects;
create policy "Users view own files or admin views all"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'order-files'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "Users delete own files or admin deletes" on storage.objects;
create policy "Users delete own files or admin deletes"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'order-files'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- ----------------------------------------------------------------------------
-- 6. Seed Default Services & Site Settings
-- ----------------------------------------------------------------------------
insert into public.services (slug, title, subtitle, features, price_label, image_url, theme_color, sort_order)
values
  (
    'restaurant',
    'مواقع المطاعم والكافيهات',
    'منيو رقمي جذاب يسهّل على عملائك الطلب مباشرة عبر واتساب',
    '["منيو تفاعلي بالأسعار والصور", "زر طلب مباشر عبر واتساب", "خريطة وموقع المطعم وساعات العمل", "تصميم متجاوب وسريع على الموبايل"]'::jsonb,
    'تبدأ من 2500 ج.م',
    './assets/images/service-restaurant.webp',
    '#1E3A5F',
    1
  ),
  (
    'portfolio',
    'مواقع البورتفوليو الشخصية',
    'اعرض أعمالك ومهاراتك بشكل احترافي يترك انطباعاً قوياً',
    '["معرض أعمال منظم بتفاصيل كل مشروع", "نبذة شخصية احترافية وسيرة ذاتية", "روابط التواصل ونموذج مراسلة سريع", "هوية بصرية تعكس شخصيتك"]'::jsonb,
    'تبدأ من 2000 ج.م',
    './assets/images/service-portfolio.webp',
    '#2B2F6B',
    2
  ),
  (
    'teacher',
    'مواقع المدرسين والسناتر التعليمية',
    'نظم مواعيد حصصك، حجوزات الطلاب، ومذكرات المراجعة في مكان واحد',
    '["جداول الحصص والمجموعات الدراسية", "نموذج حجز حصص أونلاين أو بالسنتر", "قسم تحميل المذكرات والملخصات", "تنبيهات ومعلومات التواصل للطلاب وأولياء الأمور"]'::jsonb,
    'تبدأ من 2800 ج.م',
    './assets/images/service-teacher.webp',
    '#1F4E79',
    3
  )
on conflict (slug) do nothing;

insert into public.site_settings (key, value)
values (
  'general',
  '{
    "hero_headline": "أثر.. موقعك اللي بيسيب علامة",
    "hero_subtitle": "بنصمم مواقع سريعة وشيك، تشتغل على الموبايل والتابلت والكمبيوتر",
    "hero_cta": "اطلب موقعك",
    "primary_color": "#14315C",
    "accent_color": "#D9A566",
    "contact_whatsapp": "+201000000000",
    "contact_email": "hello@athar-web.example"
  }'::jsonb
)
on conflict (key) do nothing;
