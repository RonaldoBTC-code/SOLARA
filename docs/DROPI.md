# Dropi Ecuador

El catálogo de SOLARA lee los productos publicados desde `public.store_products` en Supabase. Incluye una vista previa del [protector solar Disaar FPS 50, producto 40580](https://app.dropi.ec/dashboard/product-details/40580/protector-solar-50spf-uvauvb). El precio del carrito es referencial. El carrito guarda cantidades en el navegador y no solicita datos del cliente, cobra ni genera órdenes.

Para publicar u ocultar una ficha, cambia `is_listed` en el Table Editor de Supabase con una cuenta autorizada. `image_urls` admite hasta cinco enlaces públicos HTTPS a fotos autorizadas del producto, en el orden en que se mostrarán. El storefront solo puede leer fichas publicadas. Este catálogo se mantiene en Supabase y no sincroniza existencias automáticamente con Dropi.

La portada del protector Disaar recorta visualmente la foto original del tubo y la caja sin modificar la etiqueta. Los demás ángulos siguen disponibles en la ficha del proveedor.

## Verificar acceso a la API

1. Completa los datos de cuenta requeridos por el panel de Dropi y solicita una integración compatible con un storefront propio. Verifica el tipo con Dropi si tu cuenta solo ofrece plataformas predefinidas.
2. Guarda la clave de esa integración en un archivo privado `.env.dropi.local` en la raíz, bajo el nombre `DROPI_INTEGRATION_KEY`. Git ignora este archivo. Para conectarla a una Edge Function, configura la clave como secreto del servidor en Supabase.
3. Ejecuta `node --env-file=.env.dropi.local scripts/check-dropi.mjs` desde la raíz. Esta comprobación solo consulta el producto en Dropi Ecuador e informa si la API lo confirma. También acepta otro ID como argumento.

En Windows, puedes crear o abrir el archivo con `notepad .env.dropi.local` desde la raíz. Escribe `DROPI_INTEGRATION_KEY=`, pega el token después del signo igual y guarda. Usa `notepad .env.dropi.test.local` para la clave y los datos separados del sandbox. No pegues las claves en chats, capturas ni comandos.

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

## Productos candidatos

Consulta del catálogo de Dropi Ecuador del 5 de diciembre de 2026. Los costos corresponden al producto, antes de flete y comisiones.

| Producto | ID Dropi | Stock consultado | Costo de proveedor |
| --- | ---: | ---: | ---: |
| Mangas anunciadas con protección UV | 78455 | 283 | USD 3,75 |
| Sombrero táctico plegable | 179293 | 108 | USD 7,00 |
| Gorra vintage BRKLN, venta por unidad | 152344 | 197 | USD 5,85 |

Para ampliar el catálogo, prioriza las mangas y el sombrero. Confirma la bodega, el costo de despacho, las variantes, los derechos de uso de las fotos y el respaldo de cualquier afirmación de protección UV antes de publicar. Cotiza los combos por separado cuando intervengan dos proveedores.

## Flujo de cobro previsto

Para probar la interfaz, ejecuta `npm run dev` en `apps/storefront`, abre `/?checkout=pruebas#productos` y agrega una unidad de un producto al carrito. Selecciona Guayaquil o Cuenca y una transportadora. El checkout suma el flete al subtotal y simula aprobación o rechazo para tarjeta en USD y USDC a una tasa ficticia de 1:1.

Las tarifas de referencia provienen del MCP oficial de Dropi Ecuador del 5 de diciembre de 2026, con servicio normal y sin cobro contra entrega. Cada cotización cubre una unidad de un solo producto. Dropi no especificó la bodega asignada para los accesorios.

| Producto | Precio de prueba | Mejor tarifa a Guayaquil | Mejor tarifa a Cuenca |
| --- | ---: | --- | --- |
| Disaar FPS 50 (40580) | USD 18,00 | GINTRACOM · USD 5,04 | GINTRACOM · USD 5,04 |
| Mangas (78455) | USD 14,90 | GINTRACOM · USD 3,41 | SERVIENTREGA · USD 4,87 |
| Sombrero (179293) | USD 17,90 | SERVIENTREGA · USD 3,65 | SERVIENTREGA · USD 4,88 |

El catálogo de pruebas y sus dos fotos transparentes de referencia se cargan solo en desarrollo, sin consultar Supabase. La cotización en tiempo real requiere una integración autorizada de la tienda con Dropi desde el servidor.

1. El servidor valida el carrito, consulta disponibilidad y envío, y fija el importe en centavos de USD.
2. El cliente paga mediante una pasarela habilitada para Ecuador. Una confirmación verificada del proveedor actualiza el pedido una sola vez.
3. El servidor envía el pedido a Dropi y guarda su ID. Si el resultado es incierto, se concilia el pedido antes de intentar otro envío.

Para cripto, el trabajo inicial queda limitado a pruebas con activos de testnet. Antes de ofrecerlo al público, valida la modalidad con asesoría local y una pasarela que pueda operar para SOLARA. El BCE indica que los criptoactivos no son un medio de pago autorizado en Ecuador. [Comunicado del BCE](https://www.bce.fin.ec/los-criptoactivos-no-son-una-moneda-de-curso-legal-ni-un-medio-de-pago-autorizado-en-ecuador/)

[Documentación de Dropi Integrations API](https://api.dropi.co/integrations/documentation)
