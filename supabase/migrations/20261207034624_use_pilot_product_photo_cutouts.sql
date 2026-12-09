-- Approved cutouts for the pilot product photos. Original vendor assets are left intact.
update public.store_products as product
set image_urls = array[new.cutout] || coalesce(product.image_urls[2:], array[]::text[])
from (values
  (110944, '/products/solara-110944-cutout.webp'),
  (123767, '/products/solara-123767-cutout.webp'),
  (151520, '/products/solara-151520-cutout.webp'),
  (180091, '/products/solara-180091-cutout.webp'),
  (202054, '/products/solara-202054-cutout.webp')
) as new(id, cutout)
where product.dropi_id = new.id
  and product.image_urls[1] like 'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/' || new.id || '/%';
