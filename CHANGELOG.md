# Changelog

All notable changes to CyberRank are documented in this file.

## [Unreleased]

### 🇺🇸 English

- All remote requests require HTTPS; API redirects are not followed and RDAP registries without an HTTPS endpoint are skipped.
- The server probe uses HTTPS only, does not follow redirects and reports a hidden redirect status as 3xx.
- CyberRank is disabled in private windows and rejects private-window messages before reading or caching data.

### 🇪🇸 Español

- Todas las peticiones remotas exigen HTTPS; no se siguen redirecciones de las API y se omiten los registros RDAP sin endpoint HTTPS.
- La sonda al servidor usa solo HTTPS, no sigue redirecciones y muestra un estado de redirección oculto como 3xx.
- CyberRank está deshabilitado en ventanas privadas y rechaza mensajes de ventanas privadas antes de leer o guardar datos en caché.

## [1.0.0] - 2026-12-24

### 🇺🇸 English

- First public release.
- Popup with the ranking and public data for the visited site: Tranco (live rank and 30-day trend), Cisco Umbrella, Majestic Million, RDAP registration data, Wayback Machine captures, DNS and IP geolocation, and HTTP status and latency.
- Toolbar badge with the compact rank for the active tab, using the live Tranco result if cached and the offline snapshot otherwise.
- Offline mode that disables all outbound network traffic, plus bundled offline snapshots covering the top 1,000,000 domains of Tranco, Cisco Umbrella and Majestic Million.
- Copy report to the clipboard, 30-day rank sparkline, progressive rendering and a direct link to each source.
- Six interface languages: English, Spanish, German, French, Italian and Brazilian Portuguese.

### 🇪🇸 Español

- Primera versión pública.
- Popup con el ranking y datos públicos del sitio visitado: Tranco (ranking en vivo y tendencia de 30 días), Cisco Umbrella, Majestic Million, datos de registro RDAP, capturas de Wayback Machine, DNS y geolocalización de IP, y estado y latencia HTTP.
- Badge en la barra de herramientas con el ranking compacto de la pestaña activa, usando el resultado de Tranco en vivo si está en caché y el snapshot offline si no.
- Modo sin red que desactiva todo el tráfico saliente, además de snapshots offline incluidos que cubren el top 1.000.000 de dominios de Tranco, Cisco Umbrella y Majestic Million.
- Copiar informe al portapapeles, gráfica de tendencia de 30 días, render progresivo y enlace directo a cada fuente.
- Seis idiomas de interfaz: inglés, español, alemán, francés, italiano y portugués de Brasil.
