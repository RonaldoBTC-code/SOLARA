-- Demo listings, matched to the supplier SKU shown in each image.
with assortment(dropi_id, name, category, price_cents, photo, sku, description) as (
  values
    (126387, 'Bebederos portátiles para mascotas de 500 ml · pack de 2', 'Hidratación', 1590,
     '/products/solara-126387-cutout.webp', 'Shop-231', 'Dos bebederos para paseos. Los colores de la foto son de referencia.'),
    (132119, 'Esencia facial coreana Mixsoon Bean Essence', 'Cuidado de la piel', 1800,
     '/products/solara-132119-cutout.webp', 'BM301', 'Esencia facial de 50 ml.'),
    (103834, 'Esencia facial coreana COSRX Advanced Snail 96', 'Cuidado de la piel', 1390,
     '/products/solara-103834-cutout.webp', '5DF9I8DF', 'Esencia facial de 100 ml con filtrado de mucina de caracol.')
), inserted as (
  insert into public.store_products
    (dropi_id, name, package_size, reference_price_cents, image_urls, description, is_listed, demo_commission_cents)
  select dropi_id, name, category, price_cents, array[photo], description, true, 100
  from assortment
  on conflict (dropi_id) do nothing
  returning dropi_id
)
insert into public.store_offers (slug, product_id, provider, supplier_sku, channel, is_listed)
select 'dropi-piloto-' || assortment.dropi_id, assortment.dropi_id, 'dropi', sku, 'storefront', true
from assortment inner join inserted using (dropi_id)
on conflict (slug) do nothing;

-- Keep separate supplier IDs. The photographed alternatives have their own listings.
update public.store_products
set name = 'Sombrero de verano unisex'
where dropi_id = 110944
  and name = 'Sombrero unisex'
  and image_urls[1] = '/products/solara-110944-cutout.webp';

with hidden as (
  update public.store_products
  set is_listed = false
  where is_listed
    and (
      (dropi_id = 122218 and coalesce(cardinality(image_urls), 0) = 0)
      or
      (dropi_id = 175603 and image_urls[1] = 'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/175603/b4f15bb3-c60b-431a-bd88-bf2d7c7da05f.jpg')
    )
  returning dropi_id
)
update public.store_offers
set is_listed = false
where product_id in (select dropi_id from hidden);
