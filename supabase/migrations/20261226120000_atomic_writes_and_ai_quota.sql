-- Keep related meal/recipe writes atomic and serialize each user's AI quota reservation.

create or replace function public.update_meal_with_items(
  p_meal_id uuid,
  p_name text,
  p_meal_type text,
  p_meal_date date,
  p_portions numeric,
  p_is_favorite boolean,
  p_items jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 200 then
    raise exception 'Invalid meal items';
  end if;

  update public.meals
  set name = p_name,
      meal_type = p_meal_type,
      meal_date = p_meal_date,
      portions = p_portions,
      is_favorite = p_is_favorite
  where id = p_meal_id and user_id = auth.uid();
  if not found then
    raise exception 'Meal not found';
  end if;

  delete from public.meal_items
  where meal_id = p_meal_id and user_id = auth.uid();

  insert into public.meal_items (
    id, meal_id, user_id, name, grams, count,
    kcal_per_100g, carbs_per_100g, protein_per_100g, fat_per_100g
  )
  select item.id, p_meal_id, auth.uid(), item.name, item.grams, item."count",
         item.kcal_per_100g, item.carbs_per_100g, item.protein_per_100g, item.fat_per_100g
  from jsonb_to_recordset(p_items) as item(
    id uuid, name text, grams numeric, "count" integer,
    kcal_per_100g numeric, carbs_per_100g numeric,
    protein_per_100g numeric, fat_per_100g numeric
  );
end;
$$;

revoke all on function public.update_meal_with_items(uuid, text, text, date, numeric, boolean, jsonb)
  from public, anon;
grant execute on function public.update_meal_with_items(uuid, text, text, date, numeric, boolean, jsonb)
  to authenticated;

create or replace function public.save_food_with_ingredients(
  p_food_id uuid,
  p_name text,
  p_is_recipe boolean,
  p_serving_label text,
  p_serving_grams numeric,
  p_kcal numeric,
  p_carbs_g numeric,
  p_protein_g numeric,
  p_fat_g numeric,
  p_is_favorite boolean,
  p_ingredients jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_ingredients is null or jsonb_typeof(p_ingredients) <> 'array' or jsonb_array_length(p_ingredients) > 200 then
    raise exception 'Invalid recipe ingredients';
  end if;

  insert into public.foods (
    id, user_id, name, is_recipe, serving_label, serving_grams,
    kcal, carbs_g, protein_g, fat_g, is_favorite
  ) values (
    p_food_id, auth.uid(), p_name, p_is_recipe, p_serving_label, p_serving_grams,
    p_kcal, p_carbs_g, p_protein_g, p_fat_g, p_is_favorite
  )
  on conflict (id) do update
  set name = excluded.name,
      is_recipe = excluded.is_recipe,
      serving_label = excluded.serving_label,
      serving_grams = excluded.serving_grams,
      kcal = excluded.kcal,
      carbs_g = excluded.carbs_g,
      protein_g = excluded.protein_g,
      fat_g = excluded.fat_g,
      is_favorite = excluded.is_favorite
  where public.foods.user_id = auth.uid();

  if not exists (
    select 1 from public.foods where id = p_food_id and user_id = auth.uid()
  ) then
    raise exception 'Food not found';
  end if;

  delete from public.recipe_items
  where recipe_id = p_food_id and user_id = auth.uid();

  if p_is_recipe then
    insert into public.recipe_items (
      id, recipe_id, user_id, name, grams, count,
      kcal_per_100g, carbs_per_100g, protein_per_100g, fat_per_100g
    )
    select item.id, p_food_id, auth.uid(), item.name, item.grams, item."count",
           item.kcal_per_100g, item.carbs_per_100g, item.protein_per_100g, item.fat_per_100g
    from jsonb_to_recordset(p_ingredients) as item(
      id uuid, name text, grams numeric, "count" integer,
      kcal_per_100g numeric, carbs_per_100g numeric,
      protein_per_100g numeric, fat_per_100g numeric
    );
  elsif jsonb_array_length(p_ingredients) > 0 then
    raise exception 'Non-recipe food cannot have ingredients';
  end if;
end;
$$;

revoke all on function public.save_food_with_ingredients(
  uuid, text, boolean, text, numeric, numeric, numeric, numeric, numeric, boolean, jsonb
) from public, anon;
grant execute on function public.save_food_with_ingredients(
  uuid, text, boolean, text, numeric, numeric, numeric, numeric, numeric, boolean, jsonb
) to authenticated;

create or replace function public.reserve_ai_usage(
  p_user_id uuid,
  p_purpose text,
  p_model text,
  p_daily_limit integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day_start timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
  v_count integer;
  v_usage_id uuid;
begin
  if p_user_id is null or p_purpose is null
     or p_purpose not in ('photo', 'description', 'correction')
     or p_model is null or length(p_model) = 0
     or p_daily_limit is null or p_daily_limit < 1 then
    raise exception 'Invalid quota reservation';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_user_id::text || ':' || v_day_start::date::text, 0)
  );

  select count(*) into v_count
  from public.ai_usage
  where user_id = p_user_id
    and created_at >= v_day_start
    and (success = true or created_at >= now() - interval '10 minutes');

  if v_count >= p_daily_limit then
    return null;
  end if;

  insert into public.ai_usage (user_id, purpose, model, success)
  values (p_user_id, p_purpose, p_model, false)
  returning id into v_usage_id;
  return v_usage_id;
end;
$$;

revoke all on function public.reserve_ai_usage(uuid, text, text, integer)
  from public, anon, authenticated;
grant execute on function public.reserve_ai_usage(uuid, text, text, integer)
  to service_role;
