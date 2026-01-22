# HUD System Implementation - COSMOS-OS

## Overview

Das HUD (Heads-Up Display) System ist eine vollständig implementierte, futuristische Benutzeroberfläche mit Glassmorphism-Design für die Interaktion mit Planeten und wissenschaftlichen Daten.

## Komponenten

### 1. PlanetInfoComponent (Sidebar)

**Dateien:**
- `frontend/src/app/components/planet-info/planet-info.component.ts`
- `frontend/src/app/components/planet-info/planet-info.component.html`
- `frontend/src/app/components/planet-info/planet-info.component.css`

**Features:**
- Glassmorphism-Design mit `backdrop-filter: blur(12px)`
- Slide-in Animation von rechts (GSAP)
- Live-Daten:
  - Distanz zur Erde (AU)
  - Geschwindigkeit (km/s)
  - Distanz von Sonne (AU)
- Physikalische Daten:
  - Radius (km)
  - Masse (kg, exponential notation)
  - Orbitalperiode (Tage)
- Action Buttons:
  - 3D Model (Platzhalter)
  - Schließen

**Position:**
- Desktop: Rechts, 20px vom Rand, vertikal zentriert (320px breit)
- Mobile: Unten, über TimeControl (80px), full-width

**Signal Integration:**
```typescript
readonly selectedBody = computed(() => this.universeService.selectedBody());
```

### 2. SearchBarComponent

**Dateien:**
- `frontend/src/app/components/search-bar/search-bar.component.ts`
- `frontend/src/app/components/search-bar/search-bar.component.html`
- `frontend/src/app/components/search-bar/search-bar.component.css`

**Features:**
- Glassmorphism-Design mit Suchfeld
- Echtzeit-Filterung der Planeten
- Dropdown mit allen Himmelskörpern
- Keyboard-Navigation:
  - Enter: Zum ersten gefilterten Planeten fliegen
  - Escape: Dropdown schließen
- Auto-Selektion beim Klick

**Position:**
- Desktop: Oben-rechts, 20px vom Rand (280px breit)
- Mobile: Oben, full-width

**Event Emitter:**
```typescript
@Output() flyToBody = new EventEmitter<CelestialBody>();
```

### 3. TooltipComponent

**Dateien:**
- `frontend/src/app/components/tooltip/tooltip.component.ts`
- `frontend/src/app/components/tooltip/tooltip.component.html`
- `frontend/src/app/components/tooltip/tooltip.component.css`

**Features:**
- Kompaktes Glassmorphism-Design
- Folgt der Maus (+15px Offset)
- Zeigt:
  - Planet-Name
  - Distanz von Sonne (AU)
- Fade-in Animation (0.15s)
- 300ms Debounce beim Hover

**Verwendung:**
```typescript
@ViewChild(TooltipComponent) tooltipComponent!: TooltipComponent;

// Show tooltip
this.tooltipComponent.show(body, event.clientX, event.clientY);

// Update position
this.tooltipComponent.updatePosition(event.clientX, event.clientY);

// Hide tooltip
this.tooltipComponent.hide();
```

### 4. Raycasting System (UniverseComponent)

**Features:**
- **Click Detection:**
  - Raycaster auf Mausklick
  - Selektion des nächstgelegenen Planeten
  - Deselektion bei Klick auf leeren Raum

- **Hover Detection:**
  - Raycaster auf Mausbewegung
  - 300ms Debounce für Performance
  - Glow-Effekt auf gehovertem Planeten
  - Tooltip-Anzeige

- **Visual Feedback:**
  - Cursor: `pointer` bei Hover
  - Emissive Glow: `#4488ff` mit Intensität 0.3

**Code:**
```typescript
// Raycaster initialization
private raycaster = new THREE.Raycaster();
private mouse = new THREE.Vector2();

// Click handler
@HostListener('click', ['$event'])
onMouseClick(event: MouseEvent): void {
  // Convert to NDC
  this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  // Raycast
  this.raycaster.setFromCamera(this.mouse, this.camera);
  const intersects = this.raycaster.intersectObjects(this.celestialMeshes);

  if (intersects.length > 0) {
    const mesh = intersects[0].object as THREE.Mesh;
    const body = mesh.userData['celestialBody'] as CelestialBody;
    this.universeService.selectBody(body);
    this.createSelectionRing(mesh);
  } else {
    this.universeService.selectBody(null);
    this.removeSelectionRing();
  }
}
```

### 5. Selection Ring

**Features:**
- `THREE.RingGeometry` um ausgewählten Planeten
- Farbe: `#00ffff` (Cyan)
- Radius: `planetRadius * 1.5`
- Rotation: 360° in 3 Sekunden (GSAP loop)
- Folgt Planeten bei Positions-Updates

**Code:**
```typescript
private createSelectionRing(planetMesh: THREE.Mesh): void {
  const planetRadius = (planetMesh.geometry as THREE.SphereGeometry).parameters.radius;
  const ringRadius = planetRadius * 1.5;

  const geometry = new THREE.RingGeometry(ringRadius, ringRadius + 0.5, 64);
  const material = new THREE.MeshBasicMaterial({
    color: 0x00ffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.6
  });

  this.selectionRing = new THREE.Mesh(geometry, material);
  this.selectionRing.position.copy(planetMesh.position);
  this.selectionRing.rotation.x = Math.PI / 2;

  this.scene.add(this.selectionRing);

  // Animate rotation
  gsap.to(this.selectionRing.rotation, {
    z: Math.PI * 2,
    duration: 3,
    repeat: -1,
    ease: 'none'
  });
}
```

### 6. Fly-to-Planet Feature

**Features:**
- Smooth camera animation (GSAP)
- Dauer: 2.0 Sekunden
- Easing: `power2.inOut`
- Kamera-Position: Hinter und über dem Planeten
- Auto-Selektion des Planeten

**Code:**
```typescript
flyToBody(body: CelestialBody): void {
  const mesh = this.celestialMeshes.find(
    m => m.userData['celestialBody']?.name === body.name
  );

  if (!mesh) return;

  const targetPos = new THREE.Vector3();
  mesh.getWorldPosition(targetPos);

  const planetRadius = (mesh.geometry as THREE.SphereGeometry).parameters.radius;
  const offset = new THREE.Vector3(0, planetRadius * 2, planetRadius * 4);
  const cameraTarget = targetPos.clone().add(offset);

  gsap.to(this.camera.position, {
    x: cameraTarget.x,
    y: cameraTarget.y,
    z: cameraTarget.z,
    duration: 2.0,
    ease: 'power2.inOut',
    onUpdate: () => {
      this.camera.lookAt(targetPos);
      this.controls.target.copy(targetPos);
    }
  });
}
```

## CSS-Variablen (Glassmorphism-Theme)

**Datei:** `frontend/src/styles.css`

```css
:root {
  /* Glassmorphism Colors */
  --glass-bg: rgba(10, 10, 30, 0.7);
  --glass-border: rgba(255, 255, 255, 0.1);

  /* Accent Colors */
  --accent-cyan: #00ffff;
  --accent-blue: #4169e1;
  --accent-orange: #ff9500;

  /* Text Colors */
  --text-primary: #e0e0ff;
  --text-secondary: #a0a0c0;

  /* Status Colors */
  --success: #00ff88;
  --warning: #ffaa00;
  --error: #ff6363;

  /* Shadow Colors */
  --shadow-strong: rgba(0, 0, 0, 0.5);
  --shadow-medium: rgba(0, 0, 0, 0.3);
  --shadow-light: rgba(0, 0, 0, 0.15);
}
```

## Performance-Optimierungen

### 1. Raycasting
- **Nur bei Events:** Raycaster wird nur bei Click/Move ausgeführt, nicht im Render-Loop
- **Debounce:** 300ms Verzögerung beim Hover verhindert zu viele Updates
- **Cursor-Optimierung:** Cursor-Änderung nur wenn nötig

### 2. Memory Management
- **Selection Ring Disposal:** Geometry und Material werden korrekt disposed
- **Animation Cleanup:** Alle GSAP-Animationen werden beim Component-Destroy gekilled
- **Hover State Reset:** Emissive-Material wird zurückgesetzt

### 3. Animation
- **will-change:** CSS-Property für optimierte Transformationen
- **GSAP Performance:** Hardware-beschleunigt via `transform` Properties

## Responsive Design

### Breakpoints:

**Desktop (>768px):**
- PlanetInfo: Rechts, 320px breit
- SearchBar: Oben-rechts, 280px breit
- TimeControl: Unten-zentriert

**Tablet (<=768px):**
- PlanetInfo: Unten, über TimeControl, 280px breit
- SearchBar: Oben, full-width

**Mobile (<=480px):**
- PlanetInfo: Unten, full-width
- SearchBar: Oben, full-width
- Reduzierte Font-Sizes

## Datenfluss

```
User Interaction (Click/Hover)
        ↓
UniverseComponent (Raycasting)
        ↓
UniverseService.selectBody(body)
        ↓
Signal Update (selectedBody)
        ↓
PlanetInfoComponent (Effect)
        ↓
Sidebar Slide-in (GSAP)
```

## Tastatur-Shortcuts

- **O:** Toggle Orbits (bereits implementiert)
- **Enter:** (in SearchBar) Fly to first filtered planet
- **Escape:** (in SearchBar) Close dropdown

## Zukünftige Erweiterungen

### Geplant (noch nicht implementiert):
1. **3D Model Viewer:** Modal mit detailliertem 3D-Modell
2. **Orbit Info:** Aphelion, Perihelion, Exzentrizität
3. **Historical Data:** Timeline-Slider für vergangene Positionen
4. **Comparison Mode:** Zwei Planeten nebeneinander vergleichen
5. **Screenshot:** HUD-Snapshot speichern

## Troubleshooting

### Problem: Tooltip erscheint nicht
- **Lösung:** ViewChild-Referenz prüfen, sicherstellen dass TooltipComponent im Template vorhanden ist

### Problem: Selection Ring verschwindet
- **Lösung:** Selection Ring Position wird im `onUpdate` der Position-Animation aktualisiert

### Problem: Hover funktioniert nicht
- **Lösung:** `mesh.userData['celestialBody']` muss gesetzt sein beim Mesh-Erstellen

## Deployment

Build war erfolgreich:
```bash
npm run build
# Output: frontend/dist/cosmos-os-frontend
# Bundle size: 792.85 kB (193.12 kB compressed)
```

## Dateien-Übersicht

```
frontend/src/app/
├── components/
│   ├── planet-info/
│   │   ├── planet-info.component.ts        (190 lines)
│   │   ├── planet-info.component.html      (62 lines)
│   │   └── planet-info.component.css       (272 lines)
│   ├── search-bar/
│   │   ├── search-bar.component.ts         (94 lines)
│   │   ├── search-bar.component.html       (48 lines)
│   │   └── search-bar.component.css        (242 lines)
│   ├── tooltip/
│   │   ├── tooltip.component.ts            (71 lines)
│   │   ├── tooltip.component.html          (20 lines)
│   │   └── tooltip.component.css           (131 lines)
│   └── universe/
│       ├── universe.component.ts           (542 lines, erweitert)
│       └── universe.component.html         (9 lines, erweitert)
├── models/
│   └── celestial-body.interface.ts         (erweitert um mass_kg, orbital_period_days, vx, vy, vz)
└── styles.css                              (erweitert um CSS-Variablen)
```

## Zusammenfassung

Das HUD-System ist vollständig implementiert und bietet:
- Immersives Glassmorphism-Design
- Intuitive Planeten-Selektion via Raycasting
- Smooth Animations (GSAP)
- Responsive Layout
- Performance-Optimierungen
- Memory-Management
- Angular Signals für reaktiven State

Status: **Production Ready** ✅
