-- CalRepas initial user-owned data model.
-- Every client-facing table is protected by RLS. Server-owned tables are read-only to clients.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  first_name text not null default '',
  sex text not null check (sex in ('female', 'male')),
  age integer not null check (age between 18 and 120),
  height_cm numeric(5,1) not null check (height_cm between 100 and 250),
  current_weight_kg numeric(6,2) not null check (current_weight_kg between 30 and 300),
  target_weight_kg numeric(6,2) not null check (target_weight_kg between 30 and 300),
  activity_level text not null check (activity_level in ('sedentary', 'light', 'moderate', 'very_active')),
  goal text not null check (goal in ('lose', 'maintain', 'gain')),
  daily_kcal integer not null check (daily_kcal between 500 and 5000),
  carbs_g numeric(6,1) not null check (carbs_g between 0 and 500),
  protein_g numeric(6,1) not null check (protein_g between 0 and 500),
  fat_g numeric(6,1) not null check (fat_g between 0 and 300),
  water_goal_ml integer not null default 2000 check (water_goal_ml between 250 and 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  meal_date date not null default current_date,
  meal_time time not null default localtime,
  portions numeric(5,2) not null default 1 check (portions between 0.1 and 20),
  photo_path text,
  source text not null check (source in ('photo', 'barcode', 'describe', 'food')),
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  grams numeric(8,2) not null check (grams >= 0 and grams <= 100000),
  kcal_per_100g numeric(8,2) not null check (kcal_per_100g >= 0),
  carbs_per_100g numeric(8,2) not null check (carbs_per_100g >= 0),
  protein_per_100g numeric(8,2) not null check (protein_per_100g >= 0),
  fat_per_100g numeric(8,2) not null check (fat_per_100g >= 0),
  created_at timestamptz not null default now(),
  foreign key (meal_id, user_id) references public.meals(id, user_id) on delete cascade
);

create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  is_recipe boolean not null default false,
  serving_label text not null default 'portion',
  serving_grams numeric(8,2) not null check (serving_grams > 0),
  photo_path text,
  kcal numeric(8,2) not null check (kcal >= 0),
  carbs_g numeric(8,2) not null check (carbs_g >= 0),
  protein_g numeric(8,2) not null check (protein_g >= 0),
  fat_g numeric(8,2) not null check (fat_g >= 0),
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.recipe_items (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  grams numeric(8,2) not null check (grams > 0),
  kcal_per_100g numeric(8,2) not null check (kcal_per_100g >= 0),
  carbs_per_100g numeric(8,2) not null check (carbs_per_100g >= 0),
  protein_per_100g numeric(8,2) not null check (protein_per_100g >= 0),
  fat_per_100g numeric(8,2) not null check (fat_per_100g >= 0),
  created_at timestamptz not null default now(),
  foreign key (recipe_id, user_id) references public.foods(id, user_id) on delete cascade
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null check (entity_type in ('meal', 'food')),
  entity_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, entity_type, entity_id)
);

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  consumed_ml integer not null default 0 check (consumed_ml between 0 and 20000),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  weight_kg numeric(6,2) not null check (weight_kg between 20 and 500),
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  purpose text not null check (purpose in ('photo', 'description', 'correction')),
  model text not null,
  success boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_customer_id text,
  product_id text not null,
  status text not null,
  current_period_end timestamptz,
  updated_at timestamptz not null default now(),
  unique (provider, provider_customer_id, product_id)
);

create index if not exists meals_user_date_idx on public.meals(user_id, meal_date desc);
create index if not exists meal_items_meal_user_idx on public.meal_items(meal_id, user_id);
create index if not exists foods_user_created_idx on public.foods(user_id, created_at desc);
create index if not exists recipe_items_recipe_user_idx on public.recipe_items(recipe_id, user_id);
create index if not exists favorites_user_idx on public.favorites(user_id, entity_type);
create index if not exists weight_logs_user_date_idx on public.weight_logs(user_id, log_date desc);
create index if not exists ai_usage_user_created_idx on public.ai_usage(user_id, created_at desc);
create index if not exists subscriptions_user_idx on public.subscriptions(user_id);

alter table public.profiles enable row level security;
alter table public.meals enable row level security;
alter table public.meal_items enable row level security;
alter table public.foods enable row level security;
alter table public.recipe_items enable row level security;
alter table public.favorites enable row level security;
alter table public.water_logs enable row level security;
alter table public.weight_logs enable row level security;
alter table public.ai_usage enable row level security;
alter table public.subscriptions enable row level security;

revoke all on public.profiles, public.meals, public.meal_items, public.foods,
  public.recipe_items, public.favorites, public.water_logs, public.weight_logs,
  public.ai_usage, public.subscriptions from anon, authenticated;

grant select, insert, update, delete on public.profiles, public.meals, public.meal_items,
  public.foods, public.recipe_items, public.favorites, public.water_logs, public.weight_logs
  to authenticated;
grant select on public.ai_usage, public.subscriptions to authenticated;

create policy "profiles_select_own" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles_delete_own" on public.profiles for delete to authenticated
  using ((select auth.uid()) = id);

create policy "meals_select_own" on public.meals for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "meals_insert_own" on public.meals for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "meals_update_own" on public.meals for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "meals_delete_own" on public.meals for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "meal_items_select_own" on public.meal_items for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "meal_items_insert_own" on public.meal_items for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "meal_items_update_own" on public.meal_items for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "meal_items_delete_own" on public.meal_items for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "foods_select_own" on public.foods for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "foods_insert_own" on public.foods for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "foods_update_own" on public.foods for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "foods_delete_own" on public.foods for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "recipe_items_select_own" on public.recipe_items for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "recipe_items_insert_own" on public.recipe_items for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "recipe_items_update_own" on public.recipe_items for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "recipe_items_delete_own" on public.recipe_items for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "favorites_select_own" on public.favorites for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "favorites_insert_own" on public.favorites for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "favorites_delete_own" on public.favorites for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "water_logs_select_own" on public.water_logs for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "water_logs_insert_own" on public.water_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "water_logs_update_own" on public.water_logs for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "water_logs_delete_own" on public.water_logs for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "weight_logs_select_own" on public.weight_logs for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "weight_logs_insert_own" on public.weight_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "weight_logs_update_own" on public.weight_logs for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "weight_logs_delete_own" on public.weight_logs for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "ai_usage_select_own" on public.ai_usage for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "subscriptions_select_own" on public.subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'meal-photos',
  'meal-photos',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "meal_photos_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "meal_photos_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "meal_photos_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "meal_photos_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
