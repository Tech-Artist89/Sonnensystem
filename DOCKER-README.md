# COSMOS-OS Docker Infrastructure

Produktionsnahe Docker-Infrastruktur mit optimaler Development Experience für das COSMOS-OS MVP.

## Architektur-Übersicht

```
┌─────────────────────────────────────────────────────────────┐
│                      Docker Environment                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐      ┌──────────────┐      ┌───────────┐ │
│  │   Frontend   │─────→│   Backend    │─────→│     DB    │ │
│  │ Angular+Nginx│      │   FastAPI    │      │PostgreSQL │ │
│  │   Port: 80   │      │  Port: 8000  │      │Port: 5432 │ │
│  └──────────────┘      └──────────────┘      └───────────┘ │
│         │                      │                     │       │
│    frontend-net          frontend-net         backend-net   │
│                          backend-net                         │
└─────────────────────────────────────────────────────────────┘
```

## Services

### 1. Database (db)
- **Image**: PostgreSQL 15 Alpine
- **Port**: 5432
- **Volume**: `cosmos_postgres_data` (persistent storage)
- **Health Check**: `pg_isready` every 10s
- **Network**: backend-network

### 2. Backend (backend)
- **Base Image**: Python 3.11 Slim
- **Port**: 8000
- **Hot-Reload**: Enabled via uvicorn --reload
- **Source Mount**: `./backend/app` mounted to `/app/app`
- **Health Check**: HTTP GET /health every 15s
- **Networks**: backend-network, frontend-network

### 3. Frontend (frontend)
- **Build Stage**: Node.js 20 Alpine (Angular build)
- **Runtime**: Nginx 1.25 Alpine
- **Port**: 80
- **Proxy**: `/api/*` → `http://backend:8000/api/`
- **Health Check**: HTTP GET / every 15s
- **Network**: frontend-network

## Voraussetzungen

- Docker Engine 20.10+
- Docker Compose 2.0+
- Mindestens 4 GB RAM verfügbar
- Ports 80, 8000, 5432 müssen frei sein

## Schnellstart

### 1. Projekt klonen und vorbereiten

```bash
cd I:/Entwicklung/SonnensystemV1

# Umgebungsvariablen konfigurieren
cp .env.example .env
# Bearbeite .env und ändere Passwörter!
```

### 2. Services starten

```bash
# Alle Services bauen und starten
docker-compose up --build

# Im Hintergrund starten (detached mode)
docker-compose up -d --build

# Nur bestimmte Services starten
docker-compose up db backend
```

### 3. Anwendung öffnen

- **Frontend**: http://localhost
- **Backend API Docs**: http://localhost:8000/api/docs
- **Backend Health**: http://localhost:8000/health
- **PostgreSQL**: localhost:5432

## Entwicklungs-Workflow

### Hot-Reload aktiviert

Änderungen an folgenden Dateien führen zu automatischem Reload:

- **Backend**: Alle `.py` Dateien in `./backend/app/`
- **Frontend**: Nach Rebuild des Containers (siehe unten)

### Backend-Entwicklung

```bash
# Logs in Echtzeit verfolgen
docker-compose logs -f backend

# Backend neu starten (bei requirements.txt Änderungen)
docker-compose restart backend

# Backend neu bauen
docker-compose build backend
docker-compose up -d backend
```

### Frontend-Entwicklung

```bash
# Für Development mit Live-Reload: Angular Dev Server nutzen
cd frontend
npm install
ng serve --open

# Für Production-Build testen
docker-compose build frontend
docker-compose up -d frontend
```

### Datenbank-Zugriff

```bash
# PostgreSQL Shell öffnen
docker-compose exec db psql -U cosmos -d cosmos_db

# SQL-Datei ausführen
docker-compose exec -T db psql -U cosmos -d cosmos_db < ./database/custom.sql

# Datenbank-Backup erstellen
docker-compose exec db pg_dump -U cosmos cosmos_db > backup_$(date +%Y%m%d).sql

# Backup wiederherstellen
docker-compose exec -T db psql -U cosmos cosmos_db < backup_20260117.sql
```

## Management-Befehle

### Container-Status

```bash
# Status aller Services
docker-compose ps

# Logs anzeigen
docker-compose logs
docker-compose logs -f backend  # Follow mode
docker-compose logs --tail=100 frontend  # Letzte 100 Zeilen

# In Container einloggen
docker-compose exec backend /bin/bash
docker-compose exec db /bin/sh
```

### Services verwalten

```bash
# Services stoppen (Container bleiben erhalten)
docker-compose stop

# Services starten (existierende Container)
docker-compose start

# Services neu starten
docker-compose restart

# Services stoppen und Container entfernen
docker-compose down

# ACHTUNG: Alles löschen (inkl. Volumes!)
docker-compose down -v
```

### Bereinigung

```bash
# Container neu bauen (ohne Cache)
docker-compose build --no-cache

# Ungenutzte Images entfernen
docker image prune -a

# System-weite Bereinigung
docker system prune -a --volumes
```

## Netzwerk-Architektur

### backend-network
- **Services**: db, backend
- **Zweck**: Sichere Datenbank-Kommunikation
- **Isolation**: Frontend hat keinen direkten DB-Zugriff

### frontend-network
- **Services**: backend, frontend
- **Zweck**: API-Kommunikation
- **Proxy**: Nginx leitet /api/* an backend:8000 weiter

## Volumes

### cosmos_postgres_data
- **Typ**: Named volume (Docker-managed)
- **Pfad**: `/var/lib/postgresql/data` (im Container)
- **Persistenz**: Überlebt `docker-compose down`
- **Backup-Strategie**: Siehe Datenbank-Zugriff

### Source Code Mounts (Development)
- **Backend**: `./backend/app:/app/app:ro` (read-only)
- **Zweck**: Hot-Reload ohne Container-Rebuild

## Sicherheits-Implementierungen

- ✅ Non-root Benutzer in allen Containern
- ✅ Netzwerk-Segmentierung (Frontend/Backend/DB)
- ✅ Health Checks für alle Services
- ✅ Logging mit Rotation (max-size: 10MB, max-files: 3)
- ✅ Read-only Source Mounts
- ✅ Environment-basierte Secrets (.env)
- ✅ Security Headers in Nginx
- ⚠️ **WICHTIG**: Ändere Passwörter in .env für Production!

## Performance-Tuning

### Ressourcen-Limits (Optional hinzufügen)

In `docker-compose.yml` unter jedem Service:

```yaml
deploy:
  resources:
    limits:
      cpus: '0.5'
      memory: 512M
    reservations:
      memory: 256M
```

### PostgreSQL Optimierung

Für Produktions-Einsatz in `docker-compose.yml` ergänzen:

```yaml
db:
  command:
    - "postgres"
    - "-c"
    - "shared_buffers=256MB"
    - "-c"
    - "max_connections=100"
    - "-c"
    - "effective_cache_size=1GB"
```

## Troubleshooting

### Problem: Port bereits belegt

```bash
# Prüfe welcher Prozess den Port nutzt
netstat -ano | findstr :80
netstat -ano | findstr :8000
netstat -ano | findstr :5432

# Ändere Port in docker-compose.yml
# z.B. "8080:80" statt "80:80"
```

### Problem: Backend startet nicht

```bash
# Logs prüfen
docker-compose logs backend

# Health Check Status
docker-compose ps

# Container neu starten
docker-compose restart backend

# Datenbank-Verbindung testen
docker-compose exec backend curl -f http://db:5432
```

### Problem: Datenbank-Initialisierung fehlgeschlagen

```bash
# Volume löschen und neu initialisieren
docker-compose down -v
docker-compose up -d db
docker-compose logs -f db

# Manuell initialisieren
docker-compose exec db psql -U cosmos -d cosmos_db -f /docker-entrypoint-initdb.d/01-init.sql
```

### Problem: Hot-Reload funktioniert nicht

```bash
# Stelle sicher, dass Source Mount korrekt ist
docker-compose exec backend ls -la /app/app

# Prüfe uvicorn reload-Konfiguration
docker-compose exec backend ps aux | grep uvicorn
```

## Produktions-Checkliste

Vor dem Deployment auf Production-Server:

- [ ] Ändere alle Passwörter in `.env`
- [ ] Setze `ENVIRONMENT=production` in `.env`
- [ ] Setze `DEBUG=false` in `.env`
- [ ] Konfiguriere SSL/TLS (Nginx + Let's Encrypt)
- [ ] Aktiviere Resource Limits in docker-compose.yml
- [ ] Implementiere Backup-Strategie (z.B. cron-job)
- [ ] Konfiguriere externes Logging (z.B. ELK Stack)
- [ ] Teste Disaster Recovery Prozess
- [ ] Dokumentiere Restore-Prozedur
- [ ] Aktiviere Firewall-Regeln
- [ ] Implementiere Monitoring (Prometheus/Grafana)

## Weitere Informationen

- **MVP Plan**: `MVP-PLAN.md`
- **Backend API Docs**: http://localhost:8000/api/docs (wenn Services laufen)
- **PostgreSQL Docs**: https://www.postgresql.org/docs/15/
- **FastAPI Docs**: https://fastapi.tiangolo.com/
- **Nginx Docs**: https://nginx.org/en/docs/

## Support & Kontakt

Bei Problemen oder Fragen:
1. Prüfe die Logs: `docker-compose logs -f`
2. Checke Health Status: `docker-compose ps`
3. Siehe Troubleshooting-Sektion oben
