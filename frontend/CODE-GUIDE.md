# COSMOS-OS Frontend - Code Guide & Patterns

Schnellreferenz für häufige Entwicklungsaufgaben und Code-Patterns.

## Inhaltsverzeichnis

1. [Neue Komponente erstellen](#neue-komponente-erstellen)
2. [Service erweitern](#service-erweitern)
3. [Signals verwenden](#signals-verwenden)
4. [API-Calls hinzufügen](#api-calls-hinzufügen)
5. [Three.js Objekte hinzufügen](#threejs-objekte-hinzufügen)
6. [State Management Patterns](#state-management-patterns)
7. [Performance Best Practices](#performance-best-practices)

---

## Neue Komponente erstellen

### Standalone Component Pattern

```typescript
import { Component } from '@angular/core';

@Component({
  selector: 'app-my-component',
  standalone: true,
  imports: [/* andere Components/Pipes/Directives */],
  template: `
    <div>My Component</div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class MyComponent {
  // Component logic
}
```

### Mit externen Dateien

```typescript
@Component({
  selector: 'app-my-component',
  standalone: true,
  templateUrl: './my-component.component.html',
  styleUrl: './my-component.component.css'
})
export class MyComponent { }
```

---

## Service erweitern

### Injectable Service mit Signals

```typescript
import { Injectable, signal, computed } from '@angular/core';

@Injectable({
  providedIn: 'root'  // Singleton
})
export class MyService {
  // Private writable signal
  private readonly _data = signal<MyData[]>([]);

  // Public readonly signal
  readonly data = this._data.asReadonly();

  // Computed signal
  readonly count = computed(() => this._data().length);

  // Methods to update state
  addItem(item: MyData): void {
    this._data.update(current => [...current, item]);
  }

  clearItems(): void {
    this._data.set([]);
  }
}
```

---

## Signals verwenden

### In Component

```typescript
import { Component, signal, computed, inject } from '@angular/core';
import { UniverseService } from '../../services/universe.service';

@Component({
  selector: 'app-planet-info',
  standalone: true,
  template: `
    <div>
      <h2>{{ selectedBody()?.name ?? 'No selection' }}</h2>
      <p>Total bodies: {{ bodyCount() }}</p>
    </div>
  `
})
export class PlanetInfoComponent {
  private readonly universeService = inject(UniverseService);

  // Direct access to service signals
  readonly selectedBody = this.universeService.selectedBody;
  readonly bodyCount = this.universeService.bodyCount;

  // Local component signal
  readonly isExpanded = signal(false);

  toggleExpanded(): void {
    this.isExpanded.update(v => !v);
  }
}
```

### Signal Update Patterns

```typescript
// SET - Komplett ersetzen
mySignal.set(newValue);

// UPDATE - Basierend auf aktuellem Wert
mySignal.update(current => current + 1);
mySignal.update(arr => [...arr, newItem]);

// Computed - Abgeleiteter Wert
readonly total = computed(() => {
  return this.price() * this.quantity();
});
```

---

## API-Calls hinzufügen

### In ApiService

```typescript
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8000/api/v1';

  // GET Request
  getData(): Observable<MyData[]> {
    return this.http.get<{ data: MyData[] }>(`${this.baseUrl}/endpoint`).pipe(
      map(response => response.data)
    );
  }

  // POST Request
  createData(payload: MyData): Observable<MyData> {
    return this.http.post<MyData>(`${this.baseUrl}/endpoint`, payload);
  }

  // PUT Request
  updateData(id: string, payload: Partial<MyData>): Observable<MyData> {
    return this.http.put<MyData>(`${this.baseUrl}/endpoint/${id}`, payload);
  }

  // DELETE Request
  deleteData(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/endpoint/${id}`);
  }
}
```

### In Component/Service (Observable → Signal)

```typescript
// In Service
async loadData(): Promise<void> {
  this.isLoading.set(true);
  this.error.set(null);

  try {
    const data = await new Promise<MyData[]>((resolve, reject) => {
      this.apiService.getData().subscribe({
        next: (result) => resolve(result),
        error: (err) => reject(err)
      });
    });

    this._data.set(data);
  } catch (err) {
    this.error.set(err instanceof Error ? err.message : 'Unknown error');
  } finally {
    this.isLoading.set(false);
  }
}
```

### Alternative: toSignal (Angular 20+)

```typescript
import { toSignal } from '@angular/core/rxjs-interop';

@Component({...})
export class MyComponent {
  private readonly apiService = inject(ApiService);

  // Observable → Signal (automatisch subscribed/unsubscribed)
  readonly data = toSignal(this.apiService.getData(), {
    initialValue: []
  });
}
```

---

## Three.js Objekte hinzufügen

### Neues 3D-Objekt in Scene

```typescript
private addCustomObject(position: THREE.Vector3): THREE.Mesh {
  // 1. Geometry erstellen
  const geometry = new THREE.SphereGeometry(10, 32, 32);

  // 2. Material erstellen
  const material = new THREE.MeshStandardMaterial({
    color: 0xff0000,
    roughness: 0.5,
    metalness: 0.5
  });

  // 3. Mesh erstellen
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);

  // 4. User data für Raycasting/Interaktion
  mesh.userData = { type: 'custom', id: 'my-object' };

  // 5. Zu Scene hinzufügen
  this.scene.add(mesh);

  // 6. Referenz speichern für Cleanup
  this.customMeshes.push(mesh);

  return mesh;
}
```

### Licht hinzufügen

```typescript
private addLighting(): void {
  // Point Light (z.B. Sonne)
  const pointLight = new THREE.PointLight(0xFFFFFF, 1, 1000);
  pointLight.position.set(0, 0, 0);
  this.scene.add(pointLight);

  // Ambient Light (globale Aufhellung)
  const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
  this.scene.add(ambientLight);

  // Directional Light (z.B. Sonnenlicht)
  const dirLight = new THREE.DirectionalLight(0xFFFFFF, 0.8);
  dirLight.position.set(100, 100, 50);
  this.scene.add(dirLight);
}
```

### Cleanup Pattern

```typescript
ngOnDestroy(): void {
  // Alle Meshes aufräumen
  this.customMeshes.forEach(mesh => {
    // Geometry dispose
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }

    // Material dispose (kann Array sein)
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(mat => mat.dispose());
      } else {
        mesh.material.dispose();
      }
    }

    // Aus Scene entfernen
    this.scene.remove(mesh);
  });

  this.customMeshes = [];
}
```

---

## State Management Patterns

### Pattern 1: Service als Single Source of Truth

```typescript
// universe.service.ts
@Injectable({ providedIn: 'root' })
export class UniverseService {
  private readonly _selectedBody = signal<CelestialBody | null>(null);
  readonly selectedBody = this._selectedBody.asReadonly();

  selectBody(body: CelestialBody | null): void {
    this._selectedBody.set(body);
  }
}

// component-a.component.ts
@Component({...})
export class ComponentA {
  private readonly universeService = inject(UniverseService);

  onPlanetClick(body: CelestialBody): void {
    this.universeService.selectBody(body);
  }
}

// component-b.component.ts
@Component({
  template: `<div>{{ selectedBody()?.name }}</div>`
})
export class ComponentB {
  readonly selectedBody = inject(UniverseService).selectedBody;
}
```

### Pattern 2: Computed Values für derived State

```typescript
@Injectable({ providedIn: 'root' })
export class UniverseService {
  readonly bodies = signal<CelestialBody[]>([]);
  readonly selectedBodyName = signal<string | null>(null);

  // Computed: Findet selected body anhand des Namens
  readonly selectedBody = computed(() => {
    const name = this.selectedBodyName();
    if (!name) return null;
    return this.bodies().find(b => b.name === name) ?? null;
  });

  // Computed: Filtert Planeten (keine Sonne)
  readonly planets = computed(() => {
    return this.bodies().filter(b => b.name !== 'Sun');
  });
}
```

### Pattern 3: Effect für Side Effects

```typescript
import { effect } from '@angular/core';

@Component({...})
export class MyComponent {
  private readonly selectedBody = inject(UniverseService).selectedBody;

  constructor() {
    // Effect läuft automatisch wenn selectedBody sich ändert
    effect(() => {
      const body = this.selectedBody();
      if (body) {
        console.log('Selected body changed:', body.name);
        this.loadDetailsForBody(body);
      }
    });
  }

  private loadDetailsForBody(body: CelestialBody): void {
    // API call, etc.
  }
}
```

---

## Performance Best Practices

### 1. Three.js außerhalb Angular Zone

```typescript
@Component({...})
export class UniverseComponent {
  private readonly ngZone = inject(NgZone);

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.startRenderLoop();
    });
  }

  private startRenderLoop(): void {
    const animate = () => {
      requestAnimationFrame(animate);
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }
}
```

### 2. OnPush Change Detection (für zukünftige UI-Components)

```typescript
import { ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-planet-info',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,  // Performance-Optimierung
  template: `...`
})
export class PlanetInfoComponent {
  // Signals funktionieren perfekt mit OnPush
  readonly selectedBody = inject(UniverseService).selectedBody;
}
```

### 3. TrackBy für ngFor

```typescript
@Component({
  template: `
    <div *ngFor="let body of bodies(); trackBy: trackByName">
      {{ body.name }}
    </div>
  `
})
export class MyComponent {
  trackByName(index: number, body: CelestialBody): string {
    return body.name;
  }
}
```

### 4. Lazy Loading für große Components

```typescript
// In Routes (zukünftig)
const routes: Routes = [
  {
    path: 'settings',
    loadComponent: () => import('./settings/settings.component').then(m => m.SettingsComponent)
  }
];
```

---

## Debugging-Tipps

### Signal-Werte in Console loggen

```typescript
import { effect } from '@angular/core';

constructor() {
  // Loggt jeden Signal-Change
  effect(() => {
    console.log('Bodies:', this.celestialBodies());
  });
}
```

### Three.js Scene debuggen

```typescript
// In Browser Console
window.debugScene = this.scene;  // Scene global verfügbar machen

// Dann in Console:
debugScene.children  // Alle Objekte in Scene
debugScene.traverse(obj => console.log(obj))  // Alle Objekte rekursiv
```

### Performance Monitoring

```typescript
private startRenderLoop(): void {
  let lastTime = performance.now();
  let frameCount = 0;

  const animate = () => {
    requestAnimationFrame(animate);

    // FPS berechnen
    const currentTime = performance.now();
    frameCount++;
    if (currentTime >= lastTime + 1000) {
      console.log('FPS:', frameCount);
      frameCount = 0;
      lastTime = currentTime;
    }

    this.renderer.render(this.scene, this.camera);
  };
  animate();
}
```

---

## Häufige Fehler vermeiden

### ❌ Signal im Template mutuieren

```typescript
// FALSCH
{{ selectedBody().name = 'New Name' }}

// RICHTIG
// In Component:
updateBodyName(newName: string): void {
  const body = this.selectedBody();
  if (body) {
    this.universeService.updateBody({ ...body, name: newName });
  }
}
```

### ❌ Memory Leaks durch fehlende Cleanup

```typescript
// FALSCH
ngOnDestroy(): void {
  // Nichts tun
}

// RICHTIG
ngOnDestroy(): void {
  // Animation stoppen
  if (this.animationId) {
    cancelAnimationFrame(this.animationId);
  }

  // Three.js Ressourcen freigeben
  this.meshes.forEach(mesh => {
    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  this.renderer.dispose();
  this.controls.dispose();
}
```

### ❌ Zone.js durch Three.js belasten

```typescript
// FALSCH (triggert Change Detection bei jedem Frame)
private startRenderLoop(): void {
  const animate = () => {
    requestAnimationFrame(animate);
    this.renderer.render(this.scene, this.camera);
  };
  animate();
}

// RICHTIG
ngAfterViewInit(): void {
  this.ngZone.runOutsideAngular(() => {
    this.startRenderLoop();
  });
}
```

---

## Nützliche VS Code Snippets

Erstelle `.vscode/cosmos.code-snippets` im Projekt-Root:

```json
{
  "Angular Signal": {
    "prefix": "sig",
    "body": [
      "readonly ${1:name} = signal<${2:type}>(${3:initialValue});"
    ]
  },
  "Computed Signal": {
    "prefix": "comp",
    "body": [
      "readonly ${1:name} = computed(() => ${2:computation});"
    ]
  },
  "Injectable Service": {
    "prefix": "service",
    "body": [
      "import { Injectable } from '@angular/core';",
      "",
      "@Injectable({ providedIn: 'root' })",
      "export class ${1:Name}Service {",
      "  $0",
      "}"
    ]
  }
}
```

---

Diese Patterns decken 90% der täglichen Entwicklungsaufgaben ab. Für spezifische Fragen siehe:
- `ARCHITECTURE.md` - Architektur-Entscheidungen
- `README.md` - Projekt-Übersicht
- `INSTALLATION.md` - Setup & Troubleshooting
