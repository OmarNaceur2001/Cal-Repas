-- Persist the number of units represented by each ingredient row.
-- Older records are treated as one unit, so existing nutrition totals remain unchanged.
ALTER TABLE public.meal_items
  ADD COLUMN IF NOT EXISTS count integer NOT NULL DEFAULT 1;

ALTER TABLE public.recipe_items
  ADD COLUMN IF NOT EXISTS count integer NOT NULL DEFAULT 1;

ALTER TABLE public.meal_items
  ADD CONSTRAINT meal_items_count_positive CHECK (count >= 1);

ALTER TABLE public.recipe_items
  ADD CONSTRAINT recipe_items_count_positive CHECK (count >= 1);
