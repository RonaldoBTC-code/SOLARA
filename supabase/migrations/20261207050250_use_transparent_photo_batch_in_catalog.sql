-- Transparent storefront photos, derived from the corresponding vendor assets.
-- Preserve other gallery images and any independently updated primary photo.
with cutouts as (
  select unnest(array[
    60899, 78921, 82254, 82676, 82850, 102938, 104932, 106096, 106836, 106962, 106963, 106966, 106967, 106969, 106970, 106971, 106972, 107132, 109271, 114714, 119804, 122160, 123085, 126379, 128380, 134507, 136148, 136149, 136150, 145552, 148108, 149014, 149015, 149518, 151385, 151522, 151524, 151526, 151528, 151533, 151534, 151538, 151540, 152344, 152345, 152346, 152349, 153256, 154177, 163940, 165021, 167726, 171241, 173016, 173139, 180118, 182109, 183195, 183196, 183275, 186453, 188716, 190768, 194410, 194411, 201251, 202106, 202116, 202117, 202118, 202119, 202120, 202122, 202127, 202131, 202132, 202134, 202136, 202140, 202152, 202166, 213852
  ]) as id
)
update public.store_products as product
set image_urls = array['/products/solara-audit-' || cutouts.id || '-cutout.webp']
    || coalesce(product.image_urls[2:], array[]::text[])
from cutouts
where product.dropi_id = cutouts.id
  and product.image_urls[1] like 'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/' || cutouts.id || '/%';

-- This listing has a supplier logo in place of a product photo.
update public.store_products
set image_urls = coalesce(image_urls[2:], array[]::text[])
where dropi_id = 122218
  and image_urls[1] = 'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/122218/1766441622LOGO%20BODEGA%20ASIATI.jpg';

-- Keep the authentic in-use photo for the partially obscured pet bottle.
update public.store_products
set name = 'Bebedero portátil para mascotas',
    description = coalesce(description, 'El proveedor muestra el bebedero en uso.')
where dropi_id = 175603
  and image_urls[1] = 'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/175603/b4f15bb3-c60b-431a-bd88-bf2d7c7da05f.jpg';
