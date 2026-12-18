# SOLARA

Tienda ecuatoriana de protección solar con un radiómetro de estilo retro. Consulta el índice UV de tu ubicación o busca una ciudad y explora el catálogo.

[Abrir SOLARA en Shopify](https://solaraec.myshopify.com/) · [Envíos y validación del checkout](docs/SHOPIFY-ENVIOS.md)

[Abrir la demo histórica en Vercel](https://solara-ecuador-demo.vercel.app/)

[![Estado de GitHub Actions](https://github.com/RonaldoBTC-code/SOLARA/actions/workflows/storefront.yml/badge.svg)](https://github.com/RonaldoBTC-code/SOLARA/actions/workflows/storefront.yml)

![Portada de SOLARA con el medidor UV, la foto de Quito y la previsión por hora](docs/capturas/portada.jpg)

## Cómo funciona la tienda

1. Consulta el índice UV de tu ubicación o busca una ciudad. El pronóstico y las recomendaciones cambian según el lugar.
2. Elige el país de entrega. Ecuador usa el catálogo de Dropi. Estados Unidos, Canadá, España y México usan el catálogo de CJ. La cobertura depende de la zona.
3. Agrega artículos o combos. Al cambiar de mercado, SOLARA separa el carrito ecuatoriano del internacional y contrasta las cantidades con Shopify antes del pago.
4. Confirma el destino en Shopify para consultar el envío y el total. Las tarifas documentadas son referencias de pruebas anteriores.

## Comprobar cambios localmente

Desde `apps/storefront`, con Node.js 24 y npm, ejecuta estos comandos para validar el código y generar el paquete del tema.

```sh
npm ci
npm run lint
npm test
npm run build:shopify
```

La compilación es local. Publicar el tema en Shopify es un paso independiente.

## Demo histórica y pruebas

La simulación de pagos, los promotores de prueba y las ofertas externas de esta sección pertenecen al entorno de demostración.

Abre la [demo con el promotor de prueba](https://solara-ecuador-demo.vercel.app/?ref=solara-demo). Agrega el combo de mangas y sombrero para ver su envío a Guayaquil o Cuenca. El selector de escenarios permite probar falta de stock, ausencia de tarifa y despacho separado. La confirmación del pedido, la entrega y el cobro se simulan en el navegador.

En Supabase, edita las ofertas de las fichas y combos en `store_offers`. Usa `store_demo_promoters` para habilitar códigos y `demo_commission_cents` en la ficha o combo para configurar su comisión por unidad. Cada código genera un enlace con `?ref=código`. El último enlace válido se conserva hasta 30 días en el navegador.

Las ofertas afiliadas abren fichas de prueba. El clic se cuenta en la sesión. Una confirmación simulada de la tienda puede acreditar la comisión de demostración. Los estados y comisiones de la demo se conservan localmente. Dropi sigue como proveedor principal con tarifas de referencia, y Jetby queda pendiente de acceso para cotizar.

### Envíos internacionales y Solana

Selecciona **Fuera de Ecuador** en el carrito para comprobar el estado sin tarifa. La demo deja pendiente el flete internacional y bloquea el registro de pedidos para ese destino. La cobertura de Dropi y Jetby en este flujo se limita a Ecuador.

En el [catálogo de pruebas de CJ](https://solara-ecuador-demo.vercel.app/?checkout=cj#productos), agrega la visera A/M y la gorra Peaked Cap. El checkout muestra el flete conjunto de referencia de USD 7,84 para una unidad de cada SKU con destino Nueva York, ZIP 10001. Los precios son costos de referencia del proveedor. Con esa combinación, Phantom puede firmar el total de 11,84 USDC de Solana Devnet. La prueba queda fuera de los pedidos de SOLARA. El comprobante de demostración se lee de Supabase e incluye el total y un enlace a Solana Explorer.

- **Proveedor internacional.** [CJdropshipping](https://developers.cjdropshipping.com/en/api/api2/api/logistic.html) permite calcular el flete por variante, cantidad, país de origen y destino con un token de acceso. Tiene [pedidos de prueba simulados](https://developers.cjdropshipping.com/en/api/start/sandbox.html). La [visera plegable](https://cjdropshipping.com/product/soft-folding-sun-visor-outdoor-basin-p-1584818432908996608.html) y la [gorra de verano](https://cjdropshipping.com/product/ice-sensitive-sun-protection-cooling-cold-air-conditioning-cap-p-1793176932054478848.html) son candidatas. Verifica stock, coste total y transportista por país antes de publicar una oferta. Los protectores requieren revisión por destino. [Regulación de protectores solares en EE. UU.](https://www.fda.gov/drugs/understanding-over-counter-medicines/sunscreen-how-help-protect-your-skin-sun)
- **Alternativa de abastecimiento.** AliExpress mediante DSers ofrece comparación por SKU y país. El coste y la disponibilidad se revisan por vendedor. [Reglas de envío de DSers](https://www.dsers.com/en/features/shipping-settings)
- **Solana.** El carrito convierte el total referencial de 1 USD a 1 USDC en la simulación local. La prueba de Phantom tiene un importe fijo y verifica la transacción en Devnet desde el navegador. [Guía de Solana Pay](https://solana.com/developers/docs/payments/checkout/backend)

En la [prueba del checkout con Phantom](https://solara-ecuador-demo.vercel.app/?solana=devnet#comprar), la extensión firma una transferencia fija de 1 USDC de Devnet y SOLARA verifica la confirmación en esa misma red. Usa una cuenta de Phantom con SOL y USDC de Devnet. Esta prueba no registra pedidos y funciona aunque el carrito esté vacío.

<details>
<summary>Ver catálogo y carrito de la demo</summary>

![Catálogo de SOLARA en escritorio con las fichas, fotos y precios de referencia](docs/capturas/catalogo.jpg)

![Carrito de SOLARA en móvil con un combo y su subtotal de referencia](docs/capturas/carrito-movil.jpg)

</details>

## Ejecutar en local

Necesitas **Node.js 24** y npm. Desde la raíz:

```sh
cd apps/storefront
npm ci
npm run dev
```

Abre la URL que indica Vite. Para cargar el catálogo y probar el formulario, crea `.env.local` a partir de `.env.example` y añade la URL y la **clave publicable** de Supabase. Git ignora el archivo local. [Configuración de Supabase y Lovable](docs/LOVABLE-SUPABASE.md)

Para ver el catálogo y el checkout de pruebas, abre `/?checkout=pruebas#productos` en la URL local. Añade un producto o uno de los combos, y ve al carrito. Elige Guayaquil o Cuenca para simular el pago en USD o USDC con una tarifa de referencia de Dropi. El catálogo de pruebas usa fotos locales y un carrito propio, y queda fuera de la compilación pública.

## Dónde está cada cosa

- [`apps/storefront`](apps/storefront) — tienda en React, TypeScript y Vite.
- [`supabase/migrations`](supabase/migrations) — catálogo, suscripciones y permisos de acceso.
- [`scripts`](scripts) — comprobación de la API de Dropi y del pedido de sandbox. [Guía de Dropi Ecuador](docs/DROPI.md)

**Verificación:** `npm run lint`, `npm test` y `npm run build` desde `apps/storefront`. GitHub Actions ejecuta los tres en cada push y pull request a `main`.

### Ofertas de tiendas afiliadas

En la sección [Compras por referido](https://solara-ecuador-demo.vercel.app/#referidos), el cliente abre la oferta en la tienda externa. Esa tienda gestiona el cobro, envío y devoluciones, y liquida la comisión por compras elegibles según su programa. El carrito y Phantom siguen siendo pruebas.

Para publicar una oferta, genera un enlace de producto desde la cuenta afiliada de SOLARA, verifica que entregue en el mercado indicado y registra la ficha en `store_referral_offers` con su título, mercado, proveedor y enlace oficial. Activa `is_published` cuando la oferta esté lista. Los proveedores admitidos son `tiendamia`, `aliexpress` y `amazon-us`. Las ofertas publicadas son de solo lectura desde la web.
