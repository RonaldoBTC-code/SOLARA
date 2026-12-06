alter table public.store_products add column demo_commission_cents integer not null default 100 check (demo_commission_cents between 0 and 100000);
alter table public.store_combos add column demo_commission_cents integer not null default 100 check (demo_commission_cents between 0 and 100000);

create table public.store_offers (
  slug text primary key check (slug ~ '^[a-z0-9-]{3,64}$'),
  product_id integer references public.store_products(dropi_id),
  combo_slug text references public.store_combos(slug),
  provider text not null check (provider in ('dropi','jetby','rocket')),
  supplier_sku text not null check (char_length(btrim(supplier_sku)) between 1 and 64),
  channel text not null check (channel in ('storefront','affiliate')),
  warehouse_label text,
  listing_name text,
  is_listed boolean not null default false,
  check ((product_id is null) <> (combo_slug is null))
);

create table public.store_demo_promoters (
  code text primary key check (code ~ '^[a-z0-9-]{3,40}$'),
  is_active boolean not null default false
);

alter table public.store_offers enable row level security;
alter table public.store_demo_promoters enable row level security;
revoke all on public.store_offers, public.store_demo_promoters from public, anon, authenticated;
grant select on public.store_offers to anon, authenticated;
grant select (code, is_active) on public.store_demo_promoters to anon, authenticated;
create policy "Read listed demo offers" on public.store_offers for select to anon, authenticated
  using (is_listed and (
    exists (select 1 from public.store_products p where p.dropi_id = product_id and p.is_listed) or
    exists (select 1 from public.store_combos c where c.slug = combo_slug and c.is_listed)
  ));
create policy "Read active demo codes" on public.store_demo_promoters for select to anon, authenticated using (is_active);

insert into public.store_offers (slug, product_id, provider, supplier_sku, channel, is_listed)
select 'dropi-' || dropi_id, dropi_id, 'dropi', dropi_id::text, 'storefront', true
from public.store_products where dropi_id in (40580,78455,179293,144782,151535,151830);

insert into public.store_offers (slug, combo_slug, provider, supplier_sku, channel, is_listed)
select 'dropi-' || slug, slug, 'dropi', 'solara:' || slug, 'storefront', true
from public.store_combos where slug in ('mangas-sombrero','botella-mangas','gafas-sombrilla');

insert into public.store_offers (slug, product_id, provider, supplier_sku, channel, listing_name, is_listed)
values
  ('jetby-sombrero-demo',179293,'jetby','DEMO-J-SOMBRERO','storefront','Sombrero de ala ancha · modelo alternativo de prueba',true),
  ('jetby-sombrilla-demo',151830,'jetby','DEMO-J-SOMBRILLA','affiliate','Sombrilla · ficha de prueba Jetby',true),
  ('rocket-gafas-demo',151535,'rocket','DEMO-R-GAFAS','affiliate','Gafas retro · ficha de prueba Rocket',true);

insert into public.store_demo_promoters (code,is_active) values ('solara-demo',true),('solara-demo-2',true);
