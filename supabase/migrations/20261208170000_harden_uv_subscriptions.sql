-- Exige un formato de correo válido en las suscripciones anónimas.
-- La política anterior solo comprobaba la longitud, así que aceptaba cualquier texto.
drop policy if exists "Visitors can subscribe to UV updates" on public.uv_subscriptions;

create policy "Visitors can subscribe to UV updates"
  on public.uv_subscriptions
  for insert
  to anon
  with check (
    char_length(email) between 6 and 320
    and email = lower(btrim(email))
    and email ~ '^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,63}$'
    and source = 'storefront'
  );
