-- ============================================================================
-- Athar (أثر) - Digital Restaurant Menu (FR-01 to FR-15)
-- ============================================================================
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  category text not null check (category in ('مقبلات', 'أطباق رئيسية', 'حلويات', 'مشروبات')),
  price numeric(10,2) not null check (price >= 0),
  description text not null default '' check (char_length(description) <= 300),
  image_url text not null default '' check (char_length(image_url) <= 400),
  is_available boolean not null default true,
  is_featured boolean not null default false,
  tags text[] not null default '{}',
  sort_order int not null default 1,
  created_at timestamptz not null default now()
);

alter table public.menu_items enable row level security;

drop policy if exists "Public read menu_items" on public.menu_items;
create policy "Public read menu_items"
  on public.menu_items for select to anon, authenticated
  using (true);

drop policy if exists "Only admin manages menu_items" on public.menu_items;
create policy "Only admin manages menu_items"
  on public.menu_items for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.menu_items to anon, authenticated;
grant insert, update, delete on public.menu_items to authenticated;

-- Seed initial sample menu items
insert into public.menu_items (name, category, price, description, image_url, is_available, is_featured, tags, sort_order)
values
  ('مشويات مشكلة على الفحم', 'أطباق رئيسية', 240, 'كباب وكفتة وشيش طاووق مع أرز بسمتي وسلطة طحينة', '../assets/images/service-restaurant.webp', true, true, array['الأكثر طلباً'], 1),
  ('باستا ألفريدو بالدجاج', 'أطباق رئيسية', 165, 'مكرونة فيتوتشيني بصوص الكريمة والبارميزان', '../assets/images/work-restaurant.webp', true, false, array[]::text[], 2),
  ('بطاطس مقرمشة بالجبن والهالبينو', 'مقبلات', 75, 'بطاطس ذهبية مع صوص شيدر حار', '../assets/images/service-restaurant.webp', true, false, array['حار', 'نباتي'], 3),
  ('سلطة فتوش لبنانية', 'مقبلات', 60, 'خضروات طازجة مع دبس الرمان وخبز محمص', '../assets/images/work-restaurant.webp', true, false, array['نباتي'], 4),
  ('مولتن كيك شوكولاتة', 'حلويات', 95, 'كيك شوكولاتة دافئ مع آيس كريم فانيليا', '../assets/images/service-restaurant.webp', true, true, array['الأكثر طلباً'], 5),
  ('لاتيه كراميل مثلج', 'مشروبات', 70, 'إسبريسو غني مع حليب بارد وصوص كراميل', '../assets/images/work-restaurant.webp', true, false, array['الأكثر طلباً'], 6)
on conflict do nothing;
