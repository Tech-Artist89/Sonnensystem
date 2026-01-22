# COSMOS-OS Frontend

Angular 20+ Frontend für die COSMOS-OS Sonnensystem-Visualisierung.

## Technologie-Stack

- **Angular 20+** - Standalone Components (keine NgModules)
- **TypeScript 5.7** - Strict Mode aktiviert
- **Three.js 0.160** - 3D-Rendering
- **RxJS 7.8** - Reactive Programming
- **Angular Signals** - State Management
- **GSAP 3.12** - Animationen (für zukünftige Features)
- **Lucide Angular** - Icon-System

## Architektur

### Komponenten
- `UniverseComponent` - Fullscreen Three.js Canvas mit 3D-Szene

### Services
- `ApiService` - HTTP-Kommunikation mit Backend
- `UniverseService` - Three.js State Management mit Signals

### Models
- `CelestialBody` - Interface für Himmelskörper-Daten

## Installation & Start

```bash
# Dependencies installieren
npm install

# Development Server starten (Port 4200)
npm start

# Production Build erstellen
npm run build:prod
```

## API-Integration

Das Frontend kommuniziert mit dem Backend über:
- **API Endpoint**: `http://localhost:8000/api/v1/positions`
- **Format**: JSON mit celestial body positions

## Skalierung

- **Distanzen**: 1:1.000.000 (1 Million km = 1 Three.js Unit)
- **Radien**: Logarithmische Skalierung für Sichtbarkeit aller Planeten

## Steuerung

- **Linke Maustaste + Ziehen**: Kamera rotieren
- **Rechte Maustaste + Ziehen**: Kamera schwenken
- **Mausrad**: Zoom

## Features (MVP)

- ✅ Schwarzer Hintergrund
- ✅ Sonne mit PointLight
- ✅ 4-8 Planeten als farbige Kugeln
- ✅ OrbitControls für Kamera
- ✅ API-Integration
- ✅ Logarithmische Größen-Skalierung

## Zukünftige Features

- 🔄 HUD mit Planeten-Informationen
- 🔄 Texturen für Planeten
- 🔄 Zeitsteuerung (Time-Travel Slider)
- 🔄 Raycasting für Planeten-Selektion
- 🔄 Orbit-Visualisierung
- 🔄 Animations-System

## Projekt-Struktur

```
frontend/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   └── universe/         # 3D-Szene Komponente
│   │   ├── services/
│   │   │   ├── api.service.ts    # HTTP-Client
│   │   │   └── universe.service.ts  # Three.js State
│   │   ├── models/
│   │   │   └── celestial-body.interface.ts
│   │   ├── app.component.ts      # Root Component
│   │   └── app.config.ts         # App Configuration
│   ├── main.ts                   # Bootstrap
│   ├── index.html
│   └── styles.css
├── angular.json
├── package.json
└── tsconfig.json
```

## Performance

- Three.js Render Loop läuft **außerhalb von Angular's Zone** (keine unnötigen Change Detection Zyklen)
- OnPush Change Detection Strategy (vorbereitet für zukünftige UI-Komponenten)
- Proper Cleanup bei Component Destroy (keine Memory Leaks)

## Browser-Kompatibilität

- Chrome/Edge 120+
- Firefox 120+
- Safari 17+

Alle modernen Browser mit WebGL 2.0 Support.
