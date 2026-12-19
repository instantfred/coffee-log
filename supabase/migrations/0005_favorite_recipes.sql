-- Marks individual brews as reusable favorite recipes with an optional label.
-- Run this in the Supabase SQL editor for existing databases.
alter table public.brews
  add column if not exists is_favorite boolean not null default false,
  add column if not exists recipe_label text;

alter table public.brews drop constraint if exists brews_recipe_label_length_check;
alter table public.brews add constraint brews_recipe_label_length_check check (
  recipe_label is null or char_length(recipe_label) <= 60
);

create index if not exists brews_user_favorites_idx
  on public.brews (user_id, brewed_at desc)
  where is_favorite = true;
