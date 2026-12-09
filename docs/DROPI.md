# Dropi Ecuador

La demo lee seis fichas de `public.store_products` y tres combos de `public.store_combos` en Supabase. El carrito guarda cantidades en el navegador y permite probar subtotales de referencia.

Edita las fichas y sus precios en `store_products`. Guarda las fotos de catálogo en el bucket `catalog-photos` y actualiza `image_urls` con hasta cinco enlaces públicos en el orden deseado. Usa `store_combos` para editar el precio total del combo en centavos y `store_combo_items` para elegir sus fichas y su orden. Cada combo muestra las fotos de los productos que incluye y se oculta si se retira alguna de esas fichas. `is_listed` controla la publicación de cada ficha y combo. El navegador tiene acceso de solo lectura a los registros publicados. Las existencias se consultan en Dropi por separado.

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

Consulta del MCP de Dropi Ecuador del 5 de diciembre de 2026. Los costos son de proveedor, antes de flete y comisiones.

| Candidato | ID Dropi | Stock | Costo | Proveedor |
| --- | ---: | ---: | ---: | ---: |
| Gafas de sol ovaladas retro, unidad | 151535 | 967 | USD 4,55 | 10802 |
| Gafas de sol estilo retro, unidad | 151528 | 982 | USD 4,55 | 10802 |
| Gafas de sol estilo aviador, unidad | 151524 | 973 | USD 4,55 | 10802 |
| Sombrilla pequeña de 60 cm | 183196 | 548 | USD 5,85 | 10802 |
| Sombrilla de 55 cm | 151830 | 709 | USD 3,90 | 10802 |
| Sombrero unisex | 110944 | 390 | USD 9,00 | 1001 |
| Bolso y sombrero | 123767 | 52 | USD 4,99 | 23918 |
| Cuellera balaclava deportiva | 196956 | 100 | USD 5,50 | 28349 |
| Botella plegable de silicona | 144782 | 390 | USD 5,30 | 1001 |
| Funda impermeable para celular | 163685 | 1.006 | USD 1,10 | 10802 |
| Sombrilla para parabrisas | 142404 | 151 | USD 3,60 | 95836 |
| Protector solar hidratante anunciado como FPS 50+ | 197483 | 100 | USD 5,32 | 125258 |

Primera selección para validar flete y margen. Gafas ovaladas retro, sombrilla de 55 cm y botella plegable. Las gafas y la sombrilla comparten proveedor. La botella comparte proveedor con las mangas. Confirma bodega y tarifa conjunta antes de ofrecerlos como combo.

Antes de publicar, confirma variantes y disponibilidad, permiso para usar las fotos y evidencia de protección UV para las gafas. Para el protector solar, verifica además el etiquetado, el origen y la documentación sanitaria aplicable.

## Flujo de cobro previsto

Para probar la interfaz, ejecuta `npm run dev` en `apps/storefront` y abre `/?checkout=pruebas#productos`. Añade uno de los combos al carrito, selecciona Guayaquil o Cuenca y elige una transportadora. El checkout suma el flete al subtotal y simula aprobación o rechazo para tarjeta en USD y USDC a una tasa ficticia de 1:1.

Las tarifas de referencia provienen del MCP oficial de Dropi Ecuador del 5 de diciembre de 2026, con servicio normal y sin cobro contra entrega. Cada tarifa cubre un producto individual o un combo, según la tabla. Dropi no especificó la bodega asignada a los accesorios.

| Producto | Precio de prueba | Mejor tarifa a Guayaquil | Mejor tarifa a Cuenca |
| --- | ---: | --- | --- |
| Disaar FPS 50 (40580) | USD 18,00 | GINTRACOM · USD 5,04 | GINTRACOM · USD 5,04 |
| Mangas (78455) | USD 14,90 | GINTRACOM · USD 3,41 | SERVIENTREGA · USD 4,87 |
| Sombrero (179293) | USD 17,90 | SERVIENTREGA · USD 3,65 | SERVIENTREGA · USD 4,88 |
| Mangas y sombrero juntos | USD 32,80 | GINTRACOM · USD 3,51 | SERVIENTREGA · USD 4,93 |
| Botella plegable y mangas | USD 33,80 | GINTRACOM · USD 3,53 | SERVIENTREGA · USD 4,94 |
| Gafas retro y sombrilla | USD 33,80 | LAARCOURIER · USD 5,12 | LAARCOURIER · USD 5,12 |

En la demo de Vercel, el carrito consulta Dropi desde el servidor para una unidad del dúo TOCOBO (BM180) a USD 20,00 con destino Quito, Guayaquil o Cuenca. Configura `DROPI_INTEGRATION_KEY` como variable sensible del entorno Production en Vercel y vuelve a desplegar. El servidor usa el peso del catálogo de Dropi y solicita la cotización sin cobro contra entrega. El carrito indica si muestra una cotización en vivo o una tarifa de referencia. Los pedidos y cobros del carrito siguen siendo simulados.

### Comparación de combos

Para comparar margen, se fijó el mismo precio de prueba de USD 33,80 para ambos combos. El precio declarado fue USD 17,90 para las gafas, USD 15,90 para la sombrilla, USD 18,90 para la botella y USD 14,90 para las mangas.

| Combo | Costo de producto | Flete a Guayaquil | Flete a Cuenca | Margen Guayaquil | Margen Cuenca |
| --- | ---: | --- | --- | ---: | ---: |
| Gafas retro (151535) y sombrilla (151830) | USD 8,45 | LAARCOURIER · USD 5,12 | LAARCOURIER · USD 5,12 | USD 20,23 | USD 20,23 |
| Botella (144782) y mangas (78455) | USD 9,05 | GINTRACOM · USD 3,53 | SERVIENTREGA · USD 4,94 | USD 21,22 | USD 19,81 |

El margen descuenta el costo de producto y el flete cuando SOLARA lo absorbe. Faltan comisiones, impuestos y devoluciones. Ambos combos están en pruebas. Gafas y sombrilla deja USD 0,42 más de margen en Cuenca. Botella y mangas deja USD 20,52 de margen promedio con el mismo peso para ambas ciudades.

1. El servidor valida el carrito, consulta disponibilidad y envío, y fija el importe en centavos de USD.
2. El cliente paga mediante una pasarela habilitada para Ecuador. Una confirmación verificada del proveedor actualiza el pedido una sola vez.
3. El servidor envía el pedido a Dropi y guarda su ID. Si el resultado es incierto, se concilia el pedido antes de intentar otro envío.

Para cripto, el trabajo inicial queda limitado a pruebas con activos de testnet. Antes de ofrecerlo al público, valida la modalidad con asesoría local y una pasarela que pueda operar para SOLARA. El BCE indica que los criptoactivos no son un medio de pago autorizado en Ecuador. [Comunicado del BCE](https://www.bce.fin.ec/los-criptoactivos-no-son-una-moneda-de-curso-legal-ni-un-medio-de-pago-autorizado-en-ecuador/)

[Documentación de Dropi Integrations API](https://api.dropi.co/integrations/documentation)
