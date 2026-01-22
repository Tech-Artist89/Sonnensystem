# COSMOS-OS Frontend - Architektur-Dokumentation

## Übersicht

Das COSMOS-OS Frontend ist eine Angular 20+ Single-Page-Application, die Three.js für 3D-Rendering verwendet. Die Architektur folgt Angular Best Practices und ist für Performance, Skalierbarkeit und zukünftige Erweiterungen optimiert.

## Kern-Architektur-Prinzipien

### 1. Standalone Components (No NgModules)

**Entscheidung**: Verwendung von Angular's Standalone Component API statt klassischer NgModules.

**Gründe**:
- ✅ Reduktion von Boilerplate-Code
- ✅ Besseres Tree-Shaking (kleinere Bundle-Größen)
- ✅ Einfacheres Dependency Management
- ✅ Zukunftssicher (Angular's empfohlener Ansatz ab v20)

**Implementierung**:
```typescript
@Component({
  selector: 'app-universe',
  standalone: true,
  imports: [],  // Direct imports statt Module declarations
  // ...
})
export class UniverseComponent { }
```

### 2. Angular Signals für State Management

**Entscheidung**: Verwendung von Angular Signals statt traditionellem RxJS-basiertem State.

**Gründe**:
- ✅ Fine-grained reactivity (nur betroffene Components re-rendern)
- ✅ Einfachere API als BehaviorSubject/Observable Patterns
- ✅ Bessere Performance durch granulare Change Detection
- ✅ Native Integration mit Angular's Rendering-System

**State Design (UniverseService)**:
```typescript
// Primitive Signals
readonly selectedBody = signal<CelestialBody | null>(null);
readonly simulationTime = signal<number>(Date.now());
readonly celestialBodies = signal<CelestialBody[]>([]);

// Computed Signals (derived state)
readonly bodyCount = computed(() => this.celestialBodies().length);
readonly hasSelection = computed(() => this.selectedBody() !== null);
```

**Wann Signals, wann RxJS?**
- **Signals**: Synchrone State-Updates, UI-State, Computed Values
- **RxJS**: Asynchrone Operationen (HTTP), Event Streams, komplexe Transformationen

### 3. Zone-Unaware Three.js Integration

**Entscheidung**: Three.js Render Loop läuft **außerhalb** von Angular's Zone.

**Problem**:
Three.js requestAnimationFrame läuft bei 60fps. Jeder Frame würde Angular's Change Detection triggern, was zu massiven Performance-Problemen führt.

**Lösung**:
```typescript
ngAfterViewInit(): void {
  this.ngZone.runOutsideAngular(() => {
    this.initializeThreeJS();
    this.startAnimationLoop();  // 60fps ohne Change Detection
  });
}
```

**Vorteile**:
- ✅ 60fps ohne Performance-Einbußen
- ✅ Three.js State unabhängig von Angular's Rendering
- ✅ Angular Change Detection nur bei echten State-Änderungen

**Trade-off**:
- ⚠️ Wenn Three.js State in Templates verwendet wird, muss manuell `ChangeDetectorRef.detectChanges()` aufgerufen werden (im MVP nicht notwendig)

### 4. Service-basierte Architektur

**Zwei Hauptservices**:

#### ApiService
**Verantwortlichkeit**: HTTP-Kommunikation mit Backend

```typescript
@Injectable({ providedIn: 'root' })
export class ApiService {
  getCelestialPositions(): Observable<CelestialBody[]>
  healthCheck(): Observable<HealthStatus>
}
```

**Design-Entscheidungen**:
- Verwendet `provideHttpClient(withFetch())` (moderne Fetch API statt XMLHttpRequest)
- Returniert Observables (async by nature)
- Zentrale Error-Handling-Logik (in Zukunft)

#### UniverseService
**Verantwortlichkeit**: Three.js Scene Management + State

```typescript
@Injectable({ providedIn: 'root' })
export class UniverseService {
  // Signals (State)
  readonly selectedBody = signal<CelestialBody | null>(null);
  readonly celestialBodies = signal<CelestialBody[]>([]);

  // Three.js Management
  initializeScene(canvas: HTMLCanvasElement): SceneSetup
  loadCelestialBodies(): Promise<void>
  dispose(): void
}
```

**Design-Entscheidungen**:
- **Singleton** (providedIn: 'root') - eine Scene-Instanz für die gesamte App
- **Lazy Initialization** - Scene wird erst erstellt, wenn Component sie braucht
- **Proper Cleanup** - `dispose()` räumt Three.js Ressourcen auf

### 5. Component-Struktur

**UniverseComponent**:
- **Fullscreen Canvas** - kein UI-Overhead
- **Lifecycle-Management**: `ngAfterViewInit` für Three.js Init, `ngOnDestroy` für Cleanup
- **ViewChild für Canvas-Referenz**: `@ViewChild('canvas')`

**Separation of Concerns**:
```
UniverseComponent (View Layer)
    ↓
UniverseService (State + Three.js Logic)
    ↓
ApiService (Data Layer)
```

## Skalierungs-Strategie

### Logarithmische Radius-Skalierung

**Problem**:
- Sonne: Radius 696.000 km
- Merkur: Radius 2.439 km
- Verhältnis: ~285:1

Ohne Skalierung wäre Merkur praktisch unsichtbar.

**Lösung**:
```typescript
private calculateScaledRadius(radiusKm: number): number {
  const logRadius = Math.log10(radiusKm);
  return logRadius * RADIUS_SCALE_FACTOR * 10;
}
```

**Effekt**:
- Sonne: log10(696000) ≈ 5.84 → ~58.4 units
- Merkur: log10(2439) ≈ 3.39 → ~33.9 units
- Verhältnis: ~1.7:1 (visuell ausgewogen)

### Distanz-Skalierung

**Strategie**: Linear mit Faktor 1:1.000.000

```typescript
const DISTANCE_SCALE = 1 / 1_000_000;

mesh.position.set(
  body.x * DISTANCE_SCALE,  // Million km → Three.js units
  body.y * DISTANCE_SCALE,
  body.z * DISTANCE_SCALE
);
```

**Beispiel**:
- Mars Distanz: 227.9 Mio km → 227.9 Three.js units
- Neptune Distanz: 4495 Mio km → 4495 Three.js units

## Memory Management & Performance

### 1. Proper Cleanup Pattern

**Problem**: Three.js Objekte werden nicht automatisch durch Garbage Collector freigegeben.

**Lösung**:
```typescript
ngOnDestroy(): void {
  // Cancel animation loop
  cancelAnimationFrame(this.animationFrameId);

  // Dispose geometries and materials
  this.celestialMeshes.forEach(mesh => {
    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  // Dispose renderer and controls
  this.controls.dispose();
  this.renderer.dispose();
}
```

### 2. Optimized Change Detection

**Strategie**:
- Three.js Loop läuft außerhalb Angular's Zone
- Services nutzen Signals (granular updates)
- Zukünftige UI-Components werden OnPush Strategy verwenden

**Geplant für HUD**:
```typescript
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  // ...
})
export class PlanetInfoPanelComponent {
  readonly selectedBody = inject(UniverseService).selectedBody;
}
```

## Zukünftige Erweiterungen

### 1. HUD/UI Layer (Phase 2)

**Architektur**:
```
UniverseComponent (Fullscreen Canvas)
    + HudOverlayComponent (Absolute Positioned)
        ├── PlanetInfoPanel
        ├── TimeControlSlider
        └── NavigationMenu
```

**State Sharing**:
```typescript
// Components subscriben zu Signals
readonly selectedBody = inject(UniverseService).selectedBody;

// Template updates automatisch
{{ selectedBody()?.name }}
```

### 2. Raycasting für Planet-Selektion

**Implementierung**:
```typescript
private setupRaycasting(): void {
  this.renderer.domElement.addEventListener('click', (event) => {
    const raycaster = new THREE.Raycaster();
    const mouse = this.getNormalizedMouseCoordinates(event);

    raycaster.setFromCamera(mouse, this.camera);
    const intersects = raycaster.intersectObjects(this.celestialMeshes);

    if (intersects.length > 0) {
      const selectedBody = intersects[0].object.userData.celestialBody;
      this.universeService.selectBody(selectedBody);
    }
  });
}
```

### 3. Time-Travel Slider

**State Management**:
```typescript
// Service
readonly simulationTime = signal<number>(Date.now());
readonly timeSpeed = signal<number>(1); // 1x, 10x, 100x, etc.

// Component
onTimeChange(timestamp: number): void {
  this.universeService.setSimulationTime(timestamp);
  this.loadPositionsForTime(timestamp); // API-Call
}
```

### 4. Orbit-Visualisierung

**Three.js Implementation**:
```typescript
private createOrbitLine(planet: CelestialBody): THREE.Line {
  const points = this.calculateOrbitPoints(planet.semiMajorAxis);
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: planet.color,
    opacity: 0.3
  });
  return new THREE.Line(geometry, material);
}
```

## Dependency Management

### Core Dependencies

```json
{
  "three": "^0.160.0",           // 3D Engine
  "@types/three": "^0.160.0",    // TypeScript Definitions
  "gsap": "^3.12.0",             // Future: Animations
  "lucide-angular": "^0.469.0"   // Future: Icons für HUD
}
```

**Warum diese Versionen?**
- **Three.js 0.160**: Stabile Version mit guter TypeScript-Unterstützung
- **GSAP 3.12**: Industry-Standard für Web-Animationen, bereits inkludiert für zukünftige Kamera-Animationen
- **Lucide**: Modern, tree-shakeable Icon-Library (Alternative zu FontAwesome)

## TypeScript Configuration

### Strict Mode aktiviert

```json
{
  "strict": true,
  "noImplicitReturns": true,
  "noFallthroughCasesInSwitch": true,
  "strictTemplates": true
}
```

**Vorteile**:
- ✅ Frühe Fehler-Erkennung zur Compile-Time
- ✅ Bessere IDE-Unterstützung (Autocomplete, Refactoring)
- ✅ Selbst-dokumentierender Code

## Testing-Strategie (Vorbereitet)

### Unit Tests
- Services isoliert testen
- Mocked HttpClient für ApiService
- Three.js Scene-Logik testbar durch Service-Abstraktion

### Integration Tests
- Component + Service Integration
- Mocked Backend-Responses

### E2E Tests (Zukünftig)
- Cypress oder Playwright
- Visual Regression Testing für 3D-Szene

## Performance-Metriken (Ziel)

- **Initial Bundle Size**: < 2MB (gzipped)
- **FPS**: 60fps konstant bei 8 Planeten
- **Time to Interactive**: < 3s
- **API Response Time**: < 100ms

## Zusammenfassung

Die Architektur ist optimiert für:
1. **Performance**: Zone-unaware Three.js, Signals, logarithmische Skalierung
2. **Maintainability**: Klare Separation of Concerns, TypeScript Strict Mode
3. **Scalability**: Service-basiert, Signal-driven State, modulare Components
4. **Future-proof**: Standalone Components, moderne Angular Features, Plugin-ready

Die Architektur erlaubt es, zukünftige Features (HUD, Time-Travel, Raycasting) ohne großes Refactoring hinzuzufügen.
