-- Owner dashboard setup for Refine Studio.
--
-- Run this once in the Supabase SQL editor. It only adds new things. If any of
-- these tables already exist it stops and changes nothing.

begin;

do $$
declare
  existing text;
begin
  select string_agg(tablename, ', ') into existing
  from pg_tables
  where schemaname = 'public'
    and tablename in ('admin_users', 'images', 'image_slots', 'service_details', 'stylists');

  if existing is not null then
    raise exception 'Setup stopped, nothing was changed. These tables already exist: %', existing;
  end if;

  if exists (select 1 from storage.buckets where id = 'site-images') then
    raise exception 'Setup stopped, nothing was changed. A storage bucket named site-images already exists.';
  end if;
end
$$;

-- ---------------------------------------------------------------- Admins

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- No policies on purpose: the list can only be changed from the Supabase dashboard.
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------- Content

create table public.stylists (
  id text primary key default gen_random_uuid()::text,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  role text check (char_length(role) <= 80),
  bio text check (char_length(bio) <= 500),
  phone text check (phone ~ '^[0-9+() .-]{7,25}$'),
  booking_url text check (booking_url ~ '^https://[^[:space:]]+$' and char_length(booking_url) <= 2000),
  booking_platform text check (char_length(booking_platform) <= 40),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.images (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  created_at timestamptz not null default now()
);

-- One row per photo spot the owner has changed. A spot with no row still shows
-- the photo that ships with the site. A row with no image means it was removed.
create table public.image_slots (
  key text primary key check (char_length(key) <= 200),
  section text not null check (section in ('logo', 'hero', 'about', 'services', 'gallery', 'stylists')),
  position integer not null default 0,
  image_id uuid references public.images (id) on delete restrict,
  stylist_id text references public.stylists (id) on delete cascade,
  updated_at timestamptz not null default now(),
  constraint image_slots_stylist_section_check check ((section = 'stylists') = (stylist_id is not null))
);

create index image_slots_image_id_idx on public.image_slots (image_id);
create index image_slots_stylist_id_idx on public.image_slots (stylist_id);

-- One row per service the owner has edited. A service with no row, or a null price or
-- duration, still shows what ships with the site. A blank price or duration is hidden.
create table public.service_details (
  service_id text primary key check (char_length(service_id) <= 200),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  price text check (char_length(price) <= 40),
  duration text check (char_length(duration) <= 40),
  updated_at timestamptz not null default now()
);

alter table public.stylists enable row level security;
alter table public.images enable row level security;
alter table public.image_slots enable row level security;
alter table public.service_details enable row level security;

revoke all on public.stylists, public.images, public.image_slots, public.service_details from anon, authenticated;
grant select on public.stylists, public.images, public.image_slots, public.service_details to anon, authenticated;
grant insert, update, delete on public.stylists, public.images, public.image_slots, public.service_details to authenticated;

create policy "Anyone can view stylists" on public.stylists for select to anon, authenticated using (true);
create policy "Admins can add stylists" on public.stylists for insert to authenticated with check ((select public.is_admin()));
create policy "Admins can edit stylists" on public.stylists for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins can delete stylists" on public.stylists for delete to authenticated using ((select public.is_admin()));

create policy "Anyone can view images" on public.images for select to anon, authenticated using (true);
create policy "Admins can add images" on public.images for insert to authenticated with check ((select public.is_admin()));
create policy "Admins can edit images" on public.images for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins can delete images" on public.images for delete to authenticated using ((select public.is_admin()));

create policy "Anyone can view image slots" on public.image_slots for select to anon, authenticated using (true);
create policy "Admins can add image slots" on public.image_slots for insert to authenticated with check ((select public.is_admin()));
create policy "Admins can edit image slots" on public.image_slots for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins can delete image slots" on public.image_slots for delete to authenticated using ((select public.is_admin()));

create policy "Anyone can view service details" on public.service_details for select to anon, authenticated using (true);
create policy "Admins can add service details" on public.service_details for insert to authenticated with check ((select public.is_admin()));
create policy "Admins can edit service details" on public.service_details for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins can delete service details" on public.service_details for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------- Photo storage

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Admins can view site images" on storage.objects for select to authenticated
  using (bucket_id = 'site-images' and (select public.is_admin()));
create policy "Admins can upload site images" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-images' and (select public.is_admin()));
create policy "Admins can delete site images" on storage.objects for delete to authenticated
  using (bucket_id = 'site-images' and (select public.is_admin()));

-- ---------------------------------------------------------------- Current stylists
-- Lily and Dahayra have no phone here because the numbers on the old site were placeholders.

insert into public.stylists (id, name, role, bio, phone, booking_url, booking_platform, sort_order) values
  ('stylist1', 'Yanet Mendoza', 'Senior Stylist', 'Haircuts, beard trims, kids haircuts', '(432) 385-9381', 'https://booksy.com/en-us/92903_yanet-kutz_barber-shop_36585_odessa#ba_s=sh_1', 'Booksy', 1),
  ('stylist2', 'Jose Luis Sanchez', 'Barber', 'Male haircuts, beard trims, kids haircuts', '(432) 813-6873', 'https://booksy.com/en-us/1132148_joseluis-sanchez_barber-shop_36585_odessa#ba_s=sh_1', 'Booksy', 2),
  ('stylist3', 'Lily Gallegos', 'Nail Technician', 'Manicures, pedicures, nail art', null, 'https://booksy.com/en-us/1408726_refine-studio_nail-salon_36585_odessa', 'Booksy', 3),
  ('stylist4', 'Pam Chavez', 'Barber', 'Male haircuts, beard trims', '(432) 853-6030', 'https://booksy.com/en-us/1290693_pam_barber-shop_36585_odessa#ba_s=sr_1', 'Booksy', 4),
  ('stylist5', 'Dahayra Arellano', 'Lash Artist, Cosmetologist', 'Lash extensions, cosmetology', null, 'https://glambydee1993.glossgenius.com/services', 'GlossGenius', 5),
  ('stylist6', 'Destanie Bejarano', 'Hair Stylist', 'Haircuts', '(432) 225-2899', null, null, 6);

commit;
