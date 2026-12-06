insert into public.store_products (dropi_id, name, spf, package_size, description, reference_price_cents, image_urls, is_listed)
values
  (78455, 'Mangas ligeras con cobertura para manos', null, '1 par · Talla única', 'Mangas de poliéster para cubrir los brazos y el dorso de las manos. Color asignado según disponibilidad.', 1490, array['https://nvqecopinwwjkkisyvdz.supabase.co/storage/v1/object/public/catalog-photos/assets-2526ba6611e8f350acb14709abcb92fe1502ba0eaa8b6752a69f799b7a1afa73/mangas-78455.webp'], true),
  (179293, 'Sombrero plegable con cubrenuca', null, '1 sombrero', 'Ala ancha, solapa posterior y cordón ajustable. La foto muestra el modelo beige, sujeto a disponibilidad.', 1790, array['https://nvqecopinwwjkkisyvdz.supabase.co/storage/v1/object/public/catalog-photos/assets-2526ba6611e8f350acb14709abcb92fe1502ba0eaa8b6752a69f799b7a1afa73/sombrero-179293.webp'], true),
  (144782, 'Botella plegable de silicona', null, '1 botella', null, 1890, array['https://nvqecopinwwjkkisyvdz.supabase.co/storage/v1/object/public/catalog-photos/assets-2526ba6611e8f350acb14709abcb92fe1502ba0eaa8b6752a69f799b7a1afa73/botella-144782.webp'], true),
  (151535, 'Gafas de sol ovaladas retro', null, '1 par de gafas', null, 1790, array['https://nvqecopinwwjkkisyvdz.supabase.co/storage/v1/object/public/catalog-photos/assets-2526ba6611e8f350acb14709abcb92fe1502ba0eaa8b6752a69f799b7a1afa73/gafas-151535.webp'], true),
  (151830, 'Sombrilla de 55 cm', null, '1 sombrilla', null, 1590, array['https://nvqecopinwwjkkisyvdz.supabase.co/storage/v1/object/public/catalog-photos/assets-2526ba6611e8f350acb14709abcb92fe1502ba0eaa8b6752a69f799b7a1afa73/sombrilla-151830.webp'], true)
on conflict (dropi_id) do nothing;

insert into public.store_combos (slug, name, description, reference_price_cents, sort_order, is_listed)
values
  ('mangas-sombrero', 'Combo de mangas y sombrero', 'Un par de mangas y un sombrero con cubrenuca.', 3280, 1, true),
  ('botella-mangas', 'Combo de botella plegable y mangas', 'Una botella plegable de silicona y un par de mangas. Colores sujetos a disponibilidad.', 3380, 2, true),
  ('gafas-sombrilla', 'Combo de gafas retro y sombrilla', 'Un par de gafas ovaladas y una sombrilla de 55 cm. Las fotos muestran colores de referencia.', 3380, 3, true)
on conflict (slug) do nothing;

insert into public.store_combo_items (combo_slug, position, product_id)
values
  ('mangas-sombrero', 1, 78455), ('mangas-sombrero', 2, 179293),
  ('botella-mangas', 1, 144782), ('botella-mangas', 2, 78455),
  ('gafas-sombrilla', 1, 151535), ('gafas-sombrilla', 2, 151830)
on conflict do nothing;
