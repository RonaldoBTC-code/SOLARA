create table public.store_products (
  dropi_id integer primary key check (dropi_id > 0),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  spf smallint not null check (spf > 0),
  package_size text not null check (char_length(btrim(package_size)) between 1 and 32),
  reference_price_cents integer not null check (reference_price_cents > 0),
  is_listed boolean not null default false
);

alter table public.store_products enable row level security;

revoke all on table public.store_products from public, anon, authenticated;
grant select on table public.store_products to anon, authenticated;

create policy "Visitors can read listed products"
  on public.store_products
  for select
  to anon, authenticated
  using (is_listed);

insert into public.store_products (dropi_id, name, spf, package_size, reference_price_cents, is_listed)
values (40580, 'Protector solar Disaar FPS 50', 50, '50 g', 1800, true);
