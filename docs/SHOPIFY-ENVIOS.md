# Envíos de SOLARA en Shopify

Vigente desde el 13 de diciembre de 2026 en [SOLARA](https://solaraec.myshopify.com/). La validación utilizó el checkout público con direcciones ficticias y terminó antes de confirmar la compra.

## Configuración de los 11 productos

En Shopify, los perfiles del dúo TOCOBO, las barras TOCOBO, Disaar y accesorios tienen intervalos continuos por subtotal, sin huecos ni máximos que bloqueen carritos grandes. Los combos de botella con mangas y gafas con sombrilla se desglosan en sus componentes de Shopify Bundles. Todos los intervalos activos usan el nombre **Envío a domicilio · Dropi**. Cuando el carrito cruza perfiles, Shopify suma la tarifa aplicable de cada despacho.

Cada perfil conserva los importes específicos ya definidos, excepto el carrito de USD 66,80, cuyo flete ahora es USD 17,51. El checkout muestra una tarifa configurada en Shopify. Las cotizaciones con recaudo de Gintracom obtenidas por el MCP de Dropi Ecuador para Quito, Guayaquil y Cuenca sirvieron para fijar los importes. Para el carrito de USD 66,80 se usó el máximo cotizado entre esas tres ciudades. A otros destinos y cantidades el costo de liquidación de Dropi puede variar.

| Perfil | Hasta USD 149,99, cuando el subtotal no tiene tarifa específica | Desde USD 150,00 |
| --- | ---: | ---: |
| Dúo TOCOBO | USD 6,55 | USD 8,97 |
| Barras TOCOBO | USD 6,15 | USD 7,96 |
| Disaar | USD 6,39 | USD 8,56 |
| Accesorios y componentes de los combos | USD 7,66 | USD 11,75 |

El primer tramo usa el máximo observado en las cotizaciones de dos unidades por perfil y el segundo, de cinco. En accesorios se cotizaron juntas botella y mangas del mismo proveedor. Las tarifas son referencias operativas para el conjunto del perfil. No se ha comprobado el costo real de todas las posibles combinaciones de bodegas, especialmente en carritos grandes.

## Resultados de checkout

| Escenario | Subtotal | Envío | Total | Muestra |
| --- | ---: | ---: | ---: | --- |
| Botella + Cotton Soft + mangas + Disaar · una unidad de cada uno | USD 66,80 | USD 17,51 | USD 84,31 | Quito, Guayaquil y Cuenca |
| Mismos cuatro productos · dos unidades de cada uno | USD 133,60 | USD 20,20 | USD 153,80 | Un código postal de cada provincia continental |
| Los 11 productos publicados · dos unidades de cada uno | USD 444,40 | USD 37,24 | USD 481,64 | Quito, Guayaquil y Cuenca |

La muestra continental incluyó Cuenca, Guaranda, Azogues, Tulcán, Latacunga, Riobamba, Machala, Esmeraldas, Guayaquil, Ibarra, Loja, Babahoyo, Portoviejo, Macas, Tena, Puyo, Quito, Ambato, Zamora, Nueva Loja, Puerto Francisco de Orellana, Santo Domingo y Santa Elena.

En Galápagos, Shopify no ofreció envío para el carrito de ocho artículos en los códigos 200101, 200102 y 200103, ni para el carrito de 22 artículos en 200101. El bloqueo utiliza la regla existente para el prefijo postal `20*` en Sift Free. Esta modalidad tiene un límite de 40 pedidos por periodo de 30 días. Conviene comprobar la regla al acercarse al límite y después de cambiar el nombre de una tarifa. El retiro en agencia depende de que Dropi y el transportista lo habiliten para la cuenta.

## Repetir la verificación

1. Abre el [catálogo de SOLARA](https://solaraec.myshopify.com/#productos). Elige unidades y combina productos de más de un perfil.
2. Pasa al checkout, introduce una dirección de prueba y revisa que el subtotal, los despachos y el total coincidan. Usa 170401 para Quito, 090313 para Guayaquil y 010101 para Cuenca.
3. Repite con 200101 y comprueba que el checkout quede sin envío. Detén la prueba antes de confirmar.

## Actualización del 16 de diciembre de 2026

La restricción general anterior cambia para «Envío a domicilio · Dropi». En Ecuador, Sift oculta este método en los intervalos 200000–200101, 200103–200349 y 200351–209999. Los demás métodos conservan sus restricciones. Puerto Ayora admite 200102 y 200350. Disaar mostró USD 23,04 en ambos y en Quito. Sin tarifa en 200101, 200103 y 200351. Dropi cotizó Santa Cruz por Servientrega. No usar la tarifa genérica de San Cristóbal para Puerto Baquerizo Moreno, donde la búsqueda específica carece de servicio. El precio al cliente sigue la tarifa de Shopify. No se ofrece contra entrega.

Sift Free bloquea la edición desde 30 pedidos y suspende las reglas a los 40 en 30 días. Revisar antes de llegar a 30. Para revertir la apertura, volver a añadir «Envío a domicilio · Dropi» a la regla EC 20* antes de quitar los tres intervalos.

Mercados CJ ampliados por región con las tarifas existentes. Controles con dos viseras y dos gorras, subtotal USD 63,60.

| Región añadida | Control | Envío USD | Total USD |
| --- | --- | ---: | ---: |
| Florida | Miami 33101 | 11,96 | 75,56 |
| Columbia Británica | Vancouver V6B 1A1 | 8,72 | 72,32 |
| Barcelona | Barcelona 08001 | 8,17 | 71,77 |
| Jalisco | Guadalajara 44100 | 10,16 | 73,76 |

Se cotizaron las 14 combinaciones por destino con CJ. Los controles de checkout cubren una dirección por región, sin ejecutar el pago.

## Carrito sincronizado

El cliente web usa el carrito de Shopify del navegador. Al cargar lee las variantes de Shopify, antes de modificar comprueba que las cantidades coincidan y antes de ir a /checkout vuelve a leerlas. Una línea desconocida o un cambio en otra pestaña detienen la operación. Al cambiar de catálogo desde el selector de país se guarda una copia local de las cantidades del catálogo anterior. Las cuatro regiones internacionales comparten los productos CJ. En el primer acceso prevalece Shopify sobre el carrito local de versiones anteriores.

Ejecutar `npm test` en apps/storefront. Para la revisión manual, usar una sesión nueva por mercado, agregar las dos referencias, recargar, comprobar cantidades y después quitar ambas. No confirmar el pago. El 16 de diciembre la API del carrito devolvió estos resultados en USD.

| Mercado | Referencias | Códigos con tarifa | Subtotal | Envío | Suma |
| --- | --- | --- | ---: | ---: | ---: |
| Ecuador | Un combo de cada tipo | 170401, 090101, 010101, 200350 | 66,70 | 7,66 | 74,36 |
| EE. UU. | Dos viseras y dos gorras | 10001, 33101 | 63,60 | 11,96 | 75,56 |
| Canadá | Dos viseras y dos gorras | M5V 3L9, V6B 1A1 | 63,60 | 8,72 | 72,32 |
| España | Dos viseras y dos gorras | 28001, 08001 | 63,60 | 8,17 | 71,77 |
| México | Dos viseras y dos gorras | 06000, 44100 | 63,60 | 10,16 | 73,76 |

El código 200101 quedó sin tarifa. La suma solo incluye subtotal y envío. Repetir en el checkout antes de una campaña si cambian los precios o destinos.

TikTok Ecuador tiene conjuntos de dos artículos individuales. Shopify rechazó publicar los productos paquete en ese canal. No anunciar el precio del conjunto como si el descuento se aplicara al elegir dos artículos separados. El precio de combo exige elegir el paquete en SOLARA.
4. Tras cambiar precios o perfiles, revisa que los intervalos activos recorran todos los centavos del subtotal una sola vez. Conserva las tarifas específicas como intervalos de un solo importe y actualiza la referencia con cotizaciones de Dropi por proveedor.

[Combinación de tarifas en Shopify](https://help.shopify.com/en/manual/fulfillment/setup/shipping-profiles/combined-shipping-rates)
