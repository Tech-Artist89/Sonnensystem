Dieses Dokument dient als zentrale Referenz für alle benötigten Datenquellen, Texturen und Software-Abhängigkeiten.1. Datenquellen & APIs (Wissenschaftliche Basis)Hier beziehst du die Fakten und Positionen her.QuelleInhaltZugriff / LinkNASA JPL HorizonsHochpräzise Echtzeit-Vektordaten (X,Y,Z) für alle Himmelskörper.JPL Horizons SystemNASA API PortalAllgemeine Daten, APOD (Astronomy Picture of the Day), Exoplaneten.api.nasa.govMinor Planet CenterDaten zu Asteroiden, Kometen und "Interstellar Visitors".MPC DatabaseGazetteer of Planetary NomenclatureOffizielle Namen von Kratern, Bergen und Regionen auf Planeten.USGS Nomenclature2. Visual Assets (Texturen & Modelle)Damit dein Sonnensystem nicht nur aus grauen Kugeln besteht.Planeten-Texturen (Diffuse, Bump, Night Maps):Solar System Scope Textures (Beste All-in-One Quelle, 2k/8k Auflösung).NASA Scientific Visualization Studio (Wissenschaftliche Karten, z.B. aktuelle Wolkenbilder der Erde).Hintergrund (Skybox):ESO Milky Way Panorama (Gigantische 360°-Aufnahmen der Milchstraße).3D-Modelle (für Raumsonden/Satelliten):NASA 3D Resources (Kostenlose .obj oder .gltf Modelle von Voyager, ISS, James-Webb etc.).3. Technische Abhängigkeiten (Tech Stack)Backend: Python & FastAPIErstelle eine requirements.txt mit folgendem Inhalt:Plaintextfastapi==0.109.0
uvicorn==0.27.0
skyfield==1.46          # Die wichtigste Library für Astronomie-Berechnungen
astropy==6.0            # Für komplexe physikalische Einheiten und Transformationen
sqlalchemy==2.0.25      # Datenbank-ORM für PostgreSQL
psycopg2-binary==2.9.9  # PostgreSQL Adapter
pydantic-settings==2.1.0 # Konfigurations-Management
requests==2.31.0        # Für externe API-Abfragen (NASA)
Frontend: Angular & Three.jsDeine package.json sollte diese Kern-Bibliotheken enthalten:JSON"dependencies": {
  "three": "^0.160.0",           // Die 3D Engine
  "gsap": "^3.12.0",             // Für butterweiche Kamera-Animationen (Übergänge)
  "lucide-angular": "^0.300.0",  // Schöne, minimalistische Icons für das HUD
  "@angular/animations": "^17.0.0"
},
"devDependencies": {
  "@types/three": "^0.160.0"    // TypeScript Definitionen für Three.js
}
4. Infrastruktur (Docker & Server)Da du selbst hostest, benötigst du auf deinem Server und Entwickler-PC:Docker & Docker Compose: Zur Kapselung der Services.PostgreSQL 15+: Als primäre Datenbank.Nginx: Als Reverse Proxy (um HTTPS via Let's Encrypt zu verwalten).Redis (Optional): Falls du die NASA-Daten für extrem schnellen Zugriff zwischenspeichern willst.5. Empfohlene Lern-Ressourcen für diesen StackThree.js Journey (Bruno Simon): Der Goldstandard, um zu lernen, wie man Planeten, Licht und Schatten realistisch rendert.Skyfield Documentation: rhodesmill.org/skyfield/ – Sehr gute Tutorials für Planetenpositionen.NASA SPICE Kernels: Verstehe, wie die NASA Flugbahnen speichert (für Fortgeschrittene).