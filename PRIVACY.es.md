# Política de privacidad de CyberRank

CyberRank es una extensión de Firefox de CyberGems que muestra el ranking público y datos públicos del sitio web que visitas. Esta política explica qué datos procesa la extensión y adónde van.

Contacto: hello@cybergems.org

## Datos que procesa la extensión

- **Dominio visitado**: al abrir el popup o actualizarlo, la extensión extrae el dominio registrable de la URL de la pestaña activa (por ejemplo `example.com`) y lo usa para consultar las fuentes públicas que aparecen abajo.
- **Dirección del servidor**: la extensión resuelve el registro A del host visitado y envía esa dirección IP a un servicio de geolocalización de IP.
- **Sonda al servidor**: la extensión envía una petición HTTPS GET al propio sitio visitado para mostrar el estado de la primera respuesta y su tiempo de respuesta. No sigue redirecciones ni recurre a HTTP.
- **Ajustes**: la preferencia de modo sin red se guarda solo en este perfil del navegador (`browser.storage.local`) y nunca se transmite.
- **Caché local**: los informes y las sondas se guardan en caché dentro de `browser.storage.local` durante 30 y 5 minutos para que el popup no repita peticiones. Puedes borrarla desde Ajustes en cualquier momento.

## Lo que la extensión nunca recopila

- No se guarda ni se transmite el historial de navegación.
- No se leen contenidos de páginas, datos de formularios, contraseñas, cookies ni datos personales.
- No se usan cuentas, analítica, telemetría ni informes de fallos.
- No se envía nada a servidores de CyberGems: el proyecto no tiene backend.

## Servicios de terceros

Los datos se envían solo al abrir el popup o pulsar actualizar, y siempre por HTTPS. No se siguen redirecciones de las API y se omiten registros RDAP sin endpoint HTTPS. La extensión envía el dominio visitado (o la IP resuelta del servidor) a:

- Tranco (tranco-list.eu): ranking en vivo y tendencia de 30 días. Dato enviado: dominio visitado.
- Bootstrap RDAP de IANA y servidor RDAP del registro (data.iana.org): datos de registro. Dato enviado: dominio visitado.
- Google Public DNS (dns.google): consulta del registro A. Dato enviado: host visitado.
- ipwho.is: geolocalización de IP, ISP y ASN. Dato enviado: IP resuelta del servidor.
- Wayback Machine CDX (web.archive.org): primera y última captura. Dato enviado: dominio visitado.

La extensión también enlaza a sitios de terceros (las fuentes, ICANN Lookup e ipinfo.io) en pestañas nuevas; esos sitios solo se contactan si haces clic en un enlace.

## Modo sin red

Cuando el **Modo sin red** está activado en Ajustes, la extensión no hace ninguna petición de red saliente y muestra solo los snapshots de ranking incluidos en el paquete. El dominio visitado no se envía a ninguna parte.

## Navegación privada

CyberRank está deshabilitado en ventanas privadas y no procesa ni guarda en caché datos de navegación privada.

## Conservación de datos

La extensión guarda la preferencia de modo sin red y la caché de corta duración localmente en `browser.storage.local` hasta que los borras (Ajustes tiene un botón para vaciar la caché) o Firefox elimina la extensión. La extensión no conserva datos en ningún servidor.

## Permisos

- `storage`: guarda el ajuste de modo sin red y la caché en local.
- `clipboardWrite`: permite que el botón de copiar escriba el informe en texto plano en el portapapeles.
- `<all_urls>`: permite la sonda HTTPS contra el sitio visitado, las peticiones a las APIs públicas y leer la URL de la pestaña activa para el badge y el informe del popup.
- `browsingActivity`: declara el procesamiento del dominio visitado descrito arriba.

## Cambios y contacto

Las actualizaciones de esta política se publicarán en este repositorio. Las preguntas se pueden enviar a hello@cybergems.org.

Última actualización: 2026-12-24.
