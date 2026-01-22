Fokus: Daten-Validierung, Berechnung und Caching.

2.1 Der Tech-Stack
Framework: FastAPI (für asynchrone Hochgeschwindigkeits-Abfragen).

Physik-Engine: Skyfield & Astropy.

Datenbank: PostgreSQL (Speicherung von statischen Daten wie Masse, Entdeckungshistorie, Textur-URLs).

2.2 Datenbank-Schema (PostgreSQL)
SQL

CREATE TABLE celestial_bodies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE,
    type VARCHAR(20), -- 'planet', 'asteroid', 'comet'
    mass_kg FLOAT,
    mean_radius_km FLOAT,
    texture_url VARCHAR(255),
    description TEXT
);
2.3 API-Endpoints (Vorschlag)
GET /api/v1/positions: Liefert aktuelle X, Y, Z Koordinaten aller Hauptkörper.

GET /api/v1/body/{name}: Detailinfos aus der PostgreSQL-Datenbank.

GET /api/v1/trajectory/{name}?start=...&end=...: Liefert Datenpunkte für die Umlaufbahn-Visualisierung.