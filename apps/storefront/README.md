# Storefront de SOLARA

Desde `apps/storefront`, con Node.js 24 y npm:

```sh
npm ci
npm run dev
```

Abre la dirección que muestra Vite en la terminal. Para habilitar el formulario UV, copia `.env.example` a `.env.local` y configura la URL y la clave publicable de Supabase siguiendo la [guía de integración](../../docs/LOVABLE-SUPABASE.md).

Para validar y revisar la compilación local:

```sh
npm run lint
npm run build
npm run preview
```
