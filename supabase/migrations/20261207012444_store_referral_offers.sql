create table public.store_referral_offers (
  slug text primary key check (slug ~ '^[a-z0-9-]{3,64}$'),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  provider text not null check (provider in ('tiendamia','aliexpress','amazon-us')),
  market_label text not null check (char_length(btrim(market_label)) between 1 and 60),
  referral_url text not null check (char_length(referral_url) between 12 and 2048),
  is_published boolean not null default false
);

alter table public.store_referral_offers enable row level security;
revoke all on public.store_referral_offers from public, anon, authenticated;
grant select on public.store_referral_offers to anon, authenticated;
create policy "Read published retail referral offers"
  on public.store_referral_offers for select to anon, authenticated using (is_published);
