#!/usr/bin/env python3
"""Generate the six _locales/<lang>/messages.json catalogs from one registry.

Every key exists in every language with the same placeholders, in the same
order. This keeps browser.i18n lookups aligned and lets check-i18n.mjs verify
parity. English is the source of truth and the extension's default_locale.

Usage:
    python scripts/build_locales.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOCALES = ("en", "es", "de", "fr", "it", "pt_BR")
PLACEHOLDER = re.compile(r"\$([A-Z0-9_]+)\$")

# Single registry: key -> {lang: message}. Positional placeholders are written
# as $NAME$ and mapped to $1, $2, ... in order of appearance in the English text.
MESSAGES: dict[str, dict[str, str]] = {
    # --- manifest.json ---
    "extName": {
        "en": "CyberRank — public site rankings",
        "es": "CyberRank — ranking y datos públicos",
        "de": "CyberRank — öffentliche Seiten-Rankings",
        "fr": "CyberRank — classements publics des sites",
        "it": "CyberRank — classifiche pubbliche dei siti",
        "pt_BR": "CyberRank — classificações públicas de sites",
    },
    "extShortName": {
        "en": "CyberRank", "es": "CyberRank", "de": "CyberRank",
        "fr": "CyberRank", "it": "CyberRank", "pt_BR": "CyberRank",
    },
    "extDescription": {
        "en": "Shows how popular the site you visit is and its public data: domain registration, history, server location and site status.",
        "es": "Muestra la popularidad del sitio que visitas y sus datos públicos: registro del dominio, historial, ubicación del servidor y estado del sitio.",
        "de": "Zeigt, wie beliebt die besuchte Website ist, und ihre öffentlichen Daten: Domain-Registrierung, Verlauf, Serverstandort und Website-Status.",
        "fr": "Affiche la popularité du site visité et ses données publiques : enregistrement du domaine, historique, localisation du serveur et état du site.",
        "it": "Mostra la popolarità del sito visitato e i suoi dati pubblici: registrazione del dominio, cronologia, posizione del server e stato del sito.",
        "pt_BR": "Mostra a popularidade do site visitado e seus dados públicos: registro do domínio, histórico, localização do servidor e status do site.",
    },
    "commandOpen": {
        "en": "Open CyberRank",
        "es": "Abrir CyberRank",
        "de": "CyberRank öffnen",
        "fr": "Ouvrir CyberRank",
        "it": "Apri CyberRank",
        "pt_BR": "Abrir CyberRank",
    },

    # --- popup.html / shared buttons ---
    "popupTitle": {lang: "CyberRank" for lang in LOCALES},
    "copyReport": {
        "en": "Copy report", "es": "Copiar informe", "de": "Bericht kopieren",
        "fr": "Copier le rapport", "it": "Copia report", "pt_BR": "Copiar relatório",
    },
    "refreshData": {
        "en": "Refresh data", "es": "Actualizar datos", "de": "Daten aktualisieren",
        "fr": "Actualiser les données", "it": "Aggiorna dati", "pt_BR": "Atualizar dados",
    },
    "settings": {
        "en": "Settings", "es": "Ajustes", "de": "Einstellungen",
        "fr": "Paramètres", "it": "Impostazioni", "pt_BR": "Configurações",
    },
    "loadingSources": {
        "en": "Consulting sources…", "es": "Consultando fuentes…",
        "de": "Quellen werden abgefragt…", "fr": "Consultation des sources…",
        "it": "Consultazione delle fonti…", "pt_BR": "Consultando fontes…",
    },

    # --- popup.js: generic ---
    "openSource": {
        "en": "Open $NAME$ in the source",
        "es": "Abrir $NAME$ en la fuente",
        "de": "$NAME$ in der Quelle öffnen",
        "fr": "Ouvrir $NAME$ dans la source",
        "it": "Apri $NAME$ nella fonte",
        "pt_BR": "Abrir $NAME$ na fonte",
    },
    "openSourceDefault": {
        "en": "Open source", "es": "Abrir la fuente", "de": "Quelle öffnen",
        "fr": "Ouvrir la source", "it": "Apri la fonte", "pt_BR": "Abrir a fonte",
    },
    "consulting": {
        "en": "Consulting…", "es": "Consultando…", "de": "Abfragen…",
        "fr": "Consultation…", "it": "Consultazione…", "pt_BR": "Consultando…",
    },
    "sparkLabel": {
        "en": "Ranking trend from $START$ to $END$. Best position #$BEST$, worst #$WORST$. Higher on the line means a better position.",
        "es": "Tendencia del ranking del $START$ al $END$. Mejor posición #$BEST$, peor #$WORST$. Cuanto más alto está la línea, mejor posición.",
        "de": "Ranking-Verlauf von $START$ bis $END$. Beste Position #$BEST$, schlechteste #$WORST$. Höher auf der Linie bedeutet eine bessere Position.",
        "fr": "Évolution du classement du $START$ au $END$. Meilleure position #$BEST$, pire #$WORST$. Plus la courbe est haute, meilleure est la position.",
        "it": "Andamento della classifica dal $START$ al $END$. Posizione migliore #$BEST$, peggiore #$WORST$. Più alta è la linea, migliore è la posizione.",
        "pt_BR": "Tendência do ranking de $START$ a $END$. Melhor posição #$BEST$, pior #$WORST$. Quanto mais alta a linha, melhor a posição.",
    },
    "sparkRange": {
        "en": "best #$BEST$ · worst #$WORST$",
        "es": "mejor #$BEST$ · peor #$WORST$",
        "de": "best #$BEST$ · schlecht #$WORST$",
        "fr": "meilleur #$BEST$ · pire #$WORST$",
        "it": "migliore #$BEST$ · peggiore #$WORST$",
        "pt_BR": "melhor #$BEST$ · pior #$WORST$",
    },
    "noHistory": {
        "en": "no history", "es": "sin histórico", "de": "kein Verlauf",
        "fr": "aucun historique", "it": "nessuno storico", "pt_BR": "sem histórico",
    },
    "noChange": {
        "en": "no change", "es": "sin cambios", "de": "keine Änderung",
        "fr": "aucun changement", "it": "nessuna variazione", "pt_BR": "sem alterações",
    },
    "day": {
        "en": "$N$ day", "es": "$N$ día", "de": "$N$ Tag",
        "fr": "$N$ jour", "it": "$N$ giorno", "pt_BR": "$N$ dia",
    },
    "days": {
        "en": "$N$ days", "es": "$N$ días", "de": "$N$ Tage",
        "fr": "$N$ jours", "it": "$N$ giorni", "pt_BR": "$N$ dias",
    },
    "deltaUp": {
        "en": "▲ $N$ in $PERIOD$", "es": "▲ $N$ en $PERIOD$",
        "de": "▲ $N$ in $PERIOD$", "fr": "▲ $N$ en $PERIOD$",
        "it": "▲ $N$ in $PERIOD$", "pt_BR": "▲ $N$ em $PERIOD$",
    },
    "deltaDown": {
        "en": "▼ $N$ in $PERIOD$", "es": "▼ $N$ en $PERIOD$",
        "de": "▼ $N$ in $PERIOD$", "fr": "▼ $N$ en $PERIOD$",
        "it": "▼ $N$ in $PERIOD$", "pt_BR": "▼ $N$ em $PERIOD$",
    },

    # --- hero card ---
    "siteRanking": {
        "en": "Site ranking", "es": "Ranking del sitio",
        "de": "Seiten-Ranking", "fr": "Classement du site",
        "it": "Classifica del sito", "pt_BR": "Ranking do site",
    },
    "offline": {
        "en": "offline", "es": "sin red", "de": "offline",
        "fr": "hors ligne", "it": "offline", "pt_BR": "offline",
    },
    "snapshot": {
        "en": "snapshot", "es": "snapshot", "de": "Snapshot",
        "fr": "instantané", "it": "istantanea", "pt_BR": "snapshot",
    },
    "live": {
        "en": "live", "es": "en vivo", "de": "live",
        "fr": "en direct", "it": "in tempo reale", "pt_BR": "ao vivo",
    },
    "error": {
        "en": "error", "es": "error", "de": "Fehler",
        "fr": "erreur", "it": "errore", "pt_BR": "erro",
    },
    "noRanking": {
        "en": "No ranking", "es": "Sin ranking", "de": "Kein Ranking",
        "fr": "Aucun classement", "it": "Nessuna classifica", "pt_BR": "Sem ranking",
    },
    "offlineHint": {
        "en": "Offline mode is active: only snapshot data is shown.",
        "es": "Modo sin red activo: solo se muestran los datos del snapshot offline.",
        "de": "Offline-Modus aktiv: Es werden nur Daten aus dem Offline-Snapshot angezeigt.",
        "fr": "Mode hors ligne actif : seules les données de l'instantané hors ligne sont affichées.",
        "it": "Modalità offline attiva: vengono mostrati solo i dati dello snapshot offline.",
        "pt_BR": "Modo offline ativo: apenas os dados do snapshot offline são exibidos.",
    },
    "consultingLive": {
        "en": "Consulting live ranking…", "es": "Consultando el ranking en vivo…",
        "de": "Live-Ranking wird abgefragt…", "fr": "Consultation du classement en direct…",
        "it": "Consultazione della classifica in tempo reale…",
        "pt_BR": "Consultando o ranking ao vivo…",
    },
    "outsideTranco": {
        "en": "Outside the top 1,000,000",
        "es": "Fuera del top 1.000.000",
        "de": "Außerhalb der Top 1.000.000",
        "fr": "Hors du top 1 000 000",
        "it": "Fuori dalla top 1.000.000",
        "pt_BR": "Fora do top 1.000.000",
    },
    "heroHint": {
        "en": "Offline snapshot of the top $LIMIT$ ($GENERATED$). Tranco, Umbrella and Majestic use different methodologies: their positions are not comparable.",
        "es": "Snapshot offline del top $LIMIT$ ($GENERATED$). Tranco, Umbrella y Majestic usan metodologías distintas: sus posiciones no son comparables entre sí.",
        "de": "Offline-Snapshot der Top $LIMIT$ ($GENERATED$). Tranco, Umbrella und Majestic verwenden unterschiedliche Methoden: Ihre Positionen sind nicht vergleichbar.",
        "fr": "Instantané hors ligne du top $LIMIT$ ($GENERATED$). Tranco, Umbrella et Majestic utilisent des méthodes différentes : leurs positions ne sont pas comparables.",
        "it": "Istantanea offline della top $LIMIT$ ($GENERATED$). Tranco, Umbrella e Majestic usano metodologie diverse: le loro posizioni non sono confrontabili.",
        "pt_BR": "Snapshot offline do top $LIMIT$ ($GENERATED$). Tranco, Umbrella e Majestic usam metodologias diferentes: suas posições não são comparáveis entre si.",
    },
    "outsideSnapshot": {
        "en": "Outside the top included in the offline snapshot.",
        "es": "Fuera del top incluido en el snapshot offline.",
        "de": "Außerhalb der im Offline-Snapshot enthaltenen Top-Liste.",
        "fr": "Hors du top inclus dans l'instantané hors ligne.",
        "it": "Fuori dalla top inclusa nello snapshot offline.",
        "pt_BR": "Fora do top incluído no snapshot offline.",
    },

    # --- rankings card ---
    "rankingsAuthority": {
        "en": "Rankings and authority", "es": "Rankings y autoridad",
        "de": "Rankings und Autorität", "fr": "Classements et autorité",
        "it": "Classifiche e autorevolezza", "pt_BR": "Rankings e autoridade",
    },
    "trancoSnapshot": {
        "en": "Tranco (snapshot)", "es": "Tranco (snapshot)",
        "de": "Tranco (Snapshot)", "fr": "Tranco (instantané)",
        "it": "Tranco (istantanea)", "pt_BR": "Tranco (snapshot)",
    },
    "trancoLive": {
        "en": "Tranco (live)", "es": "Tranco (en vivo)",
        "de": "Tranco (live)", "fr": "Tranco (en direct)",
        "it": "Tranco (in tempo reale)", "pt_BR": "Tranco (ao vivo)",
    },
    "openTranco": {
        "en": "Open Tranco", "es": "Abrir Tranco", "de": "Tranco öffnen",
        "fr": "Ouvrir Tranco", "it": "Apri Tranco", "pt_BR": "Abrir Tranco",
    },
    "trancoApiTitle": {
        "en": "View data in the Tranco API (JSON)",
        "es": "Ver los datos en la API de Tranco (JSON)",
        "de": "Daten in der Tranco-API ansehen (JSON)",
        "fr": "Voir les données dans l'API Tranco (JSON)",
        "it": "Vedi i dati nell'API Tranco (JSON)",
        "pt_BR": "Ver os dados na API do Tranco (JSON)",
    },
    "trancoQuery": {
        "en": "Check on Tranco", "es": "Consultar en Tranco",
        "de": "Bei Tranco prüfen", "fr": "Vérifier sur Tranco",
        "it": "Controlla su Tranco", "pt_BR": "Consultar no Tranco",
    },
    "outsideTop1M": {
        "en": "Outside top 1M", "es": "Fuera del top 1M",
        "de": "Außerhalb Top 1 Mio.", "fr": "Hors du top 1 M",
        "it": "Fuori dalla top 1M", "pt_BR": "Fora do top 1M",
    },
    "umbrellaTitle": {
        "en": "Open the official Cisco Umbrella Popularity List page",
        "es": "Abrir la página oficial de Cisco Umbrella Popularity List",
        "de": "Offizielle Seite der Cisco Umbrella Popularity List öffnen",
        "fr": "Ouvrir la page officielle de la Cisco Umbrella Popularity List",
        "it": "Apri la pagina ufficiale di Cisco Umbrella Popularity List",
        "pt_BR": "Abrir a página oficial da Cisco Umbrella Popularity List",
    },
    "majesticTitle": {
        "en": "Open the official Majestic Million page",
        "es": "Abrir la página oficial de Majestic Million",
        "de": "Offizielle Seite von Majestic Million öffnen",
        "fr": "Ouvrir la page officielle de Majestic Million",
        "it": "Apri la pagina ufficiale di Majestic Million",
        "pt_BR": "Abrir a página oficial do Majestic Million",
    },
    "api": {
        "en": "API", "es": "API", "de": "API", "fr": "API", "it": "API", "pt_BR": "API",
    },

    # --- server card ---
    "serverStatus": {
        "en": "Server status", "es": "Estado del servidor",
        "de": "Serverstatus", "fr": "État du serveur",
        "it": "Stato del server", "pt_BR": "Status do servidor",
    },
    "review": {
        "en": "review", "es": "revisar", "de": "prüfen",
        "fr": "à vérifier", "it": "da verificare", "pt_BR": "verificar",
    },
    "noResponse": {
        "en": "No response", "es": "Sin respuesta", "de": "Keine Antwort",
        "fr": "Aucune réponse", "it": "Nessuna risposta", "pt_BR": "Sem resposta",
    },
    "openRespondedUrl": {
        "en": "Open the responded URL in a new tab",
        "es": "Abrir la URL respondida en una pestaña nueva",
        "de": "Geantwortete URL in neuem Tab öffnen",
        "fr": "Ouvrir l'URL répondue dans un nouvel onglet",
        "it": "Apri l'URL risposta in una nuova scheda",
        "pt_BR": "Abrir a URL respondida em uma nova aba",
    },
    "openSite": {
        "en": "Open the site in a new tab",
        "es": "Abrir el sitio en una pestaña nueva",
        "de": "Website in neuem Tab öffnen",
        "fr": "Ouvrir le site dans un nouvel onglet",
        "it": "Apri il sito in una nuova scheda",
        "pt_BR": "Abrir o site em uma nova aba",
    },
    "ipProvider": {
        "en": "IP and provider", "es": "IP y proveedor",
        "de": "IP und Anbieter", "fr": "IP et fournisseur",
        "it": "IP e provider", "pt_BR": "IP e provedor",
    },
    "dns": {"en": "DNS", "es": "DNS", "de": "DNS", "fr": "DNS", "it": "DNS", "pt_BR": "DNS"},
    "viewIp": {
        "en": "View details of this IP on ipinfo.io",
        "es": "Ver detalles de esta IP en ipinfo.io",
        "de": "Details dieser IP auf ipinfo.io ansehen",
        "fr": "Voir les détails de cette IP sur ipinfo.io",
        "it": "Vedi i dettagli di questo IP su ipinfo.io",
        "pt_BR": "Ver detalhes deste IP no ipinfo.io",
    },
    "noARecord": {
        "en": "No A record", "es": "Sin registro A", "de": "Kein A-Record",
        "fr": "Aucun enregistrement A", "it": "Nessun record A",
        "pt_BR": "Sem registro A",
    },
    "rdapRecord": {
        "en": "RDAP record", "es": "Registro RDAP", "de": "RDAP-Eintrag",
        "fr": "Enregistrement RDAP", "it": "Record RDAP", "pt_BR": "Registro RDAP",
    },
    "rdap": {"en": "RDAP", "es": "RDAP", "de": "RDAP", "fr": "RDAP", "it": "RDAP", "pt_BR": "RDAP"},
    "notAvailable": {
        "en": "Not available", "es": "No disponible", "de": "Nicht verfügbar",
        "fr": "Non disponible", "it": "Non disponibile", "pt_BR": "Não disponível",
    },
    "registrar": {
        "en": "Registrar", "es": "Registrador", "de": "Registrar",
        "fr": "Bureau d'enregistrement", "it": "Registrar", "pt_BR": "Registrador",
    },
    "created": {
        "en": "Created", "es": "Creado", "de": "Erstellt",
        "fr": "Créé", "it": "Creato", "pt_BR": "Criado",
    },
    "expires": {
        "en": "Expires", "es": "Expira", "de": "Läuft ab",
        "fr": "Expire", "it": "Scade", "pt_BR": "Expira",
    },
    "status": {
        "en": "Status", "es": "Estado", "de": "Status",
        "fr": "Statut", "it": "Stato", "pt_BR": "Status",
    },
    "nameservers": {
        "en": "Nameservers", "es": "Nameservers", "de": "Nameserver",
        "fr": "Serveurs de noms", "it": "Nameserver", "pt_BR": "Nameservers",
    },
    "viewRdap": {
        "en": "View the domain registration on ICANN Lookup (RDAP data)",
        "es": "Ver el registro del dominio en ICANN Lookup (datos RDAP)",
        "de": "Domain-Registrierung bei ICANN Lookup ansehen (RDAP-Daten)",
        "fr": "Voir l'enregistrement du domaine sur ICANN Lookup (données RDAP)",
        "it": "Vedi la registrazione del dominio su ICANN Lookup (dati RDAP)",
        "pt_BR": "Ver o registro do domínio no ICANN Lookup (dados RDAP)",
    },
    "waybackMachine": {
        "en": "Wayback Machine", "es": "Wayback Machine", "de": "Wayback Machine",
        "fr": "Wayback Machine", "it": "Wayback Machine", "pt_BR": "Wayback Machine",
    },
    "cdx": {"en": "CDX", "es": "CDX", "de": "CDX", "fr": "CDX", "it": "CDX", "pt_BR": "CDX"},
    "firstCapture": {
        "en": "First capture: $FIRST$ · Last: $LAST$",
        "es": "Primera captura: $FIRST$ · Última: $LAST$",
        "de": "Erste Aufnahme: $FIRST$ · Letzte: $LAST$",
        "fr": "Première capture : $FIRST$ · Dernière : $LAST$",
        "it": "Prima cattura: $FIRST$ · Ultima: $LAST$",
        "pt_BR": "Primeira captura: $FIRST$ · Última: $LAST$",
    },
    "noCaptures": {
        "en": "No captures", "es": "Sin capturas", "de": "Keine Aufnahmen",
        "fr": "Aucune capture", "it": "Nessuna cattura", "pt_BR": "Sem capturas",
    },
    "viewWayback": {
        "en": "View the capture calendar on Wayback Machine",
        "es": "Ver el calendario de capturas en Wayback Machine",
        "de": "Aufnahme-Kalender auf der Wayback Machine ansehen",
        "fr": "Voir le calendrier des captures sur Wayback Machine",
        "it": "Vedi il calendario delle catture su Wayback Machine",
        "pt_BR": "Ver o calendário de capturas no Wayback Machine",
    },
    "serverDomain": {
        "en": "Server and domain", "es": "Servidor y dominio",
        "de": "Server und Domain", "fr": "Serveur et domaine",
        "it": "Server e dominio", "pt_BR": "Servidor e domínio",
    },

    # --- footer ---
    "updated": {
        "en": "Updated $DATE$", "es": "Actualizado $DATE$",
        "de": "Aktualisiert $DATE$", "fr": "Mis à jour $DATE$",
        "it": "Aggiornato $DATE$", "pt_BR": "Atualizado $DATE$",
    },
    "cache": {
        "en": "cache", "es": "caché", "de": "Cache",
        "fr": "cache", "it": "cache", "pt_BR": "cache",
    },
    "sourcesWithData": {
        "en": "$N$ sources with data", "es": "$N$ fuentes con datos",
        "de": "$N$ Quellen mit Daten", "fr": "$N$ sources avec données",
        "it": "$N$ fonti con dati", "pt_BR": "$N$ fontes com dados",
    },

    # --- report as text ---
    "registrableDomain": {
        "en": "Registrable domain:", "es": "Dominio registrable:",
        "de": "Registrierbare Domain:", "fr": "Domaine enregistrable :",
        "it": "Dominio registrabile:", "pt_BR": "Domínio registrável:",
    },
    "serverStatusText": {
        "en": "Server status: HTTP $STATUS$ · $MS$ ms",
        "es": "Estado del servidor: HTTP $STATUS$ · $MS$ ms",
        "de": "Serverstatus: HTTP $STATUS$ · $MS$ ms",
        "fr": "État du serveur : HTTP $STATUS$ · $MS$ ms",
        "it": "Stato del server: HTTP $STATUS$ · $MS$ ms",
        "pt_BR": "Status do servidor: HTTP $STATUS$ · $MS$ ms",
    },
    "serverStatusNoResponseText": {
        "en": "Server status: No response",
        "es": "Estado del servidor: Sin respuesta",
        "de": "Serverstatus: Keine Antwort",
        "fr": "État du serveur : Aucune réponse",
        "it": "Stato del server: Nessuna risposta",
        "pt_BR": "Status do servidor: Sem resposta",
    },
    "ipText": {
        "en": "IP: $IP$", "es": "IP: $IP$", "de": "IP: $IP$",
        "fr": "IP : $IP$", "it": "IP: $IP$", "pt_BR": "IP: $IP$",
    },
    "waybackRange": {
        "en": "Wayback Machine: $FIRST$ to $LAST$",
        "es": "Wayback Machine: $FIRST$ a $LAST$",
        "de": "Wayback Machine: $FIRST$ bis $LAST$",
        "fr": "Wayback Machine : $FIRST$ au $LAST$",
        "it": "Wayback Machine: $FIRST$ al $LAST$",
        "pt_BR": "Wayback Machine: $FIRST$ a $LAST$",
    },

    # --- copy + load + init ---
    "copied": {
        "en": "Copied", "es": "Copiado", "de": "Kopiert",
        "fr": "Copié", "it": "Copiato", "pt_BR": "Copiado",
    },
    "copyFailed": {
        "en": "Could not copy", "es": "No se pudo copiar",
        "de": "Kopieren fehlgeschlagen", "fr": "Impossible de copier",
        "it": "Impossibile copiare", "pt_BR": "Não foi possível copiar",
    },
    "preparing": {
        "en": "Preparing data…", "es": "Preparando datos…",
        "de": "Daten werden vorbereitet…", "fr": "Préparation des données…",
        "it": "Preparazione dei dati…", "pt_BR": "Preparando dados…",
    },
    "noBackgroundResponse": {
        "en": "No response from background",
        "es": "Sin respuesta del background",
        "de": "Keine Antwort vom Hintergrund",
        "fr": "Aucune réponse de l'arrière-plan",
        "it": "Nessuna risposta dal background",
        "pt_BR": "Sem resposta do background",
    },
    "reportFailed": {
        "en": "Could not load the report",
        "es": "No se pudo obtener el informe",
        "de": "Bericht konnte nicht geladen werden",
        "fr": "Impossible de charger le rapport",
        "it": "Impossibile caricare il report",
        "pt_BR": "Não foi possível carregar o relatório",
    },
    "initFailed": {
        "en": "Failed to start", "es": "Error al iniciar",
        "de": "Start fehlgeschlagen", "fr": "Échec du démarrage",
        "it": "Avvio non riuscito", "pt_BR": "Falha ao iniciar",
    },
    "unsupportedPage": {
        "en": "Unsupported page", "es": "Página no compatible",
        "de": "Nicht unterstützte Seite", "fr": "Page non prise en charge",
        "it": "Pagina non supportata", "pt_BR": "Página não suportada",
    },
    "onlyWebPages": {
        "en": "CyberRank only analyzes web pages",
        "es": "CyberRank solo analiza páginas web",
        "de": "CyberRank analysiert nur Webseiten",
        "fr": "CyberRank analyse uniquement les pages web",
        "it": "CyberRank analizza solo pagine web",
        "pt_BR": "O CyberRank analisa apenas páginas web",
    },
    "openHttp": {
        "en": "Open an <code>http://</code> or <code>https://</code> address and click the icon again.",
        "es": "Abre una dirección <code>http://</code> o <code>https://</code> y vuelve a pulsar el icono.",
        "de": "Öffne eine <code>http://</code>- oder <code>https://</code>-Adresse und klicke erneut auf das Symbol.",
        "fr": "Ouvrez une adresse <code>http://</code> ou <code>https://</code>, puis cliquez à nouveau sur l'icône.",
        "it": "Apri un indirizzo <code>http://</code> o <code>https://</code> e fai di nuovo clic sull'icona.",
        "pt_BR": "Abra um endereço <code>http://</code> ou <code>https://</code> e clique no ícone novamente.",
    },

    # --- options.html ---
    "optionsTitle": {
        "en": "CyberRank · Settings", "es": "CyberRank · Ajustes",
        "de": "CyberRank · Einstellungen", "fr": "CyberRank · Paramètres",
        "it": "CyberRank · Impostazioni", "pt_BR": "CyberRank · Configurações",
    },
    "optionsSub": {
        "en": "Offline mode, cache and source attributions.",
        "es": "Modo sin red, caché y atribuciones de las fuentes.",
        "de": "Offline-Modus, Cache und Quellenangaben.",
        "fr": "Mode hors ligne, cache et attributions des sources.",
        "it": "Modalità offline, cache e attribuzioni delle fonti.",
        "pt_BR": "Modo offline, cache e atribuições das fontes.",
    },
    "optionsNote": {
        "en": "Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS with geolocation and the HTTPS probe work with no registration or API key. No settings are sent anywhere.",
        "es": "Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS con geolocalización y la sonda HTTPS funcionan sin registro ni clave de API. Ningún ajuste se envía a ninguna parte.",
        "de": "Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS mit Geolokalisierung und der HTTPS-Test funktionieren ohne Registrierung oder API-Schlüssel. Keine Einstellungen werden übertragen.",
        "fr": "Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS avec géolocalisation et la sonde HTTPS fonctionnent sans inscription ni clé API. Aucun paramètre n'est transmis.",
        "it": "Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS con geolocalizzazione e la sonda HTTPS funzionano senza registrazione né chiave API. Nessuna impostazione viene inviata.",
        "pt_BR": "Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS com geolocalização e a sonda HTTPS funcionam sem cadastro nem chave de API. Nenhuma configuração é enviada.",
    },
    "offlineTitle": {
        "en": "Offline mode (offline snapshot only)",
        "es": "Modo sin red (solo snapshot offline)",
        "de": "Offline-Modus (nur Offline-Snapshot)",
        "fr": "Mode hors ligne (instantané hors ligne uniquement)",
        "it": "Modalità offline (solo snapshot offline)",
        "pt_BR": "Modo offline (apenas snapshot offline)",
    },
    "offlineHelp": {
        "en": "When enabled, CyberRank does not contact any external API or probe the visited site. It only shows the three bundled lists and the badge uses the local snapshot.",
        "es": "Si lo activas, CyberRank no contacta con ninguna API externa ni sondea el sitio visitado. Solo muestra las tres listas incluidas en la extensión y el badge usa el snapshot local.",
        "de": "Wenn aktiviert, kontaktiert CyberRank keine externe API und testet die besuchte Website nicht. Es werden nur die drei mitgelieferten Listen angezeigt; das Badge nutzt den lokalen Snapshot.",
        "fr": "Si activé, CyberRank ne contacte aucune API externe et ne sonde pas le site visité. Il affiche uniquement les trois listes incluses et le badge utilise l'instantané local.",
        "it": "Se attivata, CyberRank non contatta alcuna API esterna e non sonda il sito visitato. Mostra solo le tre liste incluse e il badge usa lo snapshot locale.",
        "pt_BR": "Quando ativado, o CyberRank não contacta nenhuma API externa nem sonda o site visitado. Exibe apenas as três listas incluídas e o badge usa o snapshot local.",
    },
    "offlineToggle": {
        "en": "Do not send the domain to external services",
        "es": "No enviar el dominio a servicios externos",
        "de": "Domain nicht an externe Dienste senden",
        "fr": "Ne pas envoyer le domaine aux services externes",
        "it": "Non inviare il dominio a servizi esterni",
        "pt_BR": "Não enviar o domínio para serviços externos",
    },
    "sourcesLicenses": {
        "en": "Sources and licenses", "es": "Fuentes y licencias",
        "de": "Quellen und Lizenzen", "fr": "Sources et licences",
        "it": "Fonti e licenze", "pt_BR": "Fontes e licenças",
    },
    "creditTranco": {
        "en": "<strong>Tranco</strong>: research list, cite the NDSS 2019 paper (<a href=\"https://tranco-list.eu/\" target=\"_blank\" rel=\"noopener noreferrer\">tranco-list.eu ↗</a>).",
        "es": "<strong>Tranco</strong>: lista de investigación, cita el paper NDSS 2019 (<a href=\"https://tranco-list.eu/\" target=\"_blank\" rel=\"noopener noreferrer\">tranco-list.eu ↗</a>).",
        "de": "<strong>Tranco</strong>: Forschungsliste, bitte das NDSS-2019-Paper zitieren (<a href=\"https://tranco-list.eu/\" target=\"_blank\" rel=\"noopener noreferrer\">tranco-list.eu ↗</a>).",
        "fr": "<strong>Tranco</strong> : liste de recherche, citez l'article NDSS 2019 (<a href=\"https://tranco-list.eu/\" target=\"_blank\" rel=\"noopener noreferrer\">tranco-list.eu ↗</a>).",
        "it": "<strong>Tranco</strong>: lista di ricerca, cita l'articolo NDSS 2019 (<a href=\"https://tranco-list.eu/\" target=\"_blank\" rel=\"noopener noreferrer\">tranco-list.eu ↗</a>).",
        "pt_BR": "<strong>Tranco</strong>: lista de pesquisa, cite o artigo NDSS 2019 (<a href=\"https://tranco-list.eu/\" target=\"_blank\" rel=\"noopener noreferrer\">tranco-list.eu ↗</a>).",
    },
    "creditUmbrella": {
        "en": "<strong>Cisco Umbrella Popularity List</strong>: free DNS-based list.",
        "es": "<strong>Cisco Umbrella Popularity List</strong>: lista gratuita basada en DNS.",
        "de": "<strong>Cisco Umbrella Popularity List</strong>: kostenlose DNS-basierte Liste.",
        "fr": "<strong>Cisco Umbrella Popularity List</strong> : liste gratuite basée sur le DNS.",
        "it": "<strong>Cisco Umbrella Popularity List</strong>: lista gratuita basata su DNS.",
        "pt_BR": "<strong>Cisco Umbrella Popularity List</strong>: lista gratuita baseada em DNS.",
    },
    "creditMajestic": {
        "en": "<strong>Majestic Million</strong>: CC BY 3.0, courtesy of Majestic (<a href=\"https://majestic.com/reports/majestic-million\" target=\"_blank\" rel=\"noopener noreferrer\">majestic.com ↗</a>).",
        "es": "<strong>Majestic Million</strong>: CC BY 3.0, concedida por Majestic (<a href=\"https://majestic.com/reports/majestic-million\" target=\"_blank\" rel=\"noopener noreferrer\">majestic.com ↗</a>).",
        "de": "<strong>Majestic Million</strong>: CC BY 3.0, bereitgestellt von Majestic (<a href=\"https://majestic.com/reports/majestic-million\" target=\"_blank\" rel=\"noopener noreferrer\">majestic.com ↗</a>).",
        "fr": "<strong>Majestic Million</strong> : CC BY 3.0, fourni par Majestic (<a href=\"https://majestic.com/reports/majestic-million\" target=\"_blank\" rel=\"noopener noreferrer\">majestic.com ↗</a>).",
        "it": "<strong>Majestic Million</strong>: CC BY 3.0, fornito da Majestic (<a href=\"https://majestic.com/reports/majestic-million\" target=\"_blank\" rel=\"noopener noreferrer\">majestic.com ↗</a>).",
        "pt_BR": "<strong>Majestic Million</strong>: CC BY 3.0, cortesia de Majestic (<a href=\"https://majestic.com/reports/majestic-million\" target=\"_blank\" rel=\"noopener noreferrer\">majestic.com ↗</a>).",
    },
    "creditPublic": {
        "en": "<strong>RDAP</strong>, <strong>Wayback Machine</strong>, <strong>Google DNS</strong> and <strong>ipwho.is</strong>: public keyless services.",
        "es": "<strong>RDAP</strong>, <strong>Wayback Machine</strong>, <strong>DNS de Google</strong> e <strong>ipwho.is</strong>: servicios públicos sin clave.",
        "de": "<strong>RDAP</strong>, <strong>Wayback Machine</strong>, <strong>Google DNS</strong> und <strong>ipwho.is</strong>: öffentliche Dienste ohne Schlüssel.",
        "fr": "<strong>RDAP</strong>, <strong>Wayback Machine</strong>, <strong>DNS Google</strong> et <strong>ipwho.is</strong> : services publics sans clé.",
        "it": "<strong>RDAP</strong>, <strong>Wayback Machine</strong>, <strong>Google DNS</strong> e <strong>ipwho.is</strong>: servizi pubblici senza chiave.",
        "pt_BR": "<strong>RDAP</strong>, <strong>Wayback Machine</strong>, <strong>DNS do Google</strong> e <strong>ipwho.is</strong>: serviços públicos sem chave.",
    },
    "shortcutNote": {
        "en": "Keyboard shortcut: <code>Alt+Shift+R</code> opens CyberRank. To change it: <code>about:addons</code> → gear icon → «Manage Extension Shortcuts». The browsing activity permission is required by Firefox to query APIs with the tab's domain; offline mode prevents any sending.",
        "es": "Atajo de teclado: <code>Alt+Shift+R</code> abre CyberRank. Para cambiarlo: <code>about:addons</code> → icono de engranaje → «Administrar atajos de extensiones». El permiso de actividad de navegación es obligatorio en Firefox para consultar APIs con el dominio de la pestaña; el modo sin red evita cualquier envío.",
        "de": "Tastenkürzel: <code>Alt+Shift+R</code> öffnet CyberRank. Zum Ändern: <code>about:addons</code> → Zahnrad-Symbol → «Erweiterungs-Tastenkürzel verwalten». Die Berechtigung für die Browsing-Aktivität ist in Firefox erforderlich, um APIs mit der Domain des Tabs abzufragen; der Offline-Modus verhindert jede Übertragung.",
        "fr": "Raccourci clavier : <code>Alt+Shift+R</code> ouvre CyberRank. Pour le modifier : <code>about:addons</code> → icône d'engrenage → « Gérer les raccourcis des extensions ». L'autorisation d'activité de navigation est requise par Firefox pour interroger les API avec le domaine de l'onglet ; le mode hors ligne empêche tout envoi.",
        "it": "Scorciatoia da tastiera: <code>Alt+Shift+R</code> apre CyberRank. Per modificarla: <code>about:addons</code> → icona ingranaggio → «Gestisci scorciatoie delle estensioni». L'autorizzazione sull'attività di navigazione è richiesta da Firefox per interrogare le API con il dominio della scheda; la modalità offline impedisce qualsiasi invio.",
        "pt_BR": "Atalho de teclado: <code>Alt+Shift+R</code> abre o CyberRank. Para alterar: <code>about:addons</code> → ícone de engrenagem → «Gerenciar atalhos de extensões». A permissão de atividade de navegação é obrigatória no Firefox para consultar APIs com o domínio da aba; o modo offline impede qualquer envio.",
    },
    "saveSettings": {
        "en": "Save settings", "es": "Guardar ajustes", "de": "Einstellungen speichern",
        "fr": "Enregistrer les paramètres", "it": "Salva impostazioni", "pt_BR": "Salvar configurações",
    },
    "clearCache": {
        "en": "Clear cache", "es": "Vaciar caché", "de": "Cache leeren",
        "fr": "Vider le cache", "it": "Svuota cache", "pt_BR": "Limpar cache",
    },

    # --- options.js ---
    "savedAndCleared": {
        "en": "Settings saved. Cache cleared ($N$ entries).",
        "es": "Ajustes guardados. Caché vaciada ($N$ entradas).",
        "de": "Einstellungen gespeichert. Cache geleert ($N$ Einträge).",
        "fr": "Paramètres enregistrés. Cache vidé ($N$ entrées).",
        "it": "Impostazioni salvate. Cache svuotata ($N$ voci).",
        "pt_BR": "Configurações salvas. Cache limpo ($N$ entradas).",
    },
    "saveFailed": {
        "en": "Could not save: $ERROR$", "es": "No se pudo guardar: $ERROR$",
        "de": "Speichern fehlgeschlagen: $ERROR$", "fr": "Impossible d'enregistrer : $ERROR$",
        "it": "Impossibile salvare: $ERROR$", "pt_BR": "Não foi possível salvar: $ERROR$",
    },
    "unknownError": {
        "en": "Unknown error", "es": "Error desconocido", "de": "Unbekannter Fehler",
        "fr": "Erreur inconnue", "it": "Errore sconosciuto", "pt_BR": "Erro desconhecido",
    },
    "cacheCleared": {
        "en": "Cache cleared ($N$ entries).", "es": "Caché vaciada ($N$ entradas).",
        "de": "Cache geleert ($N$ Einträge).", "fr": "Cache vidé ($N$ entrées).",
        "it": "Cache svuotata ($N$ voci).", "pt_BR": "Cache limpo ($N$ entradas).",
    },
    "clearFailed": {
        "en": "Could not clear cache: $ERROR$",
        "es": "No se pudo vaciar la caché: $ERROR$",
        "de": "Cache konnte nicht geleert werden: $ERROR$",
        "fr": "Impossible de vider le cache : $ERROR$",
        "it": "Impossibile svuotare la cache: $ERROR$",
        "pt_BR": "Não foi possível limpar o cache: $ERROR$",
    },
    "loadFailed": {
        "en": "Could not load settings: $ERROR$",
        "es": "No se pudieron cargar los ajustes: $ERROR$",
        "de": "Einstellungen konnten nicht geladen werden: $ERROR$",
        "fr": "Impossible de charger les paramètres : $ERROR$",
        "it": "Impossibile caricare le impostazioni: $ERROR$",
        "pt_BR": "Não foi possível carregar as configurações: $ERROR$",
    },

    # --- background.js ---
    "timeout": {
        "en": "Request timed out", "es": "Tiempo de espera agotado",
        "de": "Zeitüberschreitung der Anfrage", "fr": "Délai d'attente dépassé",
        "it": "Richiesta scaduta", "pt_BR": "Tempo limite da requisição esgotado",
    },
    "trancoHttp": {
        "en": "Tranco responded HTTP $STATUS$", "es": "Tranco respondió HTTP $STATUS$",
        "de": "Tranco antwortete mit HTTP $STATUS$", "fr": "Tranco a répondu HTTP $STATUS$",
        "it": "Tranco ha risposto HTTP $STATUS$", "pt_BR": "Tranco respondeu HTTP $STATUS$",
    },
    "rdapBootstrapHttp": {
        "en": "RDAP bootstrap responded HTTP $STATUS$",
        "es": "Bootstrap RDAP respondió HTTP $STATUS$",
        "de": "RDAP-Bootstrap antwortete mit HTTP $STATUS$",
        "fr": "Le bootstrap RDAP a répondu HTTP $STATUS$",
        "it": "Il bootstrap RDAP ha risposto HTTP $STATUS$",
        "pt_BR": "O bootstrap RDAP respondeu HTTP $STATUS$",
    },
    "rdapHttp": {
        "en": "RDAP responded HTTP $STATUS$", "es": "RDAP respondió HTTP $STATUS$",
        "de": "RDAP antwortete mit HTTP $STATUS$", "fr": "RDAP a répondu HTTP $STATUS$",
        "it": "RDAP ha risposto HTTP $STATUS$", "pt_BR": "RDAP respondeu HTTP $STATUS$",
    },
    "noRdapTld": {
        "en": "The .$TLD$ TLD does not publish RDAP",
        "es": "El TLD .$TLD$ no publica RDAP",
        "de": "Die TLD .$TLD$ veröffentlicht kein RDAP",
        "fr": "Le TLD .$TLD$ ne publie pas de RDAP",
        "it": "Il TLD .$TLD$ non pubblica RDAP",
        "pt_BR": "O TLD .$TLD$ não publica RDAP",
    },
    "dnsHttp": {
        "en": "DNS responded HTTP $STATUS$", "es": "DNS respondió HTTP $STATUS$",
        "de": "DNS antwortete mit HTTP $STATUS$", "fr": "DNS a répondu HTTP $STATUS$",
        "it": "DNS ha risposto HTTP $STATUS$", "pt_BR": "DNS respondeu HTTP $STATUS$",
    },
    "noResponseShort": {
        "en": "No response", "es": "Sin respuesta", "de": "Keine Antwort",
        "fr": "Aucune réponse", "it": "Nessuna risposta", "pt_BR": "Sem resposta",
    },
    "badgeTitleRank": {
        "en": "CyberRank — $DOMAIN$ · #$RANK$ ($STATE$)",
        "es": "CyberRank — $DOMAIN$ · #$RANK$ ($STATE$)",
        "de": "CyberRank — $DOMAIN$ · #$RANK$ ($STATE$)",
        "fr": "CyberRank — $DOMAIN$ · #$RANK$ ($STATE$)",
        "it": "CyberRank — $DOMAIN$ · #$RANK$ ($STATE$)",
        "pt_BR": "CyberRank — $DOMAIN$ · #$RANK$ ($STATE$)",
    },
    "badgeTitleNone": {
        "en": "CyberRank — $DOMAIN$ · outside top $LIMIT$ (snapshot)",
        "es": "CyberRank — $DOMAIN$ · fuera del top $LIMIT$ (snapshot)",
        "de": "CyberRank — $DOMAIN$ · außerhalb Top $LIMIT$ (Snapshot)",
        "fr": "CyberRank — $DOMAIN$ · hors du top $LIMIT$ (instantané)",
        "it": "CyberRank — $DOMAIN$ · fuori dalla top $LIMIT$ (istantanea)",
        "pt_BR": "CyberRank — $DOMAIN$ · fora do top $LIMIT$ (snapshot)",
    },
}


def build_catalog(lang: str) -> dict:
    catalog = {}
    for key, translations in MESSAGES.items():
        message = translations[lang]
        names = PLACEHOLDER.findall(translations["en"])
        entry = {"message": message}
        if names:
            entry["placeholders"] = {name.lower(): {"content": f"${i + 1}"} for i, name in enumerate(names)}
        catalog[key] = entry
    return catalog


def main() -> None:
    for lang in LOCALES:
        # Cross-check placeholder parity before writing.
        for key, translations in MESSAGES.items():
            en_names = PLACEHOLDER.findall(translations["en"])
            lang_names = PLACEHOLDER.findall(translations[lang])
            if en_names != lang_names:
                raise ValueError(f"{lang}/{key}: placeholder mismatch {en_names} != {lang_names}")
        out = ROOT / "extension" / "_locales" / lang / "messages.json"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(build_catalog(lang), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[locale] {out.relative_to(ROOT)} ({len(MESSAGES)} keys)")
    print(f"Total: {len(MESSAGES)} keys x {len(LOCALES)} languages")


if __name__ == "__main__":
    main()
