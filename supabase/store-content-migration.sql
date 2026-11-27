-- Run once on projects that already use schema.sql. Existing catalog data is preserved.
create table if not exists public.store_content (
  id integer primary key default 1 check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists store_content_set_updated_at on public.store_content;
create trigger store_content_set_updated_at
  before update on public.store_content
  for each row execute function public.set_updated_at();

alter table public.store_content enable row level security;
drop policy if exists "Public can read store content" on public.store_content;
create policy "Public can read store content"
  on public.store_content for select to anon, authenticated
  using (true);

grant select on public.store_content to anon, authenticated;
grant all on public.store_content to service_role;
