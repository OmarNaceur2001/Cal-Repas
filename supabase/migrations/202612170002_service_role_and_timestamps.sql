-- Ensure Edge Functions using the server-only service_role can access owned data.
grant all on public.profiles, public.meals, public.meal_items, public.foods,
  public.recipe_items, public.favorites, public.water_logs, public.weight_logs,
  public.ai_usage, public.subscriptions to service_role;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists meals_set_updated_at on public.meals;
create trigger meals_set_updated_at before update on public.meals
  for each row execute function public.set_updated_at();

drop trigger if exists foods_set_updated_at on public.foods;
create trigger foods_set_updated_at before update on public.foods
  for each row execute function public.set_updated_at();

drop trigger if exists water_logs_set_updated_at on public.water_logs;
create trigger water_logs_set_updated_at before update on public.water_logs
  for each row execute function public.set_updated_at();

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();
