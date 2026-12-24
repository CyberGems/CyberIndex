# CyberIndex

[English](README.md)

Extensión para Firefox de la suite [CyberGems](https://cybergems.org) que muestra el ranking y datos públicos del sitio que visitas. Nace como reemplazo de **Blexb - Alexa Rank Alternative**, cuya última versión es de febrero de 2023 y cuyo backend (`blexb.com`) ya no existe.

Usa todas las fuentes gratuitas que se pudieron integrar sin registro, más tres opcionales que solo necesitan una clave gratuita. La interfaz está disponible en inglés, español, alemán, francés, italiano y portugués (Brasil), y se adapta automáticamente al idioma del navegador con el inglés como respaldo.

![Popup con todas las fuentes](docs/popup-full.png)

## Qué muestra

| Sección | Fuente | Acceso | Licencia / nota |
|---|---|---|---|
| Ranking exacto y tendencia 30 días | [Tranco](https://tranco-list.eu/) | Gratis, sin clave. API 1 consulta/segundo | Lista de investigación; cita el paper NDSS 2019 |
| Ranking (snapshot) | [Cisco Umbrella](https://umbrella-static.s3-us-west-1.amazonaws.com/index.html) | Incluido en la extensión (top 100k) | Lista gratuita basada en DNS |
| Ranking (snapshot) | [Majestic Million](https://majestic.com/reports/majestic-million) | Incluido en la extensión (top 100k) | CC BY 3.0 |
| Cubo de popularidad, categoría, mejores países | [Cloudflare Radar](https://developers.cloudflare.com/radar/) | Token gratuito opcional | CC BY-NC 4.0, no comercial |
| Puntuación 0-10, posición, dominios enlazantes | [Open PageRank](https://keywordseverywhere.com/openpagerank) | Clave gratuita opcional (30.000 dominios/mes) | Grafo de Common Crawl |
| Core Web Vitals reales (LCP, INP, CLS) | [Chrome UX Report API](https://developer.chrome.com/docs/crux/api) | Clave gratuita opcional de Google Cloud | CC BY 4.0 |
| Registrador, creación, expiración, nameservers | RDAP vía [bootstrap de IANA](https://data.iana.org/rdap/dns.json) | Gratis, sin clave | Varía según el TLD |
| Primera y última captura | [Wayback Machine CDX](https://web.archive.org/cdx/) | Gratis, sin clave | |
| IP, proveedor, ASN y ubicación | [DNS de Google](https://dns.google/) + [ipwho.is](https://ipwho.is/) | Gratis, sin clave | |
| Estado HTTP y latencia | Sonda propia desde el background | Gratis, sin clave | Puede fallar si el sitio bloquea peticiones |

El **badge** de la barra de herramientas muestra el ranking (`30`, `1.2k`, `120k`) y se actualiza al cambiar de pestaña. Usa el resultado en vivo de Tranco si está en caché y, si no, el snapshot offline; el tooltip indica cuál de los dos (`(en vivo)` o `(snapshot)`).

Las fuentes que requieren clave (Cloudflare Radar, Open PageRank y CrUX) y el bloque de servicios de pago **se ocultan** hasta que el usuario configura al menos una clave. Un botón discreto en el pie abre Ajustes para activarlas. En Ajustes también existe un **modo sin red** que desactiva toda salida a internet y muestra solo el snapshot offline.

Cada fila de fuente tiene un enlace `↗` para abrirla en una pestaña nueva y contrastar los datos (Tranco API, páginas oficiales de Umbrella y Majestic, dominio en Cloudflare Radar, Open PageRank, IP en ipinfo.io, registro en ICANN Lookup, calendario de Wayback y origen en PageSpeed Insights). En modo sin red los enlaces apuntan a la página general de cada servicio y nunca llevan el dominio en la URL.

El gráfico del hero muestra las **fechas de inicio y fin** bajo el eje, una línea base de referencia y debajo el rango de posiciones del período (`mejor #… · peor #…`).

El popup tiene **una sola barra de desplazamiento vertical** (la interna de `#content`, con estilo) y **ninguna horizontal**: `html`, `body` y `#app` tienen `overflow: hidden` y altura máxima de 540 px para que Firefox no añada su propia barra del documento. El encabezado, el pie y el botón de fuentes opcionales quedan fijos.

Lo que **no** incluye: porcentaje de rebote, visitas, países de origen, fuentes de tráfico, palabras clave y sitios similares. Son datos comerciales de Similarweb, Semrush, Ahrefs o DataForSEO y no tienen equivalente público gratuito. El popup lo explica y enlaza a esas herramientas.

![Popup sin claves opcionales](docs/popup-no-keys.png)

![Popup en modo sin red](docs/popup-offline.png)

![Render progresivo mientras llegan las fuentes](docs/popup-loading.png)

![Popup con el layout real: una sola barra vertical y ninguna horizontal](docs/popup-scrollable.png)

## Instalar

Requisitos: Firefox 140 o superior en escritorio. No se ha probado en Android.

1. Abre `about:debugging#/runtime/this-firefox`.
2. Pulsa **Cargar complemento temporal…**.
3. Selecciona `extension/manifest.json` (o el zip `dist/cyberindex-0.1.4.zip`).
4. Si Firefox muestra permisos de acceso a sitios, acéptalos: hacen falta para consultar las APIs y sondear el servidor.

También se puede lanzar en desarrollo con:

```bash
npx web-ext run --source-dir extension
```

Al ser un complemento sin firmar, la carga temporal desaparece al cerrar Firefox. Para instalarlo de forma permanente haría falta firmarlo en addons.mozilla.org o usar Developer Edition / Nightly con la verificación de firmas desactivada.

## Claves opcionales

Se introducen en **Ajustes** (engranaje del popup o botón de fuentes opcionales del pie) y se guardan solo en `browser.storage.local`. Se envían únicamente al endpoint oficial de cada servicio. Cambiar cualquier ajuste vacía la caché automáticamente.

El atajo `Alt+Shift+R` abre el popup (se cambia en `about:addons` → icono de engranaje → «Administrar atajos de extensiones»). El botón de copiar del encabezado vuelca un resumen en texto plano al portapapeles. Ajustes incluye además las atribuciones y licencias de todas las fuentes y el interruptor de **modo sin red**.

- **Cloudflare Radar**: token personalizado con permiso `Account → Radar → Read`. [Guía](https://developers.cloudflare.com/radar/get-started/first-request/)
- **Open PageRank**: clave gratuita de Keywords Everywhere. [Crear clave](https://keywordseverywhere.com/account/openpagerank)
- **CrUX**: habilitar la Chrome UX Report API en Google Cloud y crear una clave de API. [Documentación](https://developer.chrome.com/docs/crux/api)

Las claves no pueden viajar dentro de la extensión: cualquiera podría extraerlas del paquete. Por eso son opcionales y las introduce el usuario.

## Localización

Todas las cadenas visibles viven en `extension/_locales/<lang>/messages.json` y se cargan con `browser.i18n`, usando `__MSG_*__` en `manifest.json` y las páginas HTML. Firefox elige el idioma que coincide con el del navegador; `default_locale` es `en`, que se usa cuando el idioma del navegador no está entre los seis catálogos incluidos (`en`, `es`, `de`, `fr`, `it`, `pt_BR`). Los números y las fechas siguen `browser.i18n.getUILanguage()`.

Los seis catálogos se generan desde un único registro en `scripts/build_locales.py`, que garantiza claves y placeholders idénticos. Ejecuta `node scripts/check-i18n.mjs` como guard antes de commitear.

## Estructura

```
extension/
  manifest.json          MV3, Firefox 140+, default_locale en, gecko id cyberindex@cybergems.org, atajo Alt+Shift+R
  _locales/              Seis catálogos de mensajes (en, es, de, fr, it, pt_BR)
  background.js          Event page: PSL, snapshot offline, fuentes, caché, badge, mensajes
  data/
    tranco.json          Top 100k de Tranco (2,3 MB)
    umbrella.json        Top 100k de Cisco Umbrella (4,1 MB)
    majestic.json        Top 100k de Majestic Million (2,4 MB)
    psl.json             Reglas ICANN y PRIVATE de la Public Suffix List (173 KB)
  popup/                 Interfaz del popup (HTML, CSS, JS)
  options/               Pantalla de ajustes
  icons/                 Iconos PNG 16, 32, 48 y 96
scripts/
  build_locales.py       Genera los seis catálogos _locales desde un único registro
  check-i18n.mjs         Guard de paridad de catálogos y cadenas externalizadas
  i18n-stub.mjs          Stub de browser.i18n para los tests VM de Node
  build_offline_data.py  Descarga las tres listas y genera extension/data/*.json
  build_psl.py           Descarga la Public Suffix List y genera psl.json
  build_icons.py         Genera los iconos PNG sin dependencias
  smoke_test.mjs         Prueba el background en Node contra las APIs reales
  render_smoke.mjs       Prueba el render del popup en Node con DOM simulado (sin red)
  build_preview.mjs      Genera una vista previa estática del popup con datos mock
dist/
  cyberindex-0.1.4.zip     Paquete listo para cargar en Firefox
docs/
  popup-full.png, popup-no-keys.png, popup-offline.png, popup-loading.png
  popup-scrollable.png
```

### Cómo funciona

1. El popup obtiene la URL de la pestaña activa y envía `getReport` al background.
2. El background reduce el host a dominio registrable con la Public Suffix List (`blog.example.co.uk → example.co.uk`), incluida la sección **PRIVATE** para no confundir blogs en plataformas como Blogspot o GitHub Pages con la plataforma entera. CrUX y DNS consultan el host visitado con reintentos en `www` y el apex.
3. **Render progresivo**: el background envía al instante un mensaje `partial` con los datos offline, y el popup los pinta enseguida. Cada fuente de red se consulta en paralelo y se envía con su propio mensaje `kind: "source"` en cuanto termina; cada fila muestra `Consultando…` solo mientras espera a su fuente. El informe final llega al cerrar `sendResponse`. Todo lleva `requestId` para descartar mensajes de una carga antigua.
4. Los timeouts de las fuentes son de 6 a 12 s y las tres consultas DNS van en paralelo, de modo que ninguna fuente lenta bloquea a las demás.
5. Las fuentes que necesitan clave y no la tienen **no se consultan** (no salen peticiones con `missingKey`). Los errores de una fuente no afectan a las demás. El contador del pie suma solo fuentes con datos reales y ya mostradas.
6. El informe y la sonda se guardan por **host** en `browser.storage.local` (30 y 5 minutos). La poda usa un índice durable (`cache:index`) en storage, no contadores en memoria, así que funciona aunque Firefox descargue el event page entre consultas. El botón de actualizar fuerza una consulta nueva.
7. El badge lee el ranking en vivo cacheado si existe y, si no, carga únicamente `tranco.json` del snapshot. Los tres ficheros offline se cargan bajo demanda. Las etiquetas del badge tienen **como máximo 4 caracteres** (`1.0k`, `10k`, `995k`, `1M`) y quedan vacías si el sitio no está en las listas. Al cambiar ajustes, `storage.onChanged` refresca los badges de las pestañas abiertas.
8. Todo texto dinámico pasa por `esc()` antes de insertarse.

Los datos del snapshot offline están divididos en tres ficheros para que cada uno quede por debajo de 5 MB, el límite que usa `web-ext lint`.

## Reconstruir los datos y validar

```bash
# Datos offline (descarga ~100 MB en scripts/.cache; se puede borrar después)
python scripts/build_offline_data.py --limit 100000
python scripts/build_psl.py
python scripts/build_icons.py
python scripts/build_locales.py

# Guard de localización (sin red)
node scripts/check-i18n.mjs

# Prueba real del background contra las APIs (necesita red)
node scripts/smoke_test.mjs www.github.com

# Prueba también con claves inválidas para verificar el manejo de errores
FAKE_KEYS=1 node scripts/smoke_test.mjs www.github.com

# Prueba de render del popup (todas las ramas y enlaces, sin red)
node scripts/render_smoke.mjs

# Lint y empaquetado
npx web-ext lint --source-dir extension
npx web-ext build --source-dir extension --artifacts-dir dist --filename cyberindex-0.1.4.zip --overwrite-dest

# Vista previa del popup sin abrir Firefox -> scripts/.cache/preview.html
node scripts/build_preview.mjs
node scripts/build_preview.mjs --missing
node scripts/build_preview.mjs --offline
node scripts/build_preview.mjs --loading
node scripts/build_preview.mjs --scrollable   # layout real, con scroll interno
```

Estado verificado durante la construcción:

- `web-ext lint`: 0 errores, 0 avisos, 0 notas.
- `check-i18n.mjs`: las 154 claves x 6 idiomas alineadas, placeholders coincidentes, ninguna clave `__MSG__` ausente y ninguna cadena en español en el código de la extensión.
- `smoke_test.mjs` contra `www.github.com`: 36/36 comprobaciones (PSL ICANN y PRIVATE, formato del badge con longitud máxima de 4 caracteres, Tranco, Umbrella, Majestic, RDAP, Wayback, DNS/geo, sonda HTTP, caché por host e índice en disco, poda tras simular el reinicio del event page, progreso, badge en vivo y snapshot, modo sin red incluso con informe online previo en caché y con 0 peticiones de red) y 3/3 con claves inválidas.
- `render_smoke.mjs`: todas las ramas del popup (con claves, sin claves, progresivo, modo sin red, todas las fuentes fallando y dominio raíz) sin errores de referencia, con enlaces `https://` limpios, `target="_blank"` y `rel="noopener noreferrer"`, y sin fugas del dominio en los enlaces del modo sin red.
- Las fuentes con clave (Radar, Open PageRank, CrUX) no se han probado con claves válidas porque no había ninguna disponible. Su parsing sigue la documentación oficial y el caso de clave inválida sí está probado.
- El popup se ha revisado con capturas de Chrome headless sobre datos mock; no se ha pulsado dentro de Firefox.

## Limitaciones conocidas

- El snapshot offline solo cubre el top 100k de Umbrella y Majestic. Para dominios fuera de él, esas dos filas muestran `—`; Tranco en vivo sigue cubriendo el top 1.000.000.
- El bucket de popularidad de CrUX (top 1k, 10k, 100k…) solo está disponible en BigQuery, no en su API. Por eso la extensión solo muestra Core Web Vitals.
- Cloudflare Radar solo da ranking exacto para el top 100; el resto son cubos (top 2.000, top 200.000…).
- La sonda HTTP y el resto de peticiones salen desde el navegador: sitios que bloquean bots o que exigen cookies pueden responder de forma distinta a una visita normal.
- Los datos de terceros tienen sus licencias (Radar CC BY-NC 4.0, Majestic CC BY 3.0, CrUX CC BY 4.0, Tranco cita obligatoria). Las atribuciones ya se muestran en Ajustes, pero antes de publicar en addons.mozilla.org hay que revisar el uso no comercial de Radar.
- Seis idiomas están incluidos, pero las traducciones no han sido revisadas por hablantes nativos. Para añadir otro idioma basta una entrada nueva en `scripts/build_locales.py` y regenerar los catálogos.
