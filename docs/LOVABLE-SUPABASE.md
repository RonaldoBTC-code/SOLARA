# Lovable y Supabase para SOLARA

## Estado

- El storefront funciona sin Supabase cuando no hay credenciales configuradas.
- El formulario de índice UV guarda el correo en `public.uv_subscriptions` cuando Supabase está conectado.
- La migración restringe la escritura pública a correo y origen; RLS impide leer, modificar o borrar suscripciones desde el navegador.
- No se envían correos todavía. Hace falta elegir un proveedor de correo y configurar su secreto en una Edge Function.
- El código fuente está en la rama `main` de [RonaldoBTC-code/SOLARA](https://github.com/RonaldoBTC-code/SOLARA).

## Activar Supabase

La migración `supabase/migrations/20261205234859_uv_subscriptions.sql` ya figura en el historial del proyecto `nvqecopinwwjkkisyvdz`.

1. Si falta `.env.local`, copia `.env.example` dentro de `apps/storefront`.
2. Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` desde el panel Connect del proyecto. Usa únicamente la clave publicable en el navegador; nunca pongas `service_role` ni una secret key en variables `VITE_`.
3. Reinicia Vite y comprueba una suscripción de prueba. Verifica en Table Editor que se almacena el correo normalizado.

## Usar Lovable

Lovable no importa repositorios existentes mediante Git sync. La primera conexión crea un repositorio nuevo. La opción **Upload code** importa un ZIP y puede migrar el proyecto al backend integrado, así que verifica el backend antes de aceptar la importación si necesitas conservar Supabase externo.

Para vincular el backend externo, abre **Connectors → Supabase → Connect Supabase** como propietario o administrador del workspace y autoriza la organización que contiene SOLARA. Selecciona `nvqecopinwwjkkisyvdz` al crear el proyecto Lovable o desde **Settings → General → External Supabase** en un proyecto que todavía no tenga backend. Comprueba el estado en **More → Supabase**.

Deja Git sync desactivado para conservar `RonaldoBTC-code/SOLARA` como único repositorio. Una importación por ZIP es una copia sin sincronización automática.

- [Git sync en Lovable](https://docs.lovable.dev/integrations/github)
- [Supabase externo en Lovable](https://docs.lovable.dev/integrations/supabase)

## Siguiente etapa comercial

Antes de abrir pedidos, confirmar catálogo, stock y precios reales. Dropi y los pagos requieren adaptadores de servidor, credenciales privadas y pruebas separadas; no deben implementarse como llamadas privilegiadas desde React.
