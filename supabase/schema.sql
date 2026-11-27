create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  price numeric(12, 2) not null check (price >= 0),
  category_id uuid not null references public.categories(id) on delete restrict,
  image_url text,
  availability text not null default 'available'
    check (availability in ('available', 'low', 'sold-out')),
  badge text check (badge is null or badge in ('new', 'featured', 'sale', 'bestseller')),
  is_demo boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_id_idx
  on public.products(category_id);
create index if not exists products_public_sort_idx
  on public.products(is_active, sort_order);

create table if not exists public.shop_settings (
  id integer primary key default 1 check (id = 1),
  whatsapp_number text not null default '',
  instagram_url text not null default '',
  facebook_url text not null default '',
  contact_email text not null default '',
  contact_city text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.store_content (
  id integer primary key default 1 check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists shop_settings_set_updated_at on public.shop_settings;
create trigger shop_settings_set_updated_at
  before update on public.shop_settings
  for each row execute function public.set_updated_at();

drop trigger if exists store_content_set_updated_at on public.store_content;
create trigger store_content_set_updated_at
  before update on public.store_content
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.shop_settings enable row level security;
alter table public.store_content enable row level security;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories for select to anon, authenticated
  using (true);

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select to anon, authenticated
  using (is_active = true);

drop policy if exists "Public can read shop settings" on public.shop_settings;
create policy "Public can read shop settings"
  on public.shop_settings for select to anon, authenticated
  using (true);

drop policy if exists "Public can read store content" on public.store_content;
create policy "Public can read store content"
  on public.store_content for select to anon, authenticated
  using (true);

grant select on public.categories, public.products, public.shop_settings, public.store_content
  to anon, authenticated;
grant all on public.categories, public.products, public.shop_settings, public.store_content
  to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'catalog',
  'catalog',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read catalog images" on storage.objects;
create policy "Public can read catalog images"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'catalog');
