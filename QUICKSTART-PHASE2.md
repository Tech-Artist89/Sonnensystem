# Quick Start: Phase 2 - Skyfield Integration

## Voraussetzungen

- Python 3.12+
- pip (Python Package Manager)
- ~20 MB freier Speicherplatz (für Ephemeris-Dateien)

## Installation

### 1. Dependencies installieren

```bash
cd backend
pip install -r requirements.txt
```

Dies installiert:
- FastAPI, Uvicorn
- Skyfield 1.48
- Numpy, jplephem, sgp4
- Pydantic, SQLAlchemy
- Weitere Backend-Dependencies

### 2. Server starten

```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**Beim ersten Start:**
- Skyfield lädt automatisch `de421.bsp` (~17 MB) herunter
- Download dauert 10-30 Sekunden (je nach Internetverbindung)
- Datei wird gespeichert in: `backend/data/ephemeris/de421.bsp`
- Bei nachfolgenden Starts: Kein Download, lädt direkt von Festplatte

**Erwartete Ausgabe:**
```
INFO - Initializing AstronomicalService with ephemeris_dir: I:\...\backend\data\ephemeris
[#################################] 100% de421.bsp
INFO - Skyfield initialized successfully with de421.bsp
INFO - CacheService initialized with TTL=60s, max_entries=100
INFO - Services initialized successfully
INFO - Application startup complete
INFO - Uvicorn running on http://0.0.0.0:8000
```

## API-Nutzung

### Health Check

```bash
curl http://localhost:8000/health
```

**Response:**
```json
{
  "status": "healthy",
  "service": "cosmos-backend",
  "version": "1.0.0"
}
```

### Aktuelle Positionen abrufen

```bash
curl http://localhost:8000/api/v1/positions
```

**Response:**
```json
{
  "data": [
    {
      "name": "Sun",
      "x": -0.44,
      "y": -0.77,
      "z": -0.31,
      "radius_km": 696000.0,
      "color": "#FFFF00"
    },
    {
      "name": "Earth",
      "x": -68.45,
      "y": 118.99,
      "z": 51.60,
      "radius_km": 6371.0,
      "color": "#4169E1"
    },
    ...
  ],
  "count": 10,
  "timestamp": 1768693590.827588,
  "computation_time_ms": 1.0,
  "data_source": "skyfield"
}
```

### Positionen für spezifischen Zeitpunkt

```bash
# 2021-01-01 00:00:00 UTC (Unix-Timestamp: 1609459200)
curl "http://localhost:8000/api/v1/positions?time=1609459200"
```

### Interaktive API-Dokumentation

Öffne im Browser:
- **Swagger UI**: http://localhost:8000/api/docs
- **ReDoc**: http://localhost:8000/api/redoc

## Testing

### 1. Direkter Service-Test

```bash
cd backend
python test_skyfield.py
```

**Erwartete Ausgabe:**
```
================================================================================
COSMOS-OS Skyfield Integration Test
================================================================================

Initializing AstronomicalService...
Computing positions for current time...

Computed 10 celestial body positions:

  Sun        | X:      -0.44 Mkm | Y:      -0.77 Mkm | Z:      -0.31 Mkm
  Mercury    | X:      22.32 Mkm | Y:     -55.41 Mkm | Z:     -31.86 Mkm
  Venus      | X:      60.24 Mkm | Y:     -81.77 Mkm | Z:     -40.60 Mkm
  Earth      | X:     -68.45 Mkm | Y:     118.99 Mkm | Z:      51.60 Mkm
  Mars       | X:      85.47 Mkm | Y:    -175.34 Mkm | Z:     -82.70 Mkm
  Jupiter    | X:    -272.16 Mkm | Y:     669.43 Mkm | Z:     293.57 Mkm
  Saturn     | X:    1420.59 Mkm | Y:      70.45 Mkm | Z:     -32.09 Mkm
  Uranus     | X:    1468.91 Mkm | Y:    2313.16 Mkm | Z:     992.32 Mkm
  Neptune    | X:    4468.15 Mkm | Y:     119.48 Mkm | Z:     -62.34 Mkm
  Moon       | X:     -68.32 Mkm | Y:     118.66 Mkm | Z:      51.43 Mkm

================================================================================
Test completed successfully!
================================================================================
```

### 2. Performance-Test

```bash
# Mehrere Requests mit Zeitmessung
for i in {1..5}; do
  echo "Request $i:"
  time curl -s "http://localhost:8000/api/v1/positions" | \
    python -m json.tool | \
    grep "computation_time_ms"
  echo ""
done
```

**Erwartete Performance:**
- Erste Berechnung: 1-2 ms
- Cache-Hits: < 1 ms
- Gesamt-Request-Zeit: < 50 ms

## Verzeichnisstruktur (neu)

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                      # FastAPI App mit Endpoint
│   ├── models/
│   │   ├── __init__.py
│   │   └── celestial.py             # Pydantic Models
│   └── services/
│       ├── __init__.py
│       ├── astronomical_service.py  # Skyfield-Berechnungen
│       └── cache_service.py         # In-Memory Cache
├── data/
│   └── ephemeris/
│       ├── .gitkeep
│       └── de421.bsp                # Auto-Download (17 MB)
├── requirements.txt                 # Skyfield aktiviert
├── test_skyfield.py                 # Test-Script
└── Dockerfile
```

## Wichtige Dateien

### requirements.txt (aktualisiert)
```txt
# Astronomical calculations
skyfield==1.48  # ✅ Aktiviert (war auskommentiert)
```

### main.py (Highlights)
```python
from .services import AstronomicalService, CacheService
from .models import PositionsResponse

# Services werden beim Startup initialisiert
astronomical_service = AstronomicalService()
cache_service = CacheService(ttl_seconds=60)

@app.get("/api/v1/positions", response_model=PositionsResponse)
async def get_celestial_positions(time: Optional[float] = None):
    # Check cache first
    cached = cache_service.get(time)
    if cached:
        return cached

    # Compute with Skyfield
    positions = astronomical_service.get_positions_at_time(time)

    # Cache result
    cache_service.set(time, positions)

    return PositionsResponse(...)
```

## Troubleshooting

### Problem: "Skyfield does not know how to open..."

**Ursache:** Verzeichnis `backend/data/ephemeris/` existiert nicht

**Lösung:**
```bash
mkdir -p backend/data/ephemeris
```

### Problem: Ephemeris-Download schlägt fehl

**Ursache:** Netzwerkproblem, Firewall, oder keine Internetverbindung

**Lösung 1 - Manueller Download:**
```bash
cd backend/data/ephemeris
wget https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de421.bsp
```

**Lösung 2 - Fallback verwenden:**
- Backend läuft auch ohne Ephemeris-Datei
- Verwendet automatisch hardcodierte Fallback-Positionen
- API-Response enthält `"data_source": "fallback"`

### Problem: Langsame Performance (>100ms)

**Diagnose:**
```bash
curl "http://localhost:8000/api/v1/positions" | \
  python -m json.tool | \
  grep "computation_time_ms"
```

**Mögliche Ursachen:**
1. Cache nicht aktiv → Prüfe Logs
2. Erste Anfrage → Normal, nachfolgende Requests schneller
3. CPU überlastet → Reduziere Last

### Problem: Positionen sind alle (0, 0, 0)

**Ursache:** Fallback-Daten werden verwendet (Skyfield-Init fehlgeschlagen)

**Prüfung:**
```bash
# Im Response schauen:
"data_source": "fallback"  # ← Fallback aktiv
"data_source": "skyfield"  # ← Skyfield OK
```

**Lösung:** Siehe Logs für Details zum Skyfield-Fehler

## Features erkunden

### 1. Zeitreise

```bash
# Positionen am 1. Januar 2021
curl "http://localhost:8000/api/v1/positions?time=1609459200"

# Positionen am 1. Januar 2030
curl "http://localhost:8000/api/v1/positions?time=1893456000"

# Positionen am 31. Dezember 1999
curl "http://localhost:8000/api/v1/positions?time=946598400"
```

### 2. Cache-Verhalten beobachten

```bash
# Erste Anfrage (Cache Miss)
time curl -s "http://localhost:8000/api/v1/positions?time=1609459200" > /dev/null
# → ~50ms

# Zweite Anfrage (Cache Hit)
time curl -s "http://localhost:8000/api/v1/positions?time=1609459200" > /dev/null
# → ~20ms (nur Netzwerk-Overhead)
```

### 3. Alle 10 Himmelskörper

Die API liefert jetzt:
1. Sun (Sonne)
2. Mercury (Merkur)
3. Venus
4. Earth (Erde)
5. Mars
6. Jupiter
7. Saturn
8. Uranus
9. Neptune (Neptun)
10. **Moon (Mond)** ← NEU in Phase 2

## Frontend-Integration

Das Frontend kann die API unverändert nutzen, da rückwärtskompatibel.

**Wichtig für Frontend:**
- Positionen sind jetzt **barycentric** (Schwerpunkt des Sonnensystems)
- Sonne ist NICHT bei (0, 0, 0), sondern leicht versetzt
- Für heliocentrische Ansicht: Alle Positionen um Sonnen-Position verschieben

**Beispiel (Frontend-Code):**
```typescript
// API-Response
const response = await this.http.get<PositionsResponse>(
  'http://localhost:8000/api/v1/positions'
).toPromise();

// Option 1: Barycentric (wie von API)
response.data.forEach(body => {
  this.createPlanet(body.name, body.x, body.y, body.z);
});

// Option 2: Heliocentric (Sonne bei 0,0,0)
const sun = response.data.find(b => b.name === 'Sun');
response.data.forEach(body => {
  const x = body.x - sun.x;
  const y = body.y - sun.y;
  const z = body.z - sun.z;
  this.createPlanet(body.name, x, y, z);
});
```

## Weitere Dokumentation

- **Vollständige Doku**: `docs/Skyfield-Integration.md`
- **Projekt-Übersicht**: `MVP-PLAN.md`
- **API-Doku (interaktiv)**: http://localhost:8000/api/docs

## Support

Bei Problemen:
1. Prüfe Logs: `python -m uvicorn app.main:app --log-level debug`
2. Teste Services direkt: `python test_skyfield.py`
3. Prüfe Ephemeris-Datei: `ls -lh backend/data/ephemeris/`

---

**Status:** ✅ Phase 2 vollständig implementiert
**Performance:** <2ms Berechnung, <1ms Cache-Hit
**Genauigkeit:** Sub-Kilometer (NASA JPL Horizons Daten)
