-- the fitting room: initial schema
-- Vocabulary: see CONTEXT.md. Writes to stores, catalog_entries, profiles and looks
-- happen on the server with the secret key; browsers only read their own rows.

-- Invite List: who may become a User, and with which role.
create table public.invites (
  email text primary key check (email = lower(email)),
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  base_photo_path text,
  base_photo_minor boolean not null default false,
  model_settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  place_id text not null unique,
  name text not null,
  area text not null check (area in ('canggu', 'pererenan', 'seseh')),
  lat double precision not null,
  lng double precision not null,
  website text not null,
  maps_url text,
  thumbnail_url text,
  vibe_tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.catalog_entries (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  kind text not null check (kind in ('garment', 'outfit_shot')),
  category text check (category in ('top', 'bottom', 'dress', 'one-piece', 'set', 'outerwear', 'swimwear')),
  swimwear boolean not null default false,
  colors text[] not null default '{}',
  description text not null default '',
  image_url text not null,
  source text not null check (source in ('website', 'maps')),
  product_url text,
  position int not null default 0,
  created_at timestamptz not null default now(),
  constraint garment_has_category check ((kind = 'garment') = (category is not null))
);
create index catalog_entries_store_id_idx on public.catalog_entries (store_id, position);

create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  store_id uuid not null references public.stores (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, store_id)
);
create index favorites_store_id_idx on public.favorites (store_id);

-- Every attempt is a row; only status 'ok' rows are Looks the User sees and counts.
create table public.looks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  store_id uuid not null references public.stores (id) on delete cascade,
  entry_ids uuid[] not null,
  status text not null check (status in ('ok', 'refused', 'failed')),
  image_path text,
  error text,
  provider text not null,
  model text not null,
  duration_ms int not null,
  cost_usd numeric(10, 5),
  created_at timestamptz not null default now(),
  constraint ok_has_image check ((status = 'ok') = (image_path is not null))
);
create index looks_user_created_idx on public.looks (user_id, created_at desc);
create index looks_store_id_idx on public.looks (store_id);

-- Row level security
alter table public.invites enable row level security;
alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.catalog_entries enable row level security;
alter table public.favorites enable row level security;
alter table public.looks enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "stores: read" on public.stores
  for select to authenticated using (true);

create policy "catalog: read" on public.catalog_entries
  for select to authenticated using (true);

create policy "favorites: read own" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "favorites: add own" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "favorites: remove own" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "looks: read own" on public.looks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "looks: delete own" on public.looks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Data API grants (explicit; anon gets nothing)
revoke all on public.invites, public.profiles, public.stores, public.catalog_entries, public.favorites, public.looks from anon, authenticated;
grant select on public.profiles, public.stores, public.catalog_entries to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, delete on public.looks to authenticated;

-- Storage: 'catalog' is public product imagery; 'private' holds Base Photos and Looks per User folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('catalog', 'catalog', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('private', 'private', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "private: read own folder" on storage.objects
  for select to authenticated
  using (bucket_id = 'private' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "private: upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'private' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "private: delete own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'private' and (storage.foldername(name))[1] = (select auth.uid())::text);
