Projektname: COSMOS-OS (Open Source Solar System) Ziel: Eine interaktive, wissenschaftlich fundierte Echtzeit-Visualisierung des Sonnensystems.

1.1 Das "Scale"-Konzept
Im Weltraum sind die Distanzen so gigantisch, dass eine 1:1 Visualisierung langweilig wäre (man sähe nur schwarz).

Linearer Modus: Für wissenschaftliche Korrektheit (Planeten sind winzig).

Logarithmischer Modus: Distanzen werden gestaucht, damit alle Planeten gleichzeitig sichtbar sind.

Focus-Zoom: Wenn ein Planet angewählt wird, schaltet die Kamera auf den physikalischen Maßstab dieses Objekts um.

1.2 Daten-Infrastruktur
Primärquelle: NASA JPL Horizons (Vektordaten für Positionen).

Objekt-Klassen: Planeten, Zwergplaneten, Asteroiden (NEOs), interstellare Besucher.

Update-Intervall: * Frontend: 60 FPS (Interpolation der Bewegung).

Backend: Positions-Refresh alle 60 Sekunden (reicht für planetare Maßstäbe völlig aus).