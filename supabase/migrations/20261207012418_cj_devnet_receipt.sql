create table public.cj_devnet_receipts (
  signature text primary key check (signature ~ '^[1-9A-HJ-NP-Za-km-z]{87,88}$'),
  quote_key text not null check (quote_key = 'visor-cap-us-10001'),
  postal_code text not null check (postal_code = '10001'),
  subtotal_cents integer not null check (subtotal_cents > 0),
  shipping_cents integer not null check (shipping_cents >= 0),
  total_cents integer generated always as (subtotal_cents + shipping_cents) stored,
  confirmed_at timestamptz not null
);

alter table public.cj_devnet_receipts enable row level security;
revoke all on public.cj_devnet_receipts from public, anon, authenticated;
grant select on public.cj_devnet_receipts to anon, authenticated;
create policy "Read published CJ Devnet receipts"
  on public.cj_devnet_receipts for select to anon, authenticated using (true);

insert into public.cj_devnet_receipts
  (signature, quote_key, postal_code, subtotal_cents, shipping_cents, confirmed_at)
values (
  '4JQLiU6Jbj6ps3ngsWSzzyw4wT2j1YDxHL9mFM8c91sTphFA6r6hpNYdVTREg1N2ASE6QkSKF8J9jHJ1gYkMTfUa',
  'visor-cap-us-10001', '10001', 400, 784, to_timestamp(1796603069)
);
