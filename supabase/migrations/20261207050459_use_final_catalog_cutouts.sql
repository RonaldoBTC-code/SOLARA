update public.store_products as product
set image_urls = array[updates.cutout] || coalesce(product.image_urls[2:], array[]::text[])
from (values
  (48882, '/products/solara-audit-48882-cutout.webp'),
  (132118, '/products/solara-audit-132118-cutout.webp')
) as updates(id, cutout)
where product.dropi_id = updates.id
  and product.image_urls[1] like 'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/' || updates.id || '/%';
