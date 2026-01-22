# COSMOS-OS Frontend - Installations- und Setup-Guide

## Voraussetzungen

- **Node.js**: Version 18.x oder höher
- **npm**: Version 9.x oder höher
- **Backend**: COSMOS-OS Backend muss auf `http://localhost:8000` laufen

## Installation

### 1. Dependencies installieren

```bash
cd frontend
npm install
```

Dies installiert:
- Angular 20+
- Three.js 0.160
- RxJS 7.8
- GSAP 3.12
- Lucide Angular
- TypeScript 5.7
- Alle Angular DevDependencies

### 2. Backend starten

Stelle sicher, dass das Backend läuft:

```bash
# In einem separaten Terminal
cd ../backend
python -m uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Development Server starten

```bash
npm start
```

Die Anwendung ist nun verfügbar unter: `http://localhost:4200`

## Verfügbare NPM Scripts

```bash
# Development Server (Port 4200)
npm start

# Production Build
npm run build:prod

# Watch Mode (Auto-Rebuild bei Änderungen)
npm run watch

# Tests ausführen
npm test

# Linting
npm run lint
```

## Entwicklung

### Projekt-Struktur

```
frontend/src/app/
├── components/
│   └── universe/               # Fullscreen 3D-Komponente
│       ├── universe.component.ts
│       ├── universe.component.html
│       └── universe.component.css
├── services/
│   ├── api.service.ts         # Backend HTTP-Client
│   └── universe.service.ts    # Three.js State Management
├── models/
│   └── celestial-body.interface.ts
├── app.component.ts           # Root Component
└── app.config.ts              # Angular Configuration
```

### API-Endpunkte

Das Frontend kommuniziert mit folgenden Backend-Endpunkten:

- `GET http://localhost:8000/health` - Health Check
- `GET http://localhost:8000/api/v1/positions` - Celestial Body Positions

### State Management

Die Anwendung nutzt **Angular Signals** für reaktives State Management:

```typescript
// UniverseService Signals
selectedBody()        // Signal<CelestialBody | null>
simulationTime()      // Signal<number>
celestialBodies()     // Signal<CelestialBody[]>
isLoading()          // Signal<boolean>
error()              // Signal<string | null>
```

### Three.js Integration

Die Three.js Render Loop läuft **außerhalb von Angular's Zone**, um Performance zu optimieren:

```typescript
// In UniverseComponent
this.ngZone.runOutsideAngular(() => {
  this.initializeThreeJS();
  this.startAnimationLoop();
});
```

## Troubleshooting

### Problem: "CORS Error"

**Lösung**: Stelle sicher, dass das Backend läuft und CORS korrekt konfiguriert ist.

Das Backend sollte `http://localhost:4200` in den allowed origins haben:

```python
# backend/app/main.py
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Problem: "Cannot find module 'three'"

**Lösung**:
```bash
npm install three @types/three --save
```

### Problem: Schwarzer Bildschirm, keine Planeten sichtbar

**Lösung**:
1. Öffne Browser DevTools (F12)
2. Prüfe Console auf Fehler
3. Prüfe Network Tab: Ist der API-Call zu `/api/v1/positions` erfolgreich (Status 200)?
4. Stelle sicher, dass das Backend läuft

### Problem: "Port 4200 is already in use"

**Lösung**:
```bash
# Anderen Port verwenden
ng serve --port 4201
```

## Production Build

### Build erstellen

```bash
npm run build:prod
```

Die Production-Files werden erstellt in: `dist/cosmos-os-frontend/`

### Mit Docker

Das Projekt enthält bereits ein `Dockerfile` und `nginx.conf`:

```bash
# Docker Image bauen
docker build -t cosmos-os-frontend .

# Container starten
docker run -p 80:80 cosmos-os-frontend
```

Oder mit Docker Compose (aus dem Root-Verzeichnis):

```bash
docker-compose up frontend
```

## Browser-Kompatibilität

Die Anwendung benötigt:
- **WebGL 2.0** Support
- **ES2022** JavaScript Features
- **Moderne Browser**:
  - Chrome/Edge 120+
  - Firefox 120+
  - Safari 17+

## Performance-Tipps

1. **Three.js läuft außerhalb der Angular Zone** - keine unnötigen Change Detection Zykles
2. **Logarithmische Skalierung** - verhindert massive Geometrien
3. **Proper Cleanup** - alle Three.js Ressourcen werden bei Component Destroy aufgeräumt
4. **OrbitControls Damping** - smoothe Kamera-Bewegungen

## Nächste Schritte

Nach erfolgreicher Installation:

1. Öffne `http://localhost:4200` im Browser
2. Du solltest eine schwarze 3D-Szene sehen
3. Verwende die Maus zum Navigieren:
   - **Linke Maustaste + Ziehen**: Rotieren
   - **Rechte Maustaste + Ziehen**: Schwenken
   - **Mausrad**: Zoom
4. Die Sonne und Planeten sollten sichtbar sein

## Support

Bei Problemen:
1. Prüfe die Browser Console auf Fehler
2. Prüfe die Network Tab auf API-Fehler
3. Stelle sicher, dass Backend läuft
4. Prüfe die `README.md` für weitere Informationen
