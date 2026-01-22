# COSMOS-OS Sonnensystem-Visualisierung

Webbasierte 3D-Visualisierung des Sonnensystems mit FastAPI-Backend, Angular-Frontend und PostgreSQL-Datenbank.

## Schnellstart

### Projekt starten

```bash
# Alle Services starten
docker-compose up -d

# Logs verfolgen
docker-compose logs -f
```

### Services aufrufen

- **Frontend**: http://localhost
- **Backend API**: http://localhost:8000/api/docs
- **Health Check**: http://localhost:8000/health

### Projekt stoppen

```bash
# Services stoppen
docker-compose stop

# Services stoppen und entfernen
docker-compose down

# ALLES entfernen (inkl. Datenbank-Daten)
docker-compose down -v
```

## Entwicklung

### Backend-Entwicklung (FastAPI)

Der Backend-Code wird automatisch neu geladen (Hot-Reload):

```bash
# Code bearbeiten in: backend/app/
# Logs prüfen
docker-compose logs -f backend
```

### Frontend-Entwicklung (Angular)

**Option 1: Docker (Production Build)**
```bash
docker-compose build frontend
docker-compose up -d frontend
```

**Option 2: Angular Dev Server (empfohlen)**
```bash
cd frontend
npm install
ng serve --open
# Öffnet: http://localhost:4200
```

### Datenbank (PostgreSQL)

```bash
# PostgreSQL Shell öffnen
docker-compose exec db psql -U cosmos -d cosmos_db

# Datenbank neu initialisieren (ACHTUNG: Löscht alle Daten!)
docker-compose down -v
docker-compose up -d
```

## Nützliche Befehle

### Container-Status

```bash
# Status anzeigen
docker-compose ps

# Logs aller Services
docker-compose logs -f

# Logs einzelner Services
docker-compose logs -f backend
docker-compose logs -f db
docker-compose logs -f frontend
```

### Container neu starten

```bash
# Alle Services neu starten
docker-compose restart

# Einzelnen Service neu starten
docker-compose restart backend
```

### Aufräumen

```bash
# Docker-System aufräumen
docker system prune -a

# Ressourcen-Nutzung anzeigen
docker stats
```

## Projektstruktur

```
SonnensystemV1/
├── backend/          # FastAPI Backend
│   ├── app/         # Anwendungscode
│   └── Dockerfile
├── frontend/        # Angular Frontend
│   ├── src/        # Anwendungscode
│   └── Dockerfile
├── database/        # PostgreSQL Initialisierung
│   ├── init.sql    # Datenbank-Schema
│   └── seed.sql    # Initialdaten
├── docker-compose.yml
└── .env            # Umgebungsvariablen
```

## Umgebungsvariablen

Die `.env`-Datei wurde automatisch von `.env.example` erstellt. Für Production solltest du mindestens das Datenbank-Passwort ändern:

```bash
# .env bearbeiten
# POSTGRES_PASSWORD=<dein-sicheres-passwort>
```

## Troubleshooting

### Port bereits belegt

```bash
# Windows: Prüfe welcher Prozess Port 80, 8000 oder 5432 verwendet
netstat -ano | findstr :80
netstat -ano | findstr :8000
netstat -ano | findstr :5432

# Ändere Port in docker-compose.yml
# z.B. "8080:80" statt "80:80"
```

### Container startet nicht

```bash
# Logs prüfen
docker-compose logs <service-name>

# Container neu bauen
docker-compose build --no-cache <service-name>
docker-compose up -d <service-name>
```

### Datenbank-Verbindung fehlgeschlagen

```bash
# Health Check Status
docker-compose ps

# Datenbank-Logs
docker-compose logs db

# Warte bis alle Services "healthy" sind
docker-compose ps
```

## Weitere Dokumentation

- **QUICKSTART.md** - Detaillierte Schnellstart-Anleitung
- **DOCKER-README.md** - Docker-Setup und Konfiguration
- **PROJECT-STRUCTURE.md** - Projektstruktur Details
- **SECURITY-CHECKLIST.md** - Sicherheits-Checkliste

## Support

Bei Problemen:
1. Prüfe Logs: `docker-compose logs -f`
2. Prüfe Status: `docker-compose ps`
3. Siehe Dokumentation in den README-Dateien
