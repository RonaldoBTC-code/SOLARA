type AccessoryOffer = {
  provider: 'cj' | 'shein' | 'temu'
  id: string
  title: string
  description: string
  href: string
  image?: string
}

// Public merchant listings. Affiliate links are loaded independently from the store catalog.
export const accessoryOffers: readonly AccessoryOffer[] = [
  {
    provider: "cj",
    id: "mangas-cj",
    title: "Mangas deportivas con pulgar",
    description: "Mangas ligeras de poliéster para ciclismo y caminatas.",
    href: "https://eur.cjdropshipping.com/product/summer-sun-protection-womens-mens-oversleeves-outdoor-p-2504090659321605500.html",
    image: "https://oss-cf.cjdropshipping.com/product/2025/04/09/06/6afec694-c91d-4a54-9481-0a37138f0eba.jpg",
  },
  {
    provider: "cj",
    id: "sombrilla-cj",
    title: "Sombrilla de bolsillo",
    description: "Parasol manual de cinco pliegues con estuche.",
    href: "https://cjdropshipping.com/product/capsule-umbrella-50-off-black-rubber-umbrella-ultra-light-mini-pocket-sun-protection-umbrella-sun-umbrella-p-2406290704071620600.html",
    image: "https://cf.cjdropshipping.com/17197056/2406300207020324000.jpg",
  },
  {
    provider: "cj",
    id: "gafas-redondas-cj",
    title: "Gafas de sol de marco redondo",
    description: "Montura redonda compacta para actividades al aire libre.",
    href: "https://cjdropshipping.com/product/small-round-frame-all-match-uv-protection-sunglasses-p-1447816893351202816.html",
    image: "https://cc-west-usa.oss-accelerate.aliyuncs.com/17125344/2404080320300329400.jpg",
  },
  {
    provider: "cj",
    id: "sombrilla-automatica-cj",
    title: "Sombrilla automática plegable",
    description: "Sombrilla plegable de apertura y cierre automáticos.",
    href: "https://cjdropshipping.com/product/fully-automatic-buckle-rain-and-light-dual-use-sunscreen-umbrella-p-2408060242401627700.html",
    image: "https://oss-cf.cjdropshipping.com/product/2024/08/06/02/679ad1c6-9a7b-4615-9c7b-38868a6291f6_trans.jpeg",
  },
  {
    provider: "shein",
    id: "shein-mangas-deportivas",
    title: "Mangas con abertura para el pulgar",
    description: "Mangas elásticas para correr, caminar o ir en bicicleta.",
    href: "https://us.shein.com/1pair-Men%27s-And-Women%27s-Uv-Protection-Arm-Sleeves%2C-Cooling-Compression-Arm-Sleeves-With-Thumbhole-For-Sports-Halloween-p-29724671.html",
    image: "https://img.ltwebstatic.com/v4/j/spmp/2026/10/01/cb/1790861831efaab6c864ad0a5271e621537a6a8d25_thumbnail_220x293.webp",
  },
  {
    provider: "shein",
    id: "shein-sombrero-viaje",
    title: "Sombrero plegable de ala ancha",
    description: "Visera de ala ancha con copa abierta y diseño plegable.",
    href: "https://us.shein.com/1pc-Foldable-Fashionable-Straw-Sun-Hat%2C-Women%27s-Wide-Brim-Hat%2C-Summer-Beach-UV-Protection-Hat%2C-Open-Top-Design%2C-Anti-UV-Straw-Hat%2C-Beach-Vacation-Sun-Hat-p-437998293.html",
    image: "https://img.ltwebstatic.com/v4/j/spmp/2026/03/30/05/17748454702dcab7fccf362d644efbb1e675c4e8c1_thumbnail_220x293.webp",
  },
  {
    provider: "shein",
    id: "shein-parasol-compacto",
    title: "Sombrilla compacta con estuche",
    description: "Parasol de 19 cm cuando está plegado.",
    href: "https://us.shein.com/19cm-7-5in-Mini-Folding-Umbrella-Portable-Outdoor-Sun-Umbrella-With-Storage-Bag-UV-Protection-Parasol-Sun-Protection-Accessory-6-Ribs-Thickened-Black-Rubberized-Sun-Protection-Coating-Travel-Essential-Perfect-For-Outdoor-Travel-Summer-Sun-Protection-Windproof-And-Waterproof-p-514741066.html",
    image: "https://img.ltwebstatic.com/v4/g/spmp/2026/08/06/1d/1785983883ece0b05f7a386d6495d5b8e9d01625d0.webp",
  },
  {
    provider: "temu",
    id: "temu-sombrero-cubrenuca",
    title: "Sombrero unisex de ala ancha con cubrenuca",
    description: "Sombrero con cubrenuca para senderismo y pesca.",
    href: "https://www.temu.com/us-es/sombrero-de-sol-unisex-con--para-el-cuello-para-senderismo-y-pesca-sombrero-de--para--g-606402470887155.html",
    image: "/products/solara-temu-cubrenuca-cutout.svg",
  },
  {
    provider: "temu",
    id: "temu-sombrero-panuelo",
    title: "Sombrero plegable con pañuelo desmontable",
    description: "Sombrero de ala ancha con pañuelo para jardín y playa.",
    href: "https://www.temu.com/floral-scarf-wide-brim-women-s-sun-hat-with-neck-flap-foldable-uv-protection-cap-for-garden-beach-hiking-g-602674825106690.html",
    image: "/products/solara-temu-panuelo-floral-cutout.svg",
  },
]
