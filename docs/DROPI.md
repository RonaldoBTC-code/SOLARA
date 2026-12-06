# Dropi Ecuador

El catálogo de SOLARA incluye una vista previa del [protector solar Disaar FPS 50, producto 40580](https://app.dropi.ec/dashboard/product-details/40580/protector-solar-50spf-uvauvb). El precio del carrito es referencial. El carrito no solicita datos del cliente, cobra ni genera órdenes.

## Verificar acceso a la API

1. Completa los datos de cuenta requeridos por el panel de Dropi y solicita una integración compatible con un storefront propio. Verifica el tipo con Dropi si tu cuenta solo ofrece plataformas predefinidas.
2. Guarda la clave de esa integración en un archivo privado `.env.dropi.local` en la raíz, bajo el nombre `DROPI_INTEGRATION_KEY`. Git ignora este archivo. Para conectarla a una Edge Function, configura la clave como secreto del servidor en Supabase.
3. Ejecuta `node --env-file=.env.dropi.local scripts/check-dropi.mjs` desde la raíz. Esta comprobación solo consulta el producto en Dropi Ecuador e informa si la API lo confirma. También acepta otro ID como argumento.

Antes de habilitar pedidos, confirma los productos y precios de venta, verifica stock y cobertura de envío y prueba la creación de órdenes en el entorno de pruebas de Dropi. Los precios y la creación de órdenes deben validarse en el servidor.

[Documentación de Dropi Integrations API](https://api.dropi.co/integrations/documentation)
