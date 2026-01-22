# COSMOS-OS Quick Start Guide

Schnellstart für die Docker-Entwicklungsumgebung.

## Voraussetzungen

- Docker Desktop 20.10+ (Windows/Mac) oder Docker Engine (Linux)
- Docker Compose 2.0+
- Mindestens 4 GB RAM verfügbar
- Ports 80, 8000, 5432 frei

## 3-Schritte Installation

### 1. Umgebungsvariablen konfigurieren

```bash
# .env Datei erstellen
cp .env.example .env

# Bearbeite .env und ändere mindestens:
# - POSTGRES_PASSWORD (für Production!)
```

### 2. Services starten

**Option A: Automatisches Setup (empfohlen)**

```bash
./setup.sh
```

**Option B: Manuell**

```bash
# Alle Services bauen und starten
docker-compose up --build -d

# Logs verfolgen
docker-compose logs -f
```

### 3. Anwendung öffnen

- **Frontend**: http://localhost
- **Backend API Dokumentation**: http://localhost:8000/api/docs
- **Health Check**: http://localhost:8000/health

## Erste Schritte

### API testen

```bash
# Health Check
curl http://localhost:8000/health

# Positionen abrufen
curl http://localhost:8000/api/v1/positions
```

### Datenbank inspizieren

```bash
# PostgreSQL Shell öffnen
docker-compose exec db psql -U cosmos -d cosmos_db

# In der Shell:
\dt                          # Tabellen anzeigen
SELECT * FROM celestial_bodies;  # Daten anzeigen
\q                           # Beenden
```

### Logs überwachen

```bash
# Alle Services
docker-compose logs -f

# Nur Backend
docker-compose logs -f backend

# Nur Datenbank
docker-compose logs -f db
```

## Development Workflow

### Backend-Entwicklung

1. **Code bearbeiten**: Ändere Dateien in `backend/app/`
2. **Auto-Reload**: Uvicorn lädt Code automatisch neu
3. **Logs prüfen**: `docker-compose logs -f backend`

**Beispiel**:
```python
# backend/app/main.py bearbeiten
# Speichern → Uvicorn erkennt Änderung → Auto-Reload
```

### Frontend-Entwicklung

**Option A: Docker (Production Build)**

```bash
# Nach Änderungen neu bauen
docker-compose build frontend
docker-compose up -d frontend
```

**Option B: Angular Dev Server (empfohlen für Development)**

```bash
cd frontend
npm install
ng serve --open
# → http://localhost:4200 mit Live-Reload
```

### Datenbank-Änderungen

```bash
# Schema ändern: database/init.sql bearbeiten
# Daten ändern: database/seed.sql bearbeiten

# Datenbank neu initialisieren
docker-compose down -v  # ACHTUNG: Löscht alle Daten!
docker-compose up -d db
```

## Nützliche Befehle

### Container Management

```bash
# Status anzeigen
docker-compose ps

# Neu starten
docker-compose restart

# Stoppen
docker-compose stop

# Stoppen und entfernen
docker-compose down

# ALLES entfernen (inkl. Volumes)
docker-compose down -v
```

### Debugging

```bash
# In Container einloggen
docker-compose exec backend bash
docker-compose exec db psql -U cosmos -d cosmos_db

# Port-Weiterleitungen prüfen
docker-compose port backend 8000
docker-compose port frontend 80

# Netzwerk inspizieren
docker network ls
docker network inspect cosmos_backend_net
```

### Performance

```bash
# Ressourcen-Nutzung (Live)
docker stats

# Disk Space
docker system df

# Cleanup
docker system prune -a
```

## Troubleshooting

### Problem: Port bereits belegt

**Lösung**:
```bash
# Windows
netstat -ano | findstr :80
netstat -ano | findstr :8000

# Linux/Mac
lsof -i :80
lsof -i :8000

# Port in docker-compose.yml ändern
# z.B. "8080:80" statt "80:80"
```

### Problem: Container startet nicht

**Lösung**:
```bash
# Logs prüfen
docker-compose logs backend

# Neu bauen
docker-compose build --no-cache backend
docker-compose up -d backend
```

### Problem: Datenbank-Verbindung fehlgeschlagen

**Lösung**:
```bash
# Health Check Status
docker-compose ps

# Datenbank-Logs
docker-compose logs db

# Manuell testen
docker-compose exec backend curl http://db:5432
```

### Problem: Hot-Reload funktioniert nicht (Backend)

**Lösung**:
```bash
# Volume Mount prüfen
docker-compose exec backend ls -la /app/app

# Container neu starten
docker-compose restart backend
```

## Häufige Workflows

### Neues Python Package installieren

```bash
# 1. requirements.txt bearbeiten
echo "new-package==1.0.0" >> backend/requirements.txt

# 2. Container neu bauen
docker-compose build backend
docker-compose up -d backend
```

### Datenbank-Backup erstellen

```bash
# Backup
docker-compose exec db pg_dump -U cosmos cosmos_db > backup.sql

# Restore
docker-compose exec -T db psql -U cosmos cosmos_db < backup.sql
```

### Logs exportieren

```bash
# Alle Logs speichern
docker-compose logs > cosmos_logs_$(date +%Y%m%d_%H%M%S).txt

# Nur Fehler
docker-compose logs | grep -i error > errors.txt
```

## Nächste Schritte

1. **API erweitern**: Siehe `backend/app/main.py`
2. **Frontend entwickeln**: Siehe `frontend/src/app/`
3. **Datenbank-Schema**: Siehe `database/init.sql`
4. **Dokumentation**: Siehe `DOCKER-README.md`

## Weitere Ressourcen

- **Docker Dokumentation**: https://docs.docker.com/
- **FastAPI Docs**: https://fastapi.tiangolo.com/
- **Angular Docs**: https://angular.dev/
- **PostgreSQL Docs**: https://www.postgresql.org/docs/15/

## Support

Bei Problemen:
1. Prüfe Logs: `docker-compose logs -f`
2. Prüfe Status: `docker-compose ps`
3. Siehe `DOCKER-README.md` → Troubleshooting
4. Siehe `SECURITY-CHECKLIST.md` für Security-Fragen
5. Siehe `RESOURCE-ESTIMATES.md` für Performance-Tuning
