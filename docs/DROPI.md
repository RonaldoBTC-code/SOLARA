# Dropi Ecuador

El catálogo de SOLARA incluye una vista previa del [protector solar Disaar FPS 50, producto 40580](https://app.dropi.ec/dashboard/product-details/40580/protector-solar-50spf-uvauvb). El precio del carrito es referencial. El carrito no solicita datos del cliente, cobra ni genera órdenes.

## Verificar acceso a la API

1. Completa los datos de cuenta requeridos por el panel de Dropi y solicita una integración compatible con un storefront propio. Verifica el tipo con Dropi si tu cuenta solo ofrece plataformas predefinidas.
2. Guarda la clave de esa integración en un archivo privado `.env.dropi.local` en la raíz, bajo el nombre `DROPI_INTEGRATION_KEY`. Git ignora este archivo. Para conectarla a una Edge Function, configura la clave como secreto del servidor en Supabase.
3. Ejecuta `node --env-file=.env.dropi.local scripts/check-dropi.mjs` desde la raíz. Esta comprobación solo consulta el producto en Dropi Ecuador e informa si la API lo confirma. También acepta otro ID como argumento.

## Probar un pedido en sandbox

Solicita a Dropi acceso al sandbox para Ecuador y pide que confirmen el host, la clave de pruebas, un producto simple, una ciudad y un teléfono de prueba. Usa el canal de soporte de tu cuenta. La clave de producción y la clave de pruebas se guardan por separado.

En la raíz, crea `.env.dropi.test.local` con estas variables. Git ignora ese archivo:

```dotenv
DROPI_TEST_INTEGRATION_KEY=
DROPI_TEST_PRODUCT_ID=
DROPI_TEST_CITY_ID=
DROPI_TEST_PRICE_CENTS=
DROPI_TEST_PHONE=
```

Rellena los datos de prueba que confirme Dropi. `DROPI_TEST_PRICE_CENTS` es el precio unitario en centavos de USD. El script apunta exclusivamente a `https://test-api.dropi.co`. Si Dropi asigna otro host para Ecuador, confirma el cambio antes de ejecutar la prueba.

```sh
node --env-file=.env.dropi.test.local scripts/test-dropi-order.mjs
node --env-file=.env.dropi.test.local scripts/test-dropi-order.mjs --submit
```

El primer comando comprueba el producto con un GET. Solo `--submit` crea una orden de una unidad y después consulta su ID. Si la creación queda sin confirmar, verifica el panel del sandbox antes de volver a enviar.

Antes de habilitar pedidos en la tienda, confirma precios, stock y cobertura de envío. La validación y la creación de órdenes de la tienda deben ejecutarse en el servidor.

[Documentación de Dropi Integrations API](https://api.dropi.co/integrations/documentation)
