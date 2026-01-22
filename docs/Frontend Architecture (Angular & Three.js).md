Fokus: High-Performance Rendering und State Management.

3.1 Komponenten-Struktur
UniverseComponent: Die Root-Komponente, die den Canvas hält.

PlanetComponent: Ein generisches Template für 3D-Körper (Mesh, Geometrie, Material).

HUDComponent: Das 2D-Overlay für UI-Elemente (Angular Material).

3.2 State Management (Signals)
Wir nutzen Angular Signals, um den globalen Zustand zu halten:

selectedBody: Das aktuell fokussierte Objekt.

simulationTime: Die aktuelle Zeit der Simulation (erlaubt "Zeitvorspulen").

viewMode: 'realistic' | 'schematic'.

3.3 Three.js Rendering-Pipeline
Scene-Setup: Schwarzer Hintergrund mit Sternen-Skybox.

Beleuchtung: Ein PointLight im Zentrum (Sonne), das Schatten auf Planeten wirft.

Orbit Controls: Erlaubt dem User das Rotieren und Zoomen.