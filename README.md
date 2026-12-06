# SOLARA

Demo ecuatoriana de protección solar con estética retro de radiómetro. Consulta el índice UV de tu ubicación o busca una ciudad y explora el catálogo.

[Abrir la demo en Vercel](https://solara-ecuador-demo.vercel.app/)

[![Estado de GitHub Actions](https://github.com/RonaldoBTC-code/SOLARA/actions/workflows/storefront.yml/badge.svg)](https://github.com/RonaldoBTC-code/SOLARA/actions/workflows/storefront.yml)

![Portada de SOLARA con el medidor UV, la foto de Quito y la previsión por hora](docs/capturas/portada.jpg)

## Cómo funciona

| Función | Estado |
| --- | --- |
| **Índice UV** | Current UV Index aporta la lectura y el pronóstico. Puedes usar tu ubicación, buscar una ciudad o elegir una de las 24 provincias de Ecuador. Los botones **01–03** cambian la portada. |
| **Catálogo y carrito** | Supabase sirve seis productos y tres combos. El navegador guarda las cantidades y calcula un subtotal referencial. |
| **Suscripciones UV** | El registro de correos está desactivado en la demo. |
| **Pagos y pedidos** | USD y USDC se simulan en desarrollo. El pedido de prueba requiere acceso al sandbox de Dropi Ecuador. |

## Demo comercial

Abre la [demo con el promotor de prueba](https://solara-ecuador-demo.vercel.app/?ref=solara-demo). Agrega el combo de mangas y sombrero para ver su envío a Guayaquil o Cuenca. El selector de escenarios permite probar falta de stock, ausencia de tarifa y despacho separado. La confirmación del pedido, la entrega y el cobro se simulan en el navegador.

En Supabase, edita las ofertas de las fichas y combos en `store_offers`. Usa `store_demo_promoters` para habilitar códigos y `demo_commission_cents` en la ficha o combo para configurar su comisión por unidad. Cada código genera un enlace con `?ref=código`. El último enlace válido se conserva hasta 30 días en el navegador.

Las ofertas afiliadas abren fichas de prueba. El clic se cuenta en la sesión. Una confirmación simulada de la tienda puede acreditar la comisión de demostración. Los estados y comisiones de la demo se conservan localmente. Dropi sigue como proveedor principal con tarifas de referencia, y Jetby queda pendiente de acceso para cotizar.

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
