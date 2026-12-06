alter table public.store_products
  add column image_urls text[] not null default '{}'::text[]
  check (cardinality(image_urls) <= 5);

update public.store_products
set image_urls = array[
  'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/40580/1726789944459444371_834369995550466_475166238683352967_n.jpg',
  'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/40580/1726790124459444379_2809786602519913_8363514342180876309_n.jpg',
  'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/40580/1726790124459427350_887819866599222_576952476630152093_n.jpg',
  'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/40580/1726790124459183868_817985630248017_7546313774236417363_n.jpg',
  'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/40580/1726790124459443396_926917809284181_6510783908928466622_n.jpg'
]
where dropi_id = 40580;
