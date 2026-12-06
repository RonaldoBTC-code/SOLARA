# SOLARA

Tienda ecuatoriana de protección solar con estética retro de radiómetro. Muestra el índice UV, un catálogo y un carrito de vista previa.

[![Estado de GitHub Actions](https://github.com/RonaldoBTC-code/SOLARA/actions/workflows/storefront.yml/badge.svg)](https://github.com/RonaldoBTC-code/SOLARA/actions/workflows/storefront.yml)

![Portada de SOLARA en modo Panel dividido, con el medidor UV y la escala](docs/capturas/portada.jpg)

## Cómo funciona

| Función | Estado |
| --- | --- |
| **Índice UV** | Consulta Open-Meteo. Usa la ubicación del visitante si da permiso y Quito como alternativa. Los botones **01–03** cambian la portada. |
| **Catálogo y carrito** | Supabase devuelve las fichas publicadas. El navegador guarda las cantidades y calcula un subtotal referencial. |
| **Suscripciones UV** | Supabase guarda los correos. El envío diario todavía no está activo. |
| **Pagos y pedidos** | USD y USDC se simulan en desarrollo. El pedido de prueba requiere acceso al sandbox de Dropi Ecuador. |

<details>
<summary>Ver catálogo y checkout de prueba</summary>

![Ficha del protector Disaar FPS 50 y botón para agregar al carrito](docs/capturas/catalogo.jpg)

![Checkout local con pago simulado en USDC y confirmación de prueba](docs/capturas/checkout-pruebas.jpg)

</details>

## Ejecutar en local

Necesitas **Node.js 24** y npm. Desde la raíz:

```sh
cd apps/storefront
npm ci
npm run dev
```

Abre la URL que indica Vite. Para cargar el catálogo y probar el formulario, crea `.env.local` a partir de `.env.example` y añade la URL y la **clave publicable** de Supabase. Git ignora el archivo local. [Configuración de Supabase y Lovable](docs/LOVABLE-SUPABASE.md)

Para ver el catálogo y el checkout de pruebas, abre `/?checkout=pruebas#productos` en la URL local. Añade una unidad del Disaar FPS 50, de las mangas o del sombrero y ve al carrito. Elige Guayaquil o Cuenca para simular el pago en USD o USDC con una tarifa de referencia de Dropi. El catálogo de pruebas usa fotos locales y un carrito propio, y queda fuera de la compilación pública.

## Dónde está cada cosa

- [`apps/storefront`](apps/storefront) — tienda en React, TypeScript y Vite.
- [`supabase/migrations`](supabase/migrations) — catálogo, suscripciones y permisos de acceso.
- [`scripts`](scripts) — comprobación de la API de Dropi y del pedido de sandbox. [Guía de Dropi Ecuador](docs/DROPI.md)

**Verificación:** `npm run lint`, `npm test` y `npm run build` desde `apps/storefront`. GitHub Actions ejecuta los tres en cada push y pull request a `main`.
