# COSMOS-OS Backend - Erweiterte Daten (Punkt 3)

## Implementierungsstatus: ABGESCHLOSSEN

### Übersicht
Die COSMOS-OS Backend API wurde erfolgreich um zusätzliche wissenschaftliche Daten erweitert:
- Geschwindigkeitsvektoren (vx, vy, vz in km/s)
- Geschwindigkeits-Magnitude (|v| in km/s)
- Distanz zur Sonne (AU)
- Distanz zur Erde (AU)
- Optional: Visuelle Helligkeit (magnitude)

---

## 1. Modell-Erweiterungen

**Datei:** `backend/app/models/celestial.py`

### Neue Felder in CelestialBodyPosition

```python
class CelestialBodyPosition(BaseModel):
    # Bestehende Felder
    name: str
    x: float  # Million km
    y: float  # Million km
    z: float  # Million km
    radius_km: float
    color: str

    # NEU: Geschwindigkeitsvektoren (km/s)
    vx: float = 0.0
    vy: float = 0.0
    vz: float = 0.0

    # NEU: Abgeleitete Metriken
    velocity_magnitude_kms: float = 0.0  # |v| in km/s
    distance_from_sun_au: float = 0.0    # Distanz zur Sonne (AU)
    distance_from_earth_au: float = 0.0  # Distanz zur Erde (AU)

    # NEU: Optional - Helligkeit
    visual_magnitude: Optional[float] = None
```

**Einheiten:**
- Geschwindigkeitskomponenten: km/s (Kilometer pro Sekunde)
- Distanzen: AU (Astronomical Units)
- Positionen: Mkm (Million Kilometer) - unverändert

**Standard-Werte:**
- Alle neuen Felder haben Default-Werte (0.0 oder None)
- Gewährleistet Rückwärtskompatibilität mit bestehenden Clients

---

## 2. Berechnungslogik

**Datei:** `backend/app/services/astronomical_service.py`

### 2.1 Erweiterte Skyfield-Berechnung

Die Methode `_compute_skyfield_positions` wurde vollständig überarbeitet:

```python
def _compute_skyfield_positions(self, timestamp: float) -> List[CelestialBodyPosition]:
    """
    Compute positions with velocities and distances using Skyfield.
    """
    # Konstanten
    AU_TO_MKM = 149.597871        # 1 AU = 149.597871 Million km
    AU_TO_KM = 149597870.7        # 1 AU = 149,597,870.7 km
    DAYS_TO_SECONDS = 86400.0     # 1 Tag = 86,400 Sekunden

    # SCHRITT 1: Earth-Position berechnen (für distance_from_earth)
    earth_position_au = self.ephemeris['earth barycenter'].at(t).position.au

    # SCHRITT 2: Alle Körper verarbeiten
    for body_name in self.SKYFIELD_BODIES:
        position_obj = body.at(t)

        # Position in AU
        x_au, y_au, z_au = position_obj.position.au

        # Geschwindigkeit in AU/Tag
        vx_au_per_day, vy_au_per_day, vz_au_per_day = position_obj.velocity.au_per_d

        # Konvertierung: AU/Tag -> km/s
        vx_kms = (vx_au_per_day * AU_TO_KM) / DAYS_TO_SECONDS
        vy_kms = (vy_au_per_day * AU_TO_KM) / DAYS_TO_SECONDS
        vz_kms = (vz_au_per_day * AU_TO_KM) / DAYS_TO_SECONDS

        # Geschwindigkeits-Magnitude: |v| = sqrt(vx² + vy² + vz²)
        velocity_magnitude = math.sqrt(vx_kms**2 + vy_kms**2 + vz_kms**2)

        # Distanz zur Sonne: |r| = sqrt(x² + y² + z²)
        distance_from_sun = math.sqrt(x_au**2 + y_au**2 + z_au**2)

        # Distanz zur Erde: |r_earth - r_body|
        if body_name == "earth":
            distance_from_earth = 0.0
        else:
            dx = x_au - earth_position_au[0]
            dy = y_au - earth_position_au[1]
            dz = z_au - earth_position_au[2]
            distance_from_earth = math.sqrt(dx**2 + dy**2 + dz**2)
```

**Wichtige Implementierungs-Details:**

1. **Earth-Position zuerst berechnen:**
   - Earth-Position wird VOR allen anderen Berechnungen ermittelt
   - Notwendig für distance_from_earth aller anderen Körper

2. **Einheiten-Konvertierung:**
   - Skyfield gibt Geschwindigkeiten in AU/Tag zurück
   - Formel: `v_kms = (v_au_per_day * 149597870.7) / 86400.0`

3. **Rundung:**
   - Geschwindigkeiten: 2 Dezimalstellen
   - Distanzen: 4 Dezimalstellen

### 2.2 Fallback-Daten

Auch die Fallback-Positionen enthalten nun alle neuen Felder:

```python
def _get_fallback_positions(self) -> List[CelestialBodyPosition]:
    """
    Hardcoded fallback mit approximierten Geschwindigkeiten.

    Geschwindigkeiten basieren auf Kreisbahn-Approximation:
    v ≈ 29.78 * sqrt(1/r_au) km/s
    """
    fallback_data = [
        {"name": "Mercury", "x": 57.9, "v_approx": 47.4, ...},
        {"name": "Venus", "x": 108.2, "v_approx": 35.0, ...},
        {"name": "Earth", "x": 149.6, "v_approx": 29.78, ...},
        # ... weitere Planeten
    ]

    # Distanzen werden aus Positionen berechnet
    # Geschwindigkeiten sind Näherungswerte
```

---

## 3. API-Response Format

### Beispiel-Response (Earth)

```json
{
  "data": [
    {
      "name": "Earth",
      "x": -69.18,
      "y": 118.64,
      "z": 51.45,
      "radius_km": 6371.0,
      "color": "#4169E1",
      "vx": -26.81,
      "vy": -12.87,
      "vz": -5.58,
      "velocity_magnitude_kms": 30.26,
      "distance_from_sun_au": 0.9804,
      "distance_from_earth_au": 0.0,
      "visual_magnitude": null
    }
  ],
  "count": 10,
  "timestamp": 1768720863.18,
  "computation_time_ms": 1.56,
  "data_source": "skyfield"
}
```

### Response-Metadaten

- `count`: Anzahl der zurückgegebenen Körper
- `timestamp`: Unix-Timestamp der Berechnung
- `computation_time_ms`: Berechnungszeit in Millisekunden
- `data_source`: "skyfield" oder "fallback"

---

## 4. Validierung und Tests

**Datei:** `backend/test_extended_data.py`

### Test-Suite Übersicht

8 umfassende Tests validieren die Implementierung:

1. **test_earth_velocity**: Earth ~29.78 km/s (±2 km/s Toleranz)
2. **test_distance_from_sun**: Earth ~1.0 AU (0.95-1.05 AU)
3. **test_distance_from_earth**: Earth zu sich selbst = 0 AU
4. **test_all_bodies_have_velocity**: Alle Körper haben v > 0 (außer Sun)
5. **test_velocity_magnitude_consistency**: |v| = sqrt(vx² + vy² + vz²)
6. **test_distance_magnitude_consistency**: d_sun aus Koordinaten berechnet
7. **test_orbital_velocity_ranges**: Plausibilität aller Geschwindigkeiten
8. **test_fallback_data_completeness**: Fallback enthält alle Felder

### Test-Ergebnisse

```
================================================================================
Test Results: 8 passed, 0 failed out of 8 total
================================================================================
```

**Validierte Werte (aktueller Timestamp):**

| Körper   | Geschwindigkeit | d_sun (AU) | d_earth (AU) |
|----------|-----------------|------------|--------------|
| Sun      | 0.01 km/s       | 0.0063     | 0.9839       |
| Mercury  | 40.93 km/s      | 0.4515     | 1.4272       |
| Venus    | 34.80 km/s      | 0.7311     | 1.7089       |
| Earth    | 30.26 km/s      | 0.9804     | 0.0000       |
| Mars     | 25.98 km/s      | 1.4160     | 2.3946       |
| Jupiter  | 13.01 km/s      | 5.2140     | 4.2445       |
| Saturn   | 9.67 km/s       | 9.5101     | 9.9791       |
| Uranus   | 6.70 km/s       | 19.4808    | 18.9856      |
| Neptune  | 5.47 km/s       | 29.8813    | 30.3397      |
| Moon     | 29.28 km/s      | 0.9778     | 0.0026       |

**Referenz-Geschwindigkeiten (Mittelwerte):**
- Mercury: 47.4 km/s
- Venus: 35.0 km/s
- Earth: 29.78 km/s
- Mars: 24.1 km/s
- Jupiter: 13.1 km/s
- Saturn: 9.7 km/s
- Uranus: 6.8 km/s
- Neptune: 5.4 km/s

---

## 5. Performance-Betrachtung

### Overhead-Analyse

**Vorher (nur Positionen):**
- Computation Time: ~1.5 ms

**Nachher (mit Geschwindigkeiten + Distanzen):**
- Computation Time: ~1.6 ms

**Overhead:** < 0.1 ms (< 7% Increase)

**Grund:** Skyfield liefert Position und Geschwindigkeit in einem API-Call:
```python
position_obj = body.at(t)
position_obj.position.au      # Keine zusätzliche Berechnung
position_obj.velocity.au_per_d  # Keine zusätzliche Berechnung
```

Distanz-Berechnungen sind einfache Vektoroperationen (< 1 µs).

### Cache-Verhalten

**Cache-Key unverändert:**
```python
cache_key = f"positions_{round(timestamp)}"
```

Erweiterte Daten werden mit gecacht (keine Änderung an CacheService nötig).

---

## 6. Rückwärtskompatibilität

### Breaking Changes: KEINE

Alle neuen Felder haben Default-Werte:
```python
vx: float = 0.0
vy: float = 0.0
vz: float = 0.0
velocity_magnitude_kms: float = 0.0
distance_from_sun_au: float = 0.0
distance_from_earth_au: float = 0.0
visual_magnitude: Optional[float] = None
```

**Vorteile:**
- Bestehende Clients können neue Felder ignorieren
- Keine API-Versionsänderung notwendig
- Schrittweise Migration möglich

### Frontend-Integration

Frontend kann neue Felder optional nutzen:

```typescript
interface CelestialBody {
  name: string;
  x: number;
  y: number;
  z: number;
  radius_km: number;
  color: string;

  // Optional: Erweiterte Daten
  vx?: number;
  vy?: number;
  vz?: number;
  velocity_magnitude_kms?: number;
  distance_from_sun_au?: number;
  distance_from_earth_au?: number;
  visual_magnitude?: number | null;
}
```

---

## 7. Verwendungsbeispiele

### 7.1 API-Aufruf

```bash
curl http://localhost:8000/api/v1/positions
```

### 7.2 Python Client

```python
import requests

response = requests.get("http://localhost:8000/api/v1/positions")
data = response.json()

for body in data["data"]:
    print(f"{body['name']:10} | "
          f"v={body['velocity_magnitude_kms']:6.2f} km/s | "
          f"d_sun={body['distance_from_sun_au']:7.4f} AU | "
          f"d_earth={body['distance_from_earth_au']:7.4f} AU")
```

**Ausgabe:**
```
Sun        | v=  0.01 km/s | d_sun= 0.0063 AU | d_earth= 0.9839 AU
Mercury    | v= 40.93 km/s | d_sun= 0.4515 AU | d_earth= 1.4272 AU
Venus      | v= 34.80 km/s | d_sun= 0.7311 AU | d_earth= 1.7089 AU
Earth      | v= 30.26 km/s | d_sun= 0.9804 AU | d_earth= 0.0000 AU
Mars       | v= 25.98 km/s | d_sun= 1.4160 AU | d_earth= 2.3946 AU
...
```

### 7.3 Geschwindigkeitsvektor-Visualisierung

Frontend kann Geschwindigkeitsvektoren als Pfeile darstellen:

```javascript
// Skaliere Geschwindigkeitsvektor für Visualisierung
const velocityScale = 0.5; // Anpassbar
const arrow = new THREE.ArrowHelper(
  new THREE.Vector3(body.vx, body.vy, body.vz).normalize(),
  new THREE.Vector3(body.x, body.y, body.z),
  body.velocity_magnitude_kms * velocityScale,
  0xff0000
);
```

---

## 8. Zukünftige Erweiterungen

### Mögliche Ergänzungen

1. **Visuelle Helligkeit (magnitude):**
   - Feld bereits vorhanden (visual_magnitude)
   - Berechnung basierend auf distance_from_earth
   - Implementierung für Phase 2

2. **Orbital-Elemente:**
   - Semi-major axis (a)
   - Eccentricity (e)
   - Inclination (i)
   - Longitude of ascending node (Ω)
   - Argument of perihelion (ω)

3. **Relative Geschwindigkeit:**
   - velocity_relative_to_earth_kms
   - Nützlich für Annäherungsgeschwindigkeiten

4. **Beschleunigung:**
   - ax, ay, az (km/s²)
   - Für Trajektorien-Berechnung

---

## 9. Lessons Learned

### Implementierungs-Erkenntnisse

1. **Skyfield API-Effizienz:**
   - Position und Geschwindigkeit in einem Call verfügbar
   - Kein Performance-Overhead für erweiterte Daten

2. **Earth-Position First:**
   - Kritisch für distance_from_earth-Berechnung
   - Muss VOR allen anderen Körpern berechnet werden

3. **Einheiten-Konsistenz:**
   - Skyfield: AU und AU/Tag
   - API: Mkm und km/s
   - Klare Konvertierungs-Konstanten essentiell

4. **Fallback-Qualität:**
   - Auch Fallback-Daten sollten plausible Werte liefern
   - Circular orbit approximation ausreichend

5. **Test-Driven:**
   - 8 Tests fangen Edge Cases ab
   - Validierung gegen bekannte Werte (Earth ~29.78 km/s)

---

## 10. Dokumentierte Dateien

### Geänderte Dateien

1. **backend/app/models/celestial.py**
   - CelestialBodyPosition erweitert
   - 7 neue Felder hinzugefügt
   - Beispiel-Daten aktualisiert

2. **backend/app/services/astronomical_service.py**
   - _compute_skyfield_positions überarbeitet
   - _get_fallback_positions erweitert
   - Geschwindigkeits- und Distanzberechnungen

3. **backend/app/services/cache_service.py**
   - Keine Änderungen (funktioniert transparent)

### Neue Dateien

1. **backend/test_extended_data.py**
   - 8 umfassende Validierungstests
   - Ausführbar: `python test_extended_data.py`

2. **backend/EXTENDED_DATA_IMPLEMENTATION.md**
   - Diese Dokumentation

---

## 11. Deployment-Checkliste

- [x] Modelle erweitert (celestial.py)
- [x] Berechnungslogik implementiert (astronomical_service.py)
- [x] Fallback-Daten erweitert
- [x] Tests erstellt und validiert (8/8 PASS)
- [x] API-Endpunkt getestet
- [x] Performance überprüft (< 7% Overhead)
- [x] Rückwärtskompatibilität gewährleistet
- [x] Dokumentation erstellt

**Status:** PRODUCTION READY

---

## 12. Support und Wartung

### Fehlersuche

**Problem:** Geschwindigkeiten sind 0.0
- **Ursache:** Skyfield ephemeris nicht geladen
- **Lösung:** Prüfe `backend/data/ephemeris/de421.bsp`
- **Fallback:** Verwendet approximierte Werte

**Problem:** distance_from_earth ungültig
- **Ursache:** Earth-Position nicht berechnet
- **Lösung:** Prüfe SKYFIELD_BODIES enthält "earth"

### Monitoring

**Metriken:**
- `computation_time_ms` sollte < 5 ms bleiben
- `velocity_magnitude_kms` im erwarteten Bereich (siehe Referenz-Tabelle)
- `distance_from_earth_au` für Earth = 0.0

---

## Zusammenfassung

**Punkt 3: Erweiterte Daten** wurde vollständig implementiert und validiert.

Die COSMOS-OS Backend API liefert nun:
- Präzise Geschwindigkeitsvektoren aus Skyfield-Ephemeris
- Berechnete Distanzen (Sonne, Erde)
- Rückwärtskompatible Erweiterung
- Validierte Daten (8/8 Tests PASS)
- Minimaler Performance-Overhead (< 0.1 ms)

**Nächste Schritte:**
- Frontend-Integration der Geschwindigkeitsvektoren
- Visualisierung der Distanzen
- Optional: Visuelle Helligkeit implementieren
