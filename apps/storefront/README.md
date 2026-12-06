# Storefront de SOLARA

Desde `apps/storefront`, con Node.js 24 y npm:

```sh
npm ci
npm run dev
```

Abre la dirección que muestra Vite en la terminal. Para cargar el catálogo y habilitar el formulario UV, copia `.env.example` a `.env.local` si todavía no existe y configura la URL y la clave publicable de Supabase siguiendo la [guía de integración](../../docs/LOVABLE-SUPABASE.md).

Para validar y revisar la compilación local:

```sh
npm run lint
npm test
npm run build
npm run preview
```

El checkout simulado solo está disponible con `npm run dev`. Abre `/?checkout=pruebas#productos` y añade un producto al carrito. [Volver al README con capturas](../../README.md)
