# COSMOS-OS Asset-Inventar

## Verfügbare Assets im `frontend/public/` Ordner

### Planeten-Texturen (`Images and Textures/`)

**Hauptplaneten:**
- ✅ **Venus** - `Venus/Venus.jpg` + `.tif`
- ✅ **Earth** - `Earth (A)/Earth (A).jpg` + `.tif` und `Earth (B)/Earth (B).jpg` + `.tif`
- ✅ **Mars** - `Mars/Mars.jpg` + `.tif`
- ✅ **Jupiter** - `Jupiter/Jupiter.jpg` + `.tif`
- ✅ **Saturn** - `Saturn/Saturn.jpg` + `.tif`
- ✅ **Neptune** - `Neptune/Neptune.jpg` + `.tif`
- ✅ **Pluto** - `Pluto/Pluto.jpg` + `.tif`
- ❌ **Mercury** - Keine Textur vorhanden
- ❌ **Sun** - Keine Textur vorhanden
- ⚠️ **Uranus** - Keine direkte Textur (nur Monde)

**Monde:**
- **Erdmond:** `Moon/Moon.jpg` + `.tif`
- **Jupiter-Monde:** Io (A+B), Europa, Ganymede, Callisto
- **Saturn-Monde:** Titan, Enceladus, Mimas, Rhea, Dione, Tethys, Iapetus
- **Uranus-Monde:** Miranda, Ariel, Umbriel, Titania, Oberon
- **Neptun-Monde:** Triton
- **Pluto-Monde:** Charon
- **Mars-Monde:** Phobos, Deimos

**Spezial-Texturen:**
- Mars Cambridge Bay (Oberflächendetail)
- Diverse Mond-Krater und Oberflächendetails
- Hipparcos Star Map (für Hintergrund-Skybox)

### 3D-Modelle (`3D Models/`)

**Raumfahrzeuge & Satelliten (200+ Modelle):**
- Apollo Lunar Module
- ISS (International Space Station)
- Cassini-Huygens
- Voyager 1 & 2
- Hubble Space Telescope
- James Webb Space Telescope
- Mars Rover (diverse)
- SpaceX Dragon
- Space Shuttle
- Astronauten & Anzüge
- Satelliten (Aqua, Aura, CloudSat, etc.)

Alle Modelle verfügbar als `.glb` (GLTF Binary) + `.png` Thumbnails.

### 3D-Druck-Modelle (`3D Printing/`)

STL-Dateien für 3D-Druck von Raumfahrzeugen und Objekten.

---

## Textur-Pfade für Frontend-Integration

```typescript
const PLANET_TEXTURES = {
  venus: '/Images and Textures/Venus/Venus.jpg',
  earth: '/Images and Textures/Earth (A)/Earth (A).jpg',
  mars: '/Images and Textures/Mars/Mars.jpg',
  jupiter: '/Images and Textures/Jupiter/Jupiter.jpg',
  saturn: '/Images and Textures/Saturn/Saturn.jpg',
  neptune: '/Images and Textures/Neptune/Neptune.jpg',
  pluto: '/Images and Textures/Pluto/Pluto.jpg',
  moon: '/Images and Textures/Moon/Moon.jpg',

  // Fallback für fehlende Texturen:
  mercury: null,  // Verwende Farbe #8C7853
  uranus: null,   // Verwende Farbe #4FD0E0
  sun: null       // Verwende Farbe #FFFF00 + Emissive Material
};
```

## Star Map für Hintergrund
```typescript
const SKYBOX_TEXTURE = '/Images and Textures/Hipparcos Star Map/Hipparcos Star Map.jpg';
```

---

## Nächste Schritte

1. UniverseComponent aktualisieren: Texturen laden statt nur Farben
2. TextureLoader implementieren für JPG/TIF-Dateien
3. Hipparcos Star Map als Skybox-Hintergrund verwenden
4. Fehlende Texturen (Mercury, Uranus, Sun) mit Farben fallback
