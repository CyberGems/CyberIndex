# CyberRank: texto de la ficha de AMO (Español)

Referencia para copiar y pegar en el formulario de envío de addons.mozilla.org.

## Nombre

CyberRank

## Resumen (descripción corta)

Ranking público y datos del sitio que visitas: Tranco, Cisco Umbrella, Majestic Million, Open PageRank, CrUX, RDAP, Wayback, DNS/IP y estado HTTP.

## Descripción (larga)

CyberRank muestra el ranking público y los datos públicos del sitio web de tu pestaña activa, sin cuentas, telemetría ni backend de CyberGems.

Abre el popup (botón de la barra o `Alt+Shift+R`) para ver:

- **Ranking de Tranco en vivo y tendencia de 30 días**, con gráfica y cambio de posición.
- **Snapshots offline de ranking** de Cisco Umbrella y Majestic Million, con cobertura del top 1.000.000 de dominios de cada uno.
- **Puntuación de Open PageRank** (clave de API gratuita opcional) con ranking y dominios de referencia.
- **Core Web Vitals** de Chrome UX Report (clave opcional de Google Cloud): LCP, INP y CLS.
- **Datos de registro** vía RDAP: registrador, fechas de creación y expiración, estado y servidores de nombres.
- **Wayback Machine**: primera y última captura.
- **DNS, IP, proveedor, ASN y ubicación** del host visitado.
- **Estado HTTP y latencia** mediante una sonda de la extensión.

El badge de la barra de herramientas muestra el ranking compacto de la pestaña activa usando el resultado en vivo cacheado o el snapshot incluido. El popup se renderiza de forma progresiva, tiene botón para copiar el informe y enlaza cada fila a su fuente para contrastar los datos.

El **modo sin red** de Ajustes desactiva toda petición de red saliente y muestra solo los snapshots incluidos. La interfaz está disponible en inglés, español, alemán, francés, italiano y portugués de Brasil.

Privacidad: el dominio visitado solo se envía a esas fuentes públicas al abrir el popup o actualizarlo, y las claves opcionales se guardan en local en el navegador. Consulta la política de privacidad para la lista completa de endpoints y datos.

Código y licencia: GPL-3.0, repositorio en https://github.com/CyberGems/CyberIndex.

## Categoría

- Principal: Search Tools
- Secundaria: Web Development

## Etiquetas (sugeridas)

ranking, tranco, website analysis, domain data, alexa alternative, seo

## Licencia

GNU General Public License v3.0 (GPL-3.0)

## Enlaces

- Página de inicio: https://github.com/CyberGems/CyberIndex
- Correo de soporte: hello@cybergems.org
- Soporte: https://github.com/CyberGems/CyberIndex/issues
- Política de privacidad: https://github.com/CyberGems/CyberIndex/blob/main/PRIVACY.es.md
- Notas de revisor: `docs/amo-reviewer-notes.md` en el repositorio

## Notas de versión 1.0.0

Primera versión pública.

- Popup con ranking de Tranco en vivo y tendencia de 30 días, Cisco Umbrella, Majestic Million, Open PageRank y Chrome UX Report (claves opcionales), RDAP, Wayback Machine, DNS/geolocalización de IP, y estado y latencia HTTP.
- Badge en la barra de herramientas con el ranking compacto de la pestaña activa.
- Modo sin red y snapshots incluidos del top 1.000.000 de Tranco, Cisco Umbrella y Majestic Million.
- Copiar informe, gráfica de tendencia, render progresivo y enlaces a las fuentes.
- Seis idiomas de interfaz: inglés, español, alemán, francés, italiano y portugués de Brasil.
