-- ============================================================================
-- Athar (أثر) - Real Client Testimonials (Star Ratings)
-- ============================================================================
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  author_name text not null check (char_length(trim(author_name)) between 2 and 80),
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(trim(comment)) between 5 and 600),
  created_at timestamptz not null default now()
);

alter table public.testimonials enable row level security;

drop policy if exists "Public read testimonials" on public.testimonials;
create policy "Public read testimonials"
  on public.testimonials for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users insert own testimonial" on public.testimonials;
create policy "Authenticated users insert own testimonial"
  on public.testimonials for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Owner or user deletes testimonial" on public.testimonials;
create policy "Owner or user deletes testimonial"
  on public.testimonials for delete
  to authenticated
  using (auth.uid() = user_id or public.is_owner());

grant select on public.testimonials to anon, authenticated;
grant insert, delete on public.testimonials to authenticated;
