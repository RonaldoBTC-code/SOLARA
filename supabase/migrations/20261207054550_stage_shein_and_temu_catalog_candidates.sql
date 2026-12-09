-- Direct product listings awaiting market, image and affiliate-link verification.
-- Existing published offers keep their original links and visibility.
insert into public.store_referral_offers (slug, title, provider, market_label, referral_url, is_published)
values
  ('shein-mangas-pulgar', 'Mangas deportivas con abertura para el pulgar', 'shein', 'Estados Unidos · cobertura por verificar', 'https://us.shein.com/Cooling-Compression-Arm-Sleeves-With-Thumb-Holes-p-458470511.html', false),
  ('shein-sombrero-ala-ancha', 'Sombrero plegable de ala ancha', 'shein', 'Estados Unidos · cobertura por verificar', 'https://us.shein.com/1pc-Women-Wide-Brim-Sun-Hat-Foldable-Packable-Straw-Boater-Hat-For-Beach-Fits-Head-Size-56-58cm-Summer-p-58546360.html', false),
  ('shein-sombrilla-mini', 'Sombrilla compacta plegable', 'shein', 'Estados Unidos · cobertura por verificar', 'https://us.shein.com/Mini-Folding-Umbrella-With-Sun-Protection-p-573225769.html', false),
  ('shein-camiseta-capucha', 'Camiseta ligera de manga larga con capucha', 'shein', 'Estados Unidos · cobertura por verificar', 'https://us.shein.com/Women-s-UPF-50-Sun-Protection-Beach-Cover-Up-Long-Zip-Up-Hoodie-Lightweiht-Long-Sleeve-Sun-Shirt-For-Women-With-Thumb-Hole-p-41712423.html', false),
  ('temu-sombrero-cubrenuca', 'Sombrero de senderismo con cubrenuca', 'temu', 'Estados Unidos · cobertura por verificar', 'https://www.temu.com/men-women-sun-hat-with-neck-flap-removable-quick-drying-breathable-wide-brim-sun-cap-for-outdoor-hiking-g-601100160696279.html', false),
  ('temu-botella-correa', 'Botella ligera de 500 ml con correa', 'temu', 'Estados Unidos · cobertura por verificar', 'https://www.temu.com/500ml-lightweight-spill-proof-water-bottle-with-foldable-strap-bpa-free-ideal-for-running-cycling-hiking--g-601099636345686.html', false),
  ('temu-toalla-deportiva', 'Toalla deportiva de secado rápido', 'temu', 'Estados Unidos · cobertura por verificar', 'https://www.temu.com/7-3-1pack-instant-cooling-towel-set-breathable-mesh-quick-dry-microfiber-soft-absorbent-sports-towel-men-women-gym-workout-fitness-yoga-running-hiking-summer-camping-outdoor-activities-portable-carrying-with-hook-travel-essential-g-606711221954967.html', false)
on conflict (slug) do nothing;
