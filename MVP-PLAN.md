# COSMOS-OS MVP Plan

## Ziel des MVP
Ein minimales, lauffähiges Sonnensystem mit wissenschaftlichen Grundlagen, das iterativ erweitert werden kann.

## MVP-Scope (Phase 1)

### Backend (FastAPI)
- ✅ FastAPI-Grundgerüst mit Health-Check (`/health`)
- ✅ `/api/v1/positions` Endpoint
  - ✅ Phase 1: Hardcodierte Positionen
  - ✅ Phase 2: **Skyfield-Integration mit NASA JPL Horizons Daten**
  - Format: `{name, x, y, z, radius_km, color}` + Metadata
  - 10 Himmelskörper: Sonne, 8 Planeten, Mond
  - J2000.0 barycentric coordinates
  - 60-Sekunden-Cache mit <2ms Berechnungszeit
- ✅ requirements.txt mit Skyfield 1.48

### Frontend (Angular 20+)
- ✅ Angular 20 Projekt-Setup
- ✅ Three.js Integration in Fullscreen-Komponente
- ✅ Einfache 3D-Szene:
  - Schwarzer Hintergrund
  - Sonne als gelbe Kugel (PointLight)
  - 4 Planeten als farbige Kugeln (ohne Texturen)
- ✅ OrbitControls für Kamera-Steuerung
- 🔄 Texturen (später)
- 🔄 HUD/UI (später)

### DevOps (Docker)
- ✅ `docker-compose.yml` mit 3 Services:
  - `db` (PostgreSQL 15)
  - `backend` (FastAPI)
  - `frontend` (Angular 20 + Nginx)
- ✅ Backend Dockerfile
- ✅ Frontend Dockerfile (Multi-Stage Build)

### Datenbank (PostgreSQL)
- ✅ Minimales Schema (`celestial_bodies` Tabelle)
- ✅ Seed-Daten für 8 Planeten (Name, Typ, Radius, Farbe)
- 🔄 Masse, Texturen, Beschreibungen (später)

## Projekt-Struktur
```
SonnensystemV1/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   └── celestial.py
│   │   └── services/
│   │       ├── __init__.py
│   │       ├── astronomical_service.py
│   │       └── cache_service.py
│   ├── data/
│   │   └── ephemeris/
│   │       └── de421.bsp (auto-download)
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   │   └── universe/
│   │   │   └── services/
│   │   └── ...
│   ├── package.json
│   ├── angular.json
│   └── Dockerfile
├── database/
│   ├── init.sql
│   └── seed.sql
├── docker-compose.yml
└── docs/
```

## Phase 2: Skyfield-Integration ✅ ABGESCHLOSSEN

### Implementierte Features
- ✅ AstronomicalService mit Skyfield-Berechnungen
- ✅ CacheService mit 60-Sekunden-TTL
- ✅ Pydantic-Modelle für typsichere API
- ✅ Automatischer Download von de421.bsp Ephemeris (~17 MB)
- ✅ J2000.0 barycentric Koordinaten-Berechnung
- ✅ Fallback auf hardcodierte Daten bei Fehler
- ✅ Performance: <2ms pro Request (gecached <1ms)
- ✅ 10 Himmelskörper statt 9 (Mond hinzugefügt)
- ✅ Rückwärtskompatible API (Frontend funktioniert weiter)

### Dokumentation
- Siehe `docs/Skyfield-Integration.md` für Details

## Nächste Schritte (Phase 3+)
1. ✅ ~~Skyfield-Integration für echte NASA-Daten~~ (FERTIG)
2. Planeten-Texturen laden
3. Zeitsteuerung (Simulation beschleunigen/verlangsamen)
4. Glassmorphism-HUD mit Planeten-Infos
5. Raycasting für Planeten-Selektion
6. Logarithmische Skalierung für große Distanzen
7. Geschwindigkeitsvektoren (vx, vy, vz)
8. Orbit-Trails (Bahnkurven visualisieren)
