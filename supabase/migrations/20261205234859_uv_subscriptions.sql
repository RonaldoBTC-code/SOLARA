create table if not exists public.uv_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 320),
  source text not null default 'storefront' check (source in ('storefront')),
  created_at timestamptz not null default now()
);

alter table public.uv_subscriptions enable row level security;

revoke all on table public.uv_subscriptions from anon, authenticated;
grant insert (email, source) on table public.uv_subscriptions to anon;

create policy "Visitors can subscribe to UV updates"
  on public.uv_subscriptions
  for insert
  to anon
  with check (
    char_length(email) between 3 and 320
    and email = lower(btrim(email))
    and source = 'storefront'
  );
