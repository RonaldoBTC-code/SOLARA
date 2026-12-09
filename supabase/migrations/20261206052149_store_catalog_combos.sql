alter table public.store_products
  alter column spf drop not null,
  add column description text;

create table public.store_combos (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text not null,
  reference_price_cents integer not null check (reference_price_cents > 0),
  sort_order smallint not null default 0,
  is_listed boolean not null default false
);

create table public.store_combo_items (
  combo_slug text not null references public.store_combos(slug) on delete cascade,
  position smallint not null check (position > 0),
  product_id integer not null references public.store_products(dropi_id),
  primary key (combo_slug, position),
  unique (combo_slug, product_id)
);

create index store_combo_items_product_idx on public.store_combo_items(product_id);

alter table public.store_combos enable row level security;
alter table public.store_combo_items enable row level security;
revoke all on public.store_combos, public.store_combo_items from public, anon, authenticated;
grant select on public.store_combos, public.store_combo_items to anon, authenticated;

create policy "Visitors can read listed combos"
  on public.store_combos for select to anon, authenticated using (is_listed);
create policy "Visitors can read items of listed combos"
  on public.store_combo_items for select to anon, authenticated
  using (exists (select 1 from public.store_combos c where c.slug = combo_slug and c.is_listed));
