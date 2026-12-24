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
        "en": "CyberIndex — public site rankings",
        "es": "CyberIndex — ranking y datos públicos",
        "de": "CyberIndex — öffentliche Seiten-Rankings",
        "fr": "CyberIndex — classements publics des sites",
        "it": "CyberIndex — classifiche pubbliche dei siti",
        "pt_BR": "CyberIndex — classificações públicas de sites",
    },
    "extShortName": {
        "en": "CyberIndex", "es": "CyberIndex", "de": "CyberIndex",
        "fr": "CyberIndex", "it": "CyberIndex", "pt_BR": "CyberIndex",
    },
    "extDescription": {
        "en": "Shows the public ranking and data for the site you visit: Tranco, Cisco Umbrella, Majestic, Cloudflare Radar, Open PageRank, CrUX, RDAP, Wayback, DNS/geo and server status.",
        "es": "Muestra el ranking y datos públicos del sitio que visitas: Tranco, Cisco Umbrella, Majestic, Cloudflare Radar, Open PageRank, CrUX, RDAP, Wayback, DNS/geo y estado del servidor.",
        "de": "Zeigt das öffentliche Ranking und Daten der besuchten Website: Tranco, Cisco Umbrella, Majestic, Cloudflare Radar, Open PageRank, CrUX, RDAP, Wayback, DNS/Geo und Serverstatus.",
        "fr": "Affiche le classement public et les données du site visité : Tranco, Cisco Umbrella, Majestic, Cloudflare Radar, Open PageRank, CrUX, RDAP, Wayback, DNS/géo et état du serveur.",
        "it": "Mostra la classifica pubblica e i dati del sito visitato: Tranco, Cisco Umbrella, Majestic, Cloudflare Radar, Open PageRank, CrUX, RDAP, Wayback, DNS/geo e stato del server.",
        "pt_BR": "Mostra o ranking público e os dados do site visitado: Tranco, Cisco Umbrella, Majestic, Cloudflare Radar, Open PageRank, CrUX, RDAP, Wayback, DNS/geo e status do servidor.",
    },
    "commandOpen": {
        "en": "Open CyberIndex",
        "es": "Abrir CyberIndex",
        "de": "CyberIndex öffnen",
        "fr": "Ouvrir CyberIndex",
        "it": "Apri CyberIndex",
        "pt_BR": "Abrir CyberIndex",
    },

    # --- popup.html / shared buttons ---
    "popupTitle": {lang: "CyberIndex" for lang in LOCALES},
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
        "en": "Outside Tranco's top 1,000,000",
        "es": "Fuera del top 1.000.000 de Tranco",
        "de": "Außerhalb der Top 1.000.000 von Tranco",
        "fr": "Hors du top 1 000 000 de Tranco",
        "it": "Fuori dalla top 1.000.000 di Tranco",
        "pt_BR": "Fora do top 1.000.000 do Tranco",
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
    "cloudflareRadar": {
        "en": "Cloudflare Radar", "es": "Cloudflare Radar", "de": "Cloudflare Radar",
        "fr": "Cloudflare Radar", "it": "Cloudflare Radar", "pt_BR": "Cloudflare Radar",
    },
    "noData": {
        "en": "No data", "es": "Sin datos", "de": "Keine Daten",
        "fr": "Aucune donnée", "it": "Nessun dato", "pt_BR": "Sem dados",
    },
    "radarNotRanked": {
        "en": "The domain does not appear in Radar's ranking.",
        "es": "El dominio no aparece en el ranking de Radar.",
        "de": "Die Domain erscheint nicht in Radars Ranking.",
        "fr": "Le domaine n'apparaît pas dans le classement de Radar.",
        "it": "Il dominio non compare nella classifica di Radar.",
        "pt_BR": "O domínio não aparece no ranking do Radar.",
    },
    "topBucket": {
        "en": "Top $N$", "es": "Top $N$", "de": "Top $N$",
        "fr": "Top $N$", "it": "Top $N$", "pt_BR": "Top $N$",
    },
    "categories": {
        "en": "Categories: $LIST$", "es": "Categorías: $LIST$",
        "de": "Kategorien: $LIST$", "fr": "Catégories : $LIST$",
        "it": "Categorie: $LIST$", "pt_BR": "Categorias: $LIST$",
    },
    "topCountries": {
        "en": "Top countries: $LIST$", "es": "Mejores países: $LIST$",
        "de": "Top-Länder: $LIST$", "fr": "Meilleurs pays : $LIST$",
        "it": "Paesi principali: $LIST$", "pt_BR": "Principais países: $LIST$",
    },
    "token": {
        "en": "token", "es": "token", "de": "Token",
        "fr": "jeton", "it": "token", "pt_BR": "token",
    },
    "key": {
        "en": "key", "es": "clave", "de": "Schlüssel",
        "fr": "clé", "it": "chiave", "pt_BR": "chave",
    },
    "api": {
        "en": "API", "es": "API", "de": "API", "fr": "API", "it": "API", "pt_BR": "API",
    },
    "noScore": {
        "en": "No score", "es": "Sin puntuación", "de": "Keine Bewertung",
        "fr": "Aucun score", "it": "Nessun punteggio", "pt_BR": "Sem pontuação",
    },
    "position": {
        "en": "Position #$N$", "es": "Posición #$N$", "de": "Position #$N$",
        "fr": "Position #$N$", "it": "Posizione #$N$", "pt_BR": "Posição #$N$",
    },
    "referringDomains": {
        "en": "$N$ referring domains", "es": "$N$ dominios enlazantes",
        "de": "$N$ verweisende Domains", "fr": "$N$ domaines référents",
        "it": "$N$ domini di riferimento", "pt_BR": "$N$ domínios de referência",
    },
    "asOf": {
        "en": "data as of $DATE$", "es": "datos de $DATE$",
        "de": "Daten vom $DATE$", "fr": "données du $DATE$",
        "it": "dati del $DATE$", "pt_BR": "dados de $DATE$",
    },
    "openPageRank": {
        "en": "Open PageRank", "es": "Open PageRank", "de": "Open PageRank",
        "fr": "Open PageRank", "it": "Open PageRank", "pt_BR": "Open PageRank",
    },
    "openPageRankTitle": {
        "en": "Open Open PageRank to look up the domain",
        "es": "Abrir Open PageRank para consultar el dominio",
        "de": "Open PageRank öffnen, um die Domain abzufragen",
        "fr": "Ouvrir Open PageRank pour consulter le domaine",
        "it": "Apri Open PageRank per consultare il dominio",
        "pt_BR": "Abrir o Open PageRank para consultar o domínio",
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

    # --- CrUX card ---
    "consultingLower": {
        "en": "consulting", "es": "consultando", "de": "Abfragen",
        "fr": "consultation", "it": "consultazione", "pt_BR": "consultando",
    },
    "consultingCrux": {
        "en": "Consulting CrUX metrics…", "es": "Consultando métricas de CrUX…",
        "de": "CrUX-Metriken werden abgefragt…", "fr": "Consultation des métriques CrUX…",
        "it": "Consultazione delle metriche CrUX…", "pt_BR": "Consultando métricas do CrUX…",
    },
    "noDataLower": {
        "en": "no data", "es": "sin datos", "de": "keine Daten",
        "fr": "aucune donnée", "it": "nessun dato", "pt_BR": "sem dados",
    },
    "cruxNoData": {
        "en": "CrUX has no data for this origin. It only includes sites with enough traffic measured in Chrome.",
        "es": "CrUX no tiene datos de este origen. Solo incluye sitios con suficiente tráfico medido en Chrome.",
        "de": "CrUX hat keine Daten für diesen Origin. Es enthält nur Websites mit genügend gemessenem Chrome-Traffic.",
        "fr": "CrUX n'a aucune donnée pour cette origine. Il ne couvre que les sites disposant d'un trafic suffisant mesuré dans Chrome.",
        "it": "CrUX non ha dati per questa origine. Include solo siti con traffico sufficiente misurato in Chrome.",
        "pt_BR": "O CrUX não tem dados para esta origem. Inclui apenas sites com tráfego suficiente medido no Chrome.",
    },
    "percentile75": {
        "en": "75th percentile of real Chrome users$PERIOD$.",
        "es": "Percentil 75 de usuarios reales de Chrome$PERIOD$.",
        "de": "75. Perzentil echter Chrome-Nutzer$PERIOD$.",
        "fr": "75e centile des utilisateurs réels de Chrome$PERIOD$.",
        "it": "75° percentile degli utenti reali di Chrome$PERIOD$.",
        "pt_BR": "75º percentil de usuários reais do Chrome$PERIOD$.",
    },
    "to": {
        "en": "to", "es": "a", "de": "bis", "fr": "au", "it": "al", "pt_BR": "a",
    },
    "cruxTitle": {
        "en": "Real performance (CrUX)", "es": "Rendimiento real (CrUX)",
        "de": "Echte Leistung (CrUX)", "fr": "Performances réelles (CrUX)",
        "it": "Prestazioni reali (CrUX)", "pt_BR": "Desempenho real (CrUX)",
    },
    "psiTitle": {
        "en": "Open this origin in PageSpeed Insights (CrUX data and more)",
        "es": "Abrir este origen en PageSpeed Insights (datos CrUX y más)",
        "de": "Diesen Origin in PageSpeed Insights öffnen (CrUX-Daten und mehr)",
        "fr": "Ouvrir cette origine dans PageSpeed Insights (données CrUX et plus)",
        "it": "Apri questa origine in PageSpeed Insights (dati CrUX e altro)",
        "pt_BR": "Abrir esta origem no PageSpeed Insights (dados CrUX e mais)",
    },

    # --- traffic card ---
    "paidOnly": {
        "en": "paid only", "es": "solo de pago", "de": "nur kostenpflichtig",
        "fr": "payant uniquement", "it": "solo a pagamento", "pt_BR": "somente pago",
    },
    "trafficAudience": {
        "en": "Traffic and audience", "es": "Tráfico y audiencia",
        "de": "Traffic und Zielgruppe", "fr": "Trafic et audience",
        "it": "Traffico e pubblico", "pt_BR": "Tráfego e audiência",
    },
    "trafficNote": {
        "en": "Bounce rate, visits, countries, traffic sources, keywords and similar sites have no equivalent free public dataset. Similarweb, Semrush, Ahrefs and DataForSEO sell them via API.",
        "es": "Porcentaje de rebote, visitas, países de origen, fuentes de tráfico, palabras clave y sitios similares no tienen una base pública gratuita equivalente. Similarweb, Semrush, Ahrefs y DataForSEO los venden por API.",
        "de": "Absprungrate, Besuche, Länder, Traffic-Quellen, Keywords und ähnliche Websites haben keine kostenlose öffentliche Entsprechung. Similarweb, Semrush, Ahrefs und DataForSEO verkaufen sie über eine API.",
        "fr": "Le taux de rebond, les visites, les pays, les sources de trafic, les mots-clés et les sites similaires n'ont pas d'équivalent public gratuit. Similarweb, Semrush, Ahrefs et DataForSEO les vendent via API.",
        "it": "Tasso di rimbalzo, visite, paesi, fonti di traffico, parole chiave e siti simili non hanno un equivalente pubblico gratuito. Similarweb, Semrush, Ahrefs e DataForSEO li vendono tramite API.",
        "pt_BR": "Taxa de rejeição, visitas, países, fontes de tráfego, palavras-chave e sites semelhantes não têm um conjunto público gratuito equivalente. Similarweb, Semrush, Ahrefs e DataForSEO os vendem via API.",
    },

    # --- footer / optional bar ---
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
    "optionalSource": {
        "en": "optional source", "es": "fuente opcional",
        "de": "optionale Quelle", "fr": "source optionnelle",
        "it": "fonte opzionale", "pt_BR": "fonte opcional",
    },
    "optionalSources": {
        "en": "optional sources", "es": "fuentes opcionales",
        "de": "optionale Quellen", "fr": "sources optionnelles",
        "it": "fonti opzionali", "pt_BR": "fontes opcionais",
    },
    "configure": {
        "en": "Configure", "es": "Configurar", "de": "Konfigurieren",
        "fr": "Configurer", "it": "Configura", "pt_BR": "Configurar",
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
        "en": "CyberIndex only analyzes web pages",
        "es": "CyberIndex solo analiza páginas web",
        "de": "CyberIndex analysiert nur Webseiten",
        "fr": "CyberIndex analyse uniquement les pages web",
        "it": "CyberIndex analizza solo pagine web",
        "pt_BR": "O CyberIndex analisa apenas páginas web",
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
        "en": "CyberIndex · Settings", "es": "CyberIndex · Ajustes",
        "de": "CyberIndex · Einstellungen", "fr": "CyberIndex · Paramètres",
        "it": "CyberIndex · Impostazioni", "pt_BR": "CyberIndex · Configurações",
    },
    "optionsSub": {
        "en": "Optional keys for sources that require free registration.",
        "es": "Claves opcionales para fuentes que requieren registro gratuito.",
        "de": "Optionale Schlüssel für Quellen, die eine kostenlose Registrierung erfordern.",
        "fr": "Clés optionnelles pour les sources nécessitant une inscription gratuite.",
        "it": "Chiavi opzionali per le fonti che richiedono una registrazione gratuita.",
        "pt_BR": "Chaves opcionais para fontes que exigem cadastro gratuito.",
    },
    "optionsNote": {
        "en": "Without keys, Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS with geolocation and the HTTP probe already work. Keys are stored only in <code>browser.storage.local</code> and sent only to each service's official endpoint.",
        "es": "Sin claves ya funcionan Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS con geolocalización y la sonda HTTP. Las claves se guardan solo en <code>browser.storage.local</code> y se envían únicamente al endpoint oficial de cada servicio.",
        "de": "Ohne Schlüssel funktionieren Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS mit Geolokalisierung und der HTTP-Test bereits. Schlüssel werden nur in <code>browser.storage.local</code> gespeichert und nur an den offiziellen Endpunkt des jeweiligen Dienstes gesendet.",
        "fr": "Sans clé, Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS avec géolocalisation et la sonde HTTP fonctionnent déjà. Les clés sont stockées uniquement dans <code>browser.storage.local</code> et envoyées seulement au point d'accès officiel de chaque service.",
        "it": "Senza chiavi funzionano già Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS con geolocalizzazione e la sonda HTTP. Le chiavi sono salvate solo in <code>browser.storage.local</code> e inviate soltanto all'endpoint ufficiale di ogni servizio.",
        "pt_BR": "Sem chaves, Tranco, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS com geolocalização e a sonda HTTP já funcionam. As chaves são salvas apenas em <code>browser.storage.local</code> e enviadas somente ao endpoint oficial de cada serviço.",
    },
    "radarTokenTitle": {
        "en": "Cloudflare Radar · API token", "es": "Cloudflare Radar · API token",
        "de": "Cloudflare Radar · API-Token", "fr": "Cloudflare Radar · jeton API",
        "it": "Cloudflare Radar · token API", "pt_BR": "Cloudflare Radar · token de API",
    },
    "radarHelp": {
        "en": "Adds popularity bucket, site category and top countries. Create a custom token with the <strong>Account → Radar → Read</strong> permission.",
        "es": "Añade cubo de popularidad, categoría del sitio y mejores países. Crea un token personalizado con el permiso <strong>Account → Radar → Read</strong>.",
        "de": "Fügt Popularitäts-Bucket, Seitenkategorie und Top-Länder hinzu. Erstelle einen benutzerdefinierten Token mit der Berechtigung <strong>Account → Radar → Read</strong>.",
        "fr": "Ajoute la tranche de popularité, la catégorie du site et les meilleurs pays. Créez un jeton personnalisé avec l'autorisation <strong>Account → Radar → Read</strong>.",
        "it": "Aggiunge fascia di popolarità, categoria del sito e paesi principali. Crea un token personalizzato con il permesso <strong>Account → Radar → Read</strong>.",
        "pt_BR": "Adiciona faixa de popularidade, categoria do site e principais países. Crie um token personalizado com a permissão <strong>Account → Radar → Read</strong>.",
    },
    "radarHow": {
        "en": "How to get it ↗", "es": "Cómo obtenerlo ↗", "de": "So erhalten Sie es ↗",
        "fr": "Comment l'obtenir ↗", "it": "Come ottenerlo ↗", "pt_BR": "Como obter ↗",
    },
    "radarPlaceholder": {
        "en": "Cloudflare Radar token", "es": "Token de Cloudflare Radar",
        "de": "Cloudflare-Radar-Token", "fr": "Jeton Cloudflare Radar",
        "it": "Token Cloudflare Radar", "pt_BR": "Token do Cloudflare Radar",
    },
    "oprTitle": {
        "en": "Open PageRank · API key", "es": "Open PageRank · API key",
        "de": "Open PageRank · API-Schlüssel", "fr": "Open PageRank · clé API",
        "it": "Open PageRank · chiave API", "pt_BR": "Open PageRank · chave de API",
    },
    "oprHelp": {
        "en": "Score 0-10, global rank and referring domains. Free plan with 30,000 domains per month.",
        "es": "Puntuación 0-10, posición global y dominios enlazantes. Plan gratuito con 30.000 dominios al mes.",
        "de": "Bewertung 0-10, globaler Rang und verweisende Domains. Kostenloser Plan mit 30.000 Domains pro Monat.",
        "fr": "Score 0-10, rang mondial et domaines référents. Offre gratuite de 30 000 domaines par mois.",
        "it": "Punteggio 0-10, posizione globale e domini di riferimento. Piano gratuito con 30.000 domini al mese.",
        "pt_BR": "Pontuação 0-10, posição global e domínios de referência. Plano gratuito com 30.000 domínios por mês.",
    },
    "oprCreate": {
        "en": "Create free key ↗", "es": "Crear clave gratis ↗",
        "de": "Kostenlosen Schlüssel erstellen ↗", "fr": "Créer une clé gratuite ↗",
        "it": "Crea chiave gratuita ↗", "pt_BR": "Criar chave gratuita ↗",
    },
    "oprPlaceholder": {
        "en": "Open PageRank key", "es": "Clave de Open PageRank",
        "de": "Open-PageRank-Schlüssel", "fr": "Clé Open PageRank",
        "it": "Chiave Open PageRank", "pt_BR": "Chave do Open PageRank",
    },
    "cruxTitle": {
        "en": "Chrome UX Report · API key", "es": "Chrome UX Report · API key",
        "de": "Chrome UX Report · API-Schlüssel", "fr": "Chrome UX Report · clé API",
        "it": "Chrome UX Report · chiave API", "pt_BR": "Chrome UX Report · chave de API",
    },
    "cruxHelp": {
        "en": "Real Core Web Vitals (LCP, INP, CLS) for the origin. Enable the Chrome UX Report API in Google Cloud and create an API key.",
        "es": "Core Web Vitals reales (LCP, INP, CLS) del origen. Habilita la Chrome UX Report API en Google Cloud y crea una clave de API.",
        "de": "Echte Core Web Vitals (LCP, INP, CLS) für den Origin. Aktiviere die Chrome UX Report API in Google Cloud und erstelle einen API-Schlüssel.",
        "fr": "Core Web Vitals réels (LCP, INP, CLS) pour l'origine. Activez l'API Chrome UX Report dans Google Cloud et créez une clé API.",
        "it": "Core Web Vitals reali (LCP, INP, CLS) per l'origine. Abilita l'API Chrome UX Report in Google Cloud e crea una chiave API.",
        "pt_BR": "Core Web Vitals reais (LCP, INP, CLS) para a origem. Ative a API Chrome UX Report no Google Cloud e crie uma chave de API.",
    },
    "cruxDocs": {
        "en": "Documentation ↗", "es": "Documentación ↗", "de": "Dokumentation ↗",
        "fr": "Documentation ↗", "it": "Documentazione ↗", "pt_BR": "Documentação ↗",
    },
    "cruxPlaceholder": {
        "en": "CrUX API key", "es": "Clave de la API de CrUX",
        "de": "CrUX-API-Schlüssel", "fr": "Clé API CrUX",
        "it": "Chiave API CrUX", "pt_BR": "Chave da API do CrUX",
    },
    "showKeys": {
        "en": "Show keys", "es": "Mostrar claves", "de": "Schlüssel anzeigen",
        "fr": "Afficher les clés", "it": "Mostra chiavi", "pt_BR": "Mostrar chaves",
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
        "en": "When enabled, CyberIndex does not contact any external API or probe the visited site. It only shows the three bundled lists and the badge uses the local snapshot.",
        "es": "Si lo activas, CyberIndex no contacta con ninguna API externa ni sondea el sitio visitado. Solo muestra las tres listas incluidas en la extensión y el badge usa el snapshot local.",
        "de": "Wenn aktiviert, kontaktiert CyberIndex keine externe API und testet die besuchte Website nicht. Es werden nur die drei mitgelieferten Listen angezeigt; das Badge nutzt den lokalen Snapshot.",
        "fr": "Si activé, CyberIndex ne contacte aucune API externe et ne sonde pas le site visité. Il affiche uniquement les trois listes incluses et le badge utilise l'instantané local.",
        "it": "Se attivata, CyberIndex non contatta alcuna API esterna e non sonda il sito visitato. Mostra solo le tre liste incluse e il badge usa lo snapshot locale.",
        "pt_BR": "Quando ativado, o CyberIndex não contacta nenhuma API externa nem sonda o site visitado. Exibe apenas as três listas incluídas e o badge usa o snapshot local.",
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
    "creditRadar": {
        "en": "<strong>Cloudflare Radar</strong>: CC BY-NC 4.0, non-commercial use, attribution required (<a href=\"https://radar.cloudflare.com/about\" target=\"_blank\" rel=\"noopener noreferrer\">radar.cloudflare.com ↗</a>).",
        "es": "<strong>Cloudflare Radar</strong>: CC BY-NC 4.0, uso no comercial, atribución obligatoria (<a href=\"https://radar.cloudflare.com/about\" target=\"_blank\" rel=\"noopener noreferrer\">radar.cloudflare.com ↗</a>).",
        "de": "<strong>Cloudflare Radar</strong>: CC BY-NC 4.0, nicht kommerzielle Nutzung, Namensnennung erforderlich (<a href=\"https://radar.cloudflare.com/about\" target=\"_blank\" rel=\"noopener noreferrer\">radar.cloudflare.com ↗</a>).",
        "fr": "<strong>Cloudflare Radar</strong> : CC BY-NC 4.0, usage non commercial, attribution obligatoire (<a href=\"https://radar.cloudflare.com/about\" target=\"_blank\" rel=\"noopener noreferrer\">radar.cloudflare.com ↗</a>).",
        "it": "<strong>Cloudflare Radar</strong>: CC BY-NC 4.0, uso non commerciale, attribuzione obbligatoria (<a href=\"https://radar.cloudflare.com/about\" target=\"_blank\" rel=\"noopener noreferrer\">radar.cloudflare.com ↗</a>).",
        "pt_BR": "<strong>Cloudflare Radar</strong>: CC BY-NC 4.0, uso não comercial, atribuição obrigatória (<a href=\"https://radar.cloudflare.com/about\" target=\"_blank\" rel=\"noopener noreferrer\">radar.cloudflare.com ↗</a>).",
    },
    "creditOpr": {
        "en": "<strong>Open PageRank</strong>: data from the Common Crawl graph via Keywords Everywhere.",
        "es": "<strong>Open PageRank</strong>: datos del grafo de Common Crawl vía Keywords Everywhere.",
        "de": "<strong>Open PageRank</strong>: Daten aus dem Common-Crawl-Graph über Keywords Everywhere.",
        "fr": "<strong>Open PageRank</strong> : données du graphe Common Crawl via Keywords Everywhere.",
        "it": "<strong>Open PageRank</strong>: dati dal grafo Common Crawl tramite Keywords Everywhere.",
        "pt_BR": "<strong>Open PageRank</strong>: dados do grafo Common Crawl via Keywords Everywhere.",
    },
    "creditCrux": {
        "en": "<strong>Chrome UX Report</strong>: CC BY 4.0, aggregated Chrome user data.",
        "es": "<strong>Chrome UX Report</strong>: CC BY 4.0, datos agregados de usuarios de Chrome.",
        "de": "<strong>Chrome UX Report</strong>: CC BY 4.0, aggregierte Chrome-Nutzerdaten.",
        "fr": "<strong>Chrome UX Report</strong> : CC BY 4.0, données agrégées des utilisateurs de Chrome.",
        "it": "<strong>Chrome UX Report</strong>: CC BY 4.0, dati aggregati degli utenti di Chrome.",
        "pt_BR": "<strong>Chrome UX Report</strong>: CC BY 4.0, dados agregados de usuários do Chrome.",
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
        "en": "Keyboard shortcut: <code>Alt+Shift+R</code> opens CyberIndex. To change it: <code>about:addons</code> → gear icon → «Manage Extension Shortcuts». The browsing activity permission is required by Firefox to query APIs with the tab's domain; offline mode prevents any sending.",
        "es": "Atajo de teclado: <code>Alt+Shift+R</code> abre CyberIndex. Para cambiarlo: <code>about:addons</code> → icono de engranaje → «Administrar atajos de extensiones». El permiso de actividad de navegación es obligatorio en Firefox para consultar APIs con el dominio de la pestaña; el modo sin red evita cualquier envío.",
        "de": "Tastenkürzel: <code>Alt+Shift+R</code> öffnet CyberIndex. Zum Ändern: <code>about:addons</code> → Zahnrad-Symbol → «Erweiterungs-Tastenkürzel verwalten». Die Berechtigung für die Browsing-Aktivität ist in Firefox erforderlich, um APIs mit der Domain des Tabs abzufragen; der Offline-Modus verhindert jede Übertragung.",
        "fr": "Raccourci clavier : <code>Alt+Shift+R</code> ouvre CyberIndex. Pour le modifier : <code>about:addons</code> → icône d'engrenage → « Gérer les raccourcis des extensions ». L'autorisation d'activité de navigation est requise par Firefox pour interroger les API avec le domaine de l'onglet ; le mode hors ligne empêche tout envoi.",
        "it": "Scorciatoia da tastiera: <code>Alt+Shift+R</code> apre CyberIndex. Per modificarla: <code>about:addons</code> → icona ingranaggio → «Gestisci scorciatoie delle estensioni». L'autorizzazione sull'attività di navigazione è richiesta da Firefox per interrogare le API con il dominio della scheda; la modalità offline impedisce qualsiasi invio.",
        "pt_BR": "Atalho de teclado: <code>Alt+Shift+R</code> abre o CyberIndex. Para alterar: <code>about:addons</code> → ícone de engrenagem → «Gerenciar atalhos de extensões». A permissão de atividade de navegação é obrigatória no Firefox para consultar APIs com o domínio da aba; o modo offline impede qualquer envio.",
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
        "en": "CyberIndex — $DOMAIN$ · #$RANK$ ($STATE$)",
        "es": "CyberIndex — $DOMAIN$ · #$RANK$ ($STATE$)",
        "de": "CyberIndex — $DOMAIN$ · #$RANK$ ($STATE$)",
        "fr": "CyberIndex — $DOMAIN$ · #$RANK$ ($STATE$)",
        "it": "CyberIndex — $DOMAIN$ · #$RANK$ ($STATE$)",
        "pt_BR": "CyberIndex — $DOMAIN$ · #$RANK$ ($STATE$)",
    },
    "badgeTitleNone": {
        "en": "CyberIndex — $DOMAIN$ · outside top $LIMIT$ (snapshot)",
        "es": "CyberIndex — $DOMAIN$ · fuera del top $LIMIT$ (snapshot)",
        "de": "CyberIndex — $DOMAIN$ · außerhalb Top $LIMIT$ (Snapshot)",
        "fr": "CyberIndex — $DOMAIN$ · hors du top $LIMIT$ (instantané)",
        "it": "CyberIndex — $DOMAIN$ · fuori dalla top $LIMIT$ (istantanea)",
        "pt_BR": "CyberIndex — $DOMAIN$ · fora do top $LIMIT$ (snapshot)",
    },
}


def build_catalog(lang: str) -> dict:
    catalog = {}
    for key, translations in MESSAGES.items():
        message = translations[lang]
        names = PLACEHOLDER.findall(translations["en"])
        entry = {"message": message}
        if names:
            entry["placeholders"] = {name.lower(): {"content": f"${i + 1}$"} for i, name in enumerate(names)}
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
