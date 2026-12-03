-- Схема базы данных для «Помощник ВАЗ-21099» (Supabase / PostgreSQL)
-- Скопируй и выполни этот скрипт в Supabase -> SQL Editor -> New query

create table if not exists car_profile (
  id text primary key default 'vaz-21099',
  title text not null default 'ВАЗ-21099 (Карбюратор, низкая панель)',
  mileage integer not null default 148500,
  engine text not null default '21083 (1.5 л, 8 кл, карбюратор Солекс)',
  panel text not null default 'Низкая панель (2108)',
  fuse_box text not null default '17.3722 (старый) / 2114-3722010 (новый)',
  specs jsonb not null default '[]'::jsonb,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists guides (
  id text primary key,
  title text not null,
  category text not null,
  status text not null default 'planned',
  warnings text not null default '',
  tools jsonb not null default '[]'::jsonb,
  parts jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  video_links jsonb not null default '[]'::jsonb,
  photos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists service_logs (
  id text primary key,
  date text not null,
  mileage integer not null,
  category text not null,
  title text not null,
  brand text not null default '',
  part_code text not null default '',
  price integer not null default 0,
  notes text not null default '',
  guide_id text,
  created_at timestamptz not null default now()
);

create table if not exists trunk_parts (
  id text primary key,
  name text not null,
  part_code text not null default '',
  brand text not null default '',
  category text not null,
  quantity integer not null default 1,
  in_stock boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- Для простого личного приложения на двоих (без сложной регистрации)
-- открываем доступ по anon / publishable-ключу вашего проекта.
grant usage on schema public to anon, authenticated;
grant all on table car_profile, guides, service_logs, trunk_parts to anon, authenticated;

alter table car_profile enable row level security;
alter table guides enable row level security;
alter table service_logs enable row level security;
alter table trunk_parts enable row level security;

drop policy if exists "Allow all car_profile" on car_profile;
create policy "Allow all car_profile" on car_profile for all using (true) with check (true);

drop policy if exists "Allow all guides" on guides;
create policy "Allow all guides" on guides for all using (true) with check (true);

drop policy if exists "Allow all service_logs" on service_logs;
create policy "Allow all service_logs" on service_logs for all using (true) with check (true);

drop policy if exists "Allow all trunk_parts" on trunk_parts;
create policy "Allow all trunk_parts" on trunk_parts for all using (true) with check (true);

-- Бакет для фоток из гаража
insert into storage.buckets (id, name, public)
values ('guide-photos', 'guide-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public read guide-photos" on storage.objects;
create policy "Public read guide-photos" on storage.objects
  for select using (bucket_id = 'guide-photos');

drop policy if exists "Public insert guide-photos" on storage.objects;
create policy "Public insert guide-photos" on storage.objects
  for insert with check (bucket_id = 'guide-photos');

drop policy if exists "Public delete guide-photos" on storage.objects;
create policy "Public delete guide-photos" on storage.objects
  for delete using (bucket_id = 'guide-photos');
