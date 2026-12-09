-- Referencias de Dropi Ecuador para el catálogo de demostración.
-- El flete de estos SKU requiere una cotización. No se habilitan pedidos reales.
insert into public.store_products (
  dropi_id, name, spf, package_size, description, reference_price_cents, image_urls, is_listed, demo_commission_cents
) values
  (123767, 'Set de bolso y sombrero', null, '1 bolso y 1 sombrero',
    'Dos accesorios para salidas al aire libre. Consulta la disponibilidad antes del pedido.', 1500,
    array['https://d39ru7awumhhs2.cloudfront.net/ecuador/products/123767/1768585140AMC%20-%202973.png'], true, 100),
  (202054, 'Paraguas de 55 cm en colores', null, '1 paraguas · 55 cm',
    'Accesorio para llevar en las salidas. El color depende de la disponibilidad del proveedor.', 1800,
    array['https://d39ru7awumhhs2.cloudfront.net/ecuador/products/202054/img_6ad4fdd77a70e0.32983662_0.jpg'], true, 100)
on conflict (dropi_id) do nothing;

insert into public.store_offers (slug, product_id, provider, supplier_sku, channel, is_listed)
values
  ('dropi-set-bolso-sombrero', 123767, 'dropi', 'AMC-2973', 'storefront', true),
  ('dropi-paraguas-colores-55', 202054, 'dropi', 'LMN26-10-55CM7K', 'storefront', true)
on conflict (slug) do nothing;
