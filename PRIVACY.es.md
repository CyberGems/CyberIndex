# Política de privacidad de CyberRank

CyberRank es una extensión de Firefox de CyberGems que muestra el ranking público y datos públicos del sitio web que visitas. Esta política explica qué datos procesa la extensión y adónde van.

Contacto: hello@cybergems.org

## Datos que procesa la extensión

- **Dominio visitado**: al abrir el popup o actualizarlo, la extensión extrae el dominio registrable de la URL de la pestaña activa (por ejemplo `example.com`) y lo usa para consultar las fuentes públicas que aparecen abajo.
- **Dirección del servidor**: la extensión resuelve el registro A del host visitado y envía esa dirección IP a un servicio de geolocalización de IP.
- **Sonda al servidor**: la extensión envía una petición HTTP GET al propio sitio visitado para mostrar su código de estado y su tiempo de respuesta.
- **Ajustes y claves de API**: las claves opcionales de Open PageRank y Chrome UX Report que introduzcas se guardan solo en este perfil del navegador (`browser.storage.local`). Nunca se envían a otro sitio que no sea la API oficial correspondiente.
- **Caché local**: los informes y las sondas se guardan en caché dentro de `browser.storage.local` durante 30 y 5 minutos para que el popup no repita peticiones. Puedes borrarla desde Ajustes en cualquier momento.

## Lo que la extensión nunca recopila

- No se guarda ni se transmite el historial de navegación.
- No se leen contenidos de páginas, datos de formularios, contraseñas, cookies ni datos personales.
- No se usan cuentas, analítica, telemetría ni informes de fallos.
- No se envía nada a servidores de CyberGems: el proyecto no tiene backend.

## Servicios de terceros

Los datos se envían solo al abrir el popup o pulsar actualizar, y siempre por HTTPS. La extensión envía el dominio visitado (o la IP resuelta del servidor) a:

| Servicio | Finalidad | Dato enviado |
|---|---|---|
| Tranco (tranco-list.eu) | ranking en vivo y tendencia de 30 días | dominio visitado |
| Bootstrap RDAP de IANA y servidor RDAP del registro (data.iana.org) | datos de registro | dominio visitado |
| Google Public DNS (dns.google) | consulta del registro A | host visitado |
| ipwho.is | geolocalización de IP, ISP y ASN | IP resuelta del servidor |
| Wayback Machine CDX (web.archive.org) | primera y última captura | dominio visitado |
| Open PageRank (keywordseverywhere.com) | opcional, solo con tu clave | dominio visitado |
| Chrome UX Report (googleapis.com) | opcional, solo con tu clave | origen visitado |

La extensión también enlaza a sitios de terceros (las fuentes, ICANN Lookup, ipinfo.io, PageSpeed Insights y herramientas de tráfico de pago) en pestañas nuevas; esos sitios solo se contactan si haces clic en un enlace.

## Modo sin red

Cuando el **Modo sin red** está activado en Ajustes, la extensión no hace ninguna petición de red saliente y muestra solo los snapshots de ranking incluidos en el paquete. El dominio visitado no se envía a ninguna parte.

## Conservación de datos

La extensión guarda los ajustes, las claves opcionales y la caché de corta duración localmente en `browser.storage.local` hasta que los borras (Ajustes tiene un botón para vaciar la caché) o Firefox elimina la extensión. La extensión no conserva datos en ningún servidor.

## Permisos

- `storage`: guarda ajustes, claves opcionales y caché en local.
- `tabs`: lee la URL de la pestaña activa para mostrar el badge y el informe del popup.
- `clipboardWrite`: permite que el botón de copiar escriba el informe en texto plano en el portapapeles.
- `<all_urls>`: permite la sonda HTTP contra el sitio visitado y las peticiones a las APIs públicas.
- `browsingActivity`: declara el procesamiento del dominio visitado descrito arriba.

## Cambios y contacto

Las actualizaciones de esta política se publicarán en este repositorio. Las preguntas se pueden enviar a hello@cybergems.org.

Última actualización: 2026-12-24.
