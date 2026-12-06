-- The legacy dropi_id column is the storefront key. Reserve this value for Jetby product 134.
insert into public.store_products (
  dropi_id, name, spf, package_size, description, reference_price_cents, image_urls, is_listed, demo_commission_cents
) values (
  1500000134, 'Loción corporal perfumada Coastal Blooms', null, '1 loción corporal',
  'Loción corporal Victoria’s Secret con notas florales y marinas. Ficha de demostración de EcuExpress.',
  1875, array['https://jetby.app/productos/prod-1780443023809-307133755.webp'], true, 0
)
on conflict (dropi_id) do nothing;

-- A Jetby storefront offer is visible for reference. Only listed Dropi offers can enter the demo cart.
insert into public.store_offers (slug, product_id, provider, supplier_sku, channel, listing_name, is_listed)
values ('jetby-coastal-blooms', 1500000134, 'jetby', 'VS-LCBL', 'storefront', 'EcuExpress', true)
on conflict (slug) do nothing;
