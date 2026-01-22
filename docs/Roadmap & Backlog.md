Phase 1: Epic "Das Fundament" (Infrastructure)
Ziel: Die Umgebung steht, alle Container reden miteinander.

Task 1.1: docker-compose.yml erstellen (Services: api, db, frontend).

Task 1.2: FastAPI Grundgerüst mit health-Check und Skyfield-Initialisierung.

Task 1.3: PostgreSQL-Datenbank-Schema entwerfen und erste "Seed-Daten" (Basis-Infos zu den 8 Planeten) einpflegen.

Task 1.4: Angular-Projekt aufsetzen und Three.js-Canvas als Fullscreen-Komponente einbinden.

Phase 2: Epic "Die Daten-Quelle" (Backend Engine)
Ziel: Das Backend liefert präzise Echtzeit-Koordinaten.

Task 2.1: Service-Klasse in Python schreiben, die Planeten-Vektoren in das J2000-Koordinatensystem umrechnet.

Task 2.2: API-Endpoint /positions erstellen, der ein Array von Objekten liefert (Name, X, Y, Z).

Task 2.3: Implementierung eines einfachen Caching-Mechanismus (damit wir die NASA-Files nicht bei jedem Request neu parsen).

Phase 3: Epic "Deep Space Visualization" (Frontend Core)
Ziel: Wir sehen die Planeten im Browser.

Task 3.1: Three.js Scene-Setup: Schwarzer Hintergrund, Sternenfeld (Skybox) und die Sonne als Lichtquelle (PointLight) im Zentrum.

Task 3.2: "Planet-Factory" bauen: Eine Funktion, die basierend auf den Backend-Daten 3D-Kugeln generiert und mit Texturen (Bilder) belegt.

Task 3.3: Die Bewegungs-Logik: Die Kugeln müssen sich im 3D-Raum an die vom Backend gelieferten X, Y, Z Koordinaten bewegen.

Phase 4: Epic "Interaktion & UX" (The HUD)
Ziel: Der Nutzer kann das System steuern.

Task 4.1: Kamera-Steuerung (OrbitControls) implementieren (Zoom, Rotation).

Task 4.2: "Raycasting" hinzufügen: Wenn der User einen Planeten anklickt, wird dieser als "Selected" markiert.

Task 4.3: Angular-Sidebar (HUD): Anzeige der wissenschaftlichen Daten aus der PostgreSQL-Datenbank für den ausgewählten Planeten.