-- Prices are USD references. Stock was checked in Dropi Ecuador; availability and freight can change.
insert into public.store_products (
  dropi_id, name, spf, package_size, description, reference_price_cents, image_urls, is_listed, demo_commission_cents
) values
  (132122, 'Protector solar Mixsoon Centella', 50, '50 g',
    'Protector facial en crema. FPS 50+ declarado en el envase.', 1800, array['/products/skincare-132122.webp'], true, 100),
  (132123, 'Gel crema SKIN1004 Centella Poremizing', null, '1 tubo',
    'Gel crema facial de la línea Madagascar Centella para el cuidado diario.', 1800, array['/products/skincare-132123.webp'], true, 100),
  (132126, 'Crema hidratante SKIN1004 Hyalu-Cica', null, '75 ml',
    'Crema facial hidratante de la línea Madagascar Centella.', 1800, array['/products/skincare-132126.webp'], true, 100),
  (134506, 'Protector solar en barra TOCOBO Cotton Soft', 50, '19 g',
    'Barra facial de formato compacto. FPS 50 declarado en el envase.', 1500, array['/products/skincare-134506.webp'], true, 100),
  (149523, 'Tónico facial Bioaqua Rosa y Ácido Hialurónico', null, '1 frasco',
    'Tónico hidratante de rosa y ácido hialurónico para el cuidado facial.', 1700, array['/products/skincare-149523.webp'], true, 100),
  (202126, 'Mascarilla facial de ácido hialurónico', null, '1 sobre · 25 ml',
    'Mascarilla facial hidratante en sobre individual.', 690, array['/products/skincare-202126.webp'], true, 100)
on conflict (dropi_id) do nothing;

insert into public.store_offers (slug, product_id, provider, supplier_sku, channel, is_listed)
values
  ('dropi-mixsoon-centella', 132122, 'dropi', 'BM304', 'storefront', true),
  ('dropi-skin1004-poremizing', 132123, 'dropi', 'BM305', 'storefront', true),
  ('dropi-skin1004-hyalu-cica', 132126, 'dropi', 'BM307', 'storefront', true),
  ('dropi-tocobo-cotton-soft', 134506, 'dropi', 'BM1000', 'storefront', true),
  ('dropi-bioaqua-tonico-rosa', 149523, 'dropi', 'Tonico Hidratante de Rosa con Acido Hialuronico', 'storefront', true),
  ('dropi-mascarilla-hialuronico', 202126, 'dropi', 'LM26-9-267-1-46', 'storefront', true)
on conflict (slug) do nothing;

update public.store_products
set image_urls = array['/products/skincare-134.webp']
where dropi_id = 1500000134;
