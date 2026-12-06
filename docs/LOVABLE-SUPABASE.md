# Lovable y Supabase para SOLARA

## Estado

- El medidor UV funciona sin Supabase. El catálogo y las suscripciones requieren configurar el cliente de Supabase.
- El medidor usa la ubicación del navegador con permiso. Envía coordenadas redondeadas a Current UV Index para el pronóstico y a BigDataCloud para el nombre de la ciudad. La tienda no guarda estas coordenadas. Si la ubicación no está disponible, muestra Quito como referencia. El selector incluye las [24 provincias de Ecuador y sus capitales](https://www.sela.org/celac/celac/estados-miembros/ecuador/), usadas como punto de referencia para el pronóstico, con hora local de Galápagos cuando corresponde.
- La portada y la sección de contexto adaptan la ciudad, la altitud y la latitud. Las fotos de Wikimedia Commons incluyen crédito y licencia. Si no se encuentra una foto local, se muestra una ilustración solar.
- El catálogo muestra las fichas publicadas de `public.store_products`. El navegador puede consultarlas y guardar las cantidades del carrito localmente.
- El formulario de índice UV guarda el correo en `public.uv_subscriptions` cuando Supabase está conectado.
- La migración restringe la escritura pública a correo y origen; RLS impide leer, modificar o borrar suscripciones desde el navegador.
- No se envían correos todavía. Hace falta elegir un proveedor de correo y configurar su secreto en una Edge Function.
- El código fuente está en la rama `main` de [RonaldoBTC-code/SOLARA](https://github.com/RonaldoBTC-code/SOLARA).

## Activar Supabase

Las [migraciones de suscripciones, catálogo e imágenes](../supabase/migrations) ya figuran en el historial del proyecto `nvqecopinwwjkkisyvdz`.

1. Si falta `.env.local`, copia `.env.example` dentro de `apps/storefront`.
2. Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` desde el panel Connect del proyecto. Usa únicamente la clave publicable en el navegador; nunca pongas `service_role` ni una secret key en variables `VITE_`.
3. Reinicia Vite y comprueba que el catálogo carga. Si haces una suscripción de prueba, verifica en Table Editor que se almacena el correo normalizado.

## Usar Lovable

El [estudio visual de SOLARA](https://lovable.dev/projects/81d3f0d5-10f7-43a8-a444-0f5553759a8a) es una vista previa separada y sin publicar. La tienda en este repositorio incorpora el diseño de su revisión `0df8aa0`, con tres portadas, el radiómetro, paneles animados y sonido retro opcional. Usa el índice UV y la previsión horaria de [Current UV Index](https://currentuvindex.com/api), el catálogo y las suscripciones de Supabase, y el carrito de SOLARA.

Lovable no importa repositorios existentes mediante Git sync. La primera conexión crea un repositorio nuevo. La opción **Upload code** importa un ZIP y puede migrar el proyecto al backend integrado, así que verifica el backend antes de aceptar la importación si necesitas conservar Supabase externo.

Para vincular el backend externo, abre **Connectors → Supabase → Connect Supabase** como propietario o administrador del workspace y autoriza la organización que contiene SOLARA. Selecciona `nvqecopinwwjkkisyvdz` al crear el proyecto Lovable o desde **Settings → General → External Supabase** en un proyecto que todavía no tenga backend. Comprueba el estado en **More → Supabase**.

Deja Git sync desactivado para conservar `RonaldoBTC-code/SOLARA` como único repositorio. Una importación por ZIP es una copia sin sincronización automática.

- [Git sync en Lovable](https://docs.lovable.dev/integrations/github)
- [Supabase externo en Lovable](https://docs.lovable.dev/integrations/supabase)

## Siguiente etapa comercial

La [versión pública de SOLARA](https://solara-ecuador.ronaldo-2059.chatgpt.site/) aloja la compilación estática en ChatGPT Sites. GitHub conserva el código fuente. Supabase sirve el Disaar y recibe las suscripciones. Las fichas de accesorios y los tres combos se incluyen como catálogo de referencia en la compilación pública. Los cobros y los pedidos siguen cerrados.

La [guía de Dropi Ecuador](DROPI.md) explica cómo verificar el acceso a la API y qué falta para habilitar pedidos.
