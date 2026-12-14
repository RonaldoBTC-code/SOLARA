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
4. Tras cambiar precios o perfiles, revisa que los intervalos activos recorran todos los centavos del subtotal una sola vez. Conserva las tarifas específicas como intervalos de un solo importe y actualiza la referencia con cotizaciones de Dropi por proveedor.

[Combinación de tarifas en Shopify](https://help.shopify.com/en/manual/fulfillment/setup/shipping-profiles/combined-shipping-rates)
