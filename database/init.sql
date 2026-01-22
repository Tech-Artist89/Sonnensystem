-- ==========================================
-- COSMOS-OS Database Initialization Script
-- ==========================================

-- Create database extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Celestial Bodies Table
CREATE TABLE IF NOT EXISTS celestial_bodies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL UNIQUE,
    body_type VARCHAR(50) NOT NULL, -- 'star', 'planet', 'moon', 'asteroid'
    radius_km FLOAT NOT NULL,
    mass_kg FLOAT,
    color VARCHAR(7), -- Hex color code (e.g., #FFFF00)
    texture_url VARCHAR(255),
    description TEXT,
    parent_id UUID REFERENCES celestial_bodies(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orbital Parameters Table (for future use)
CREATE TABLE IF NOT EXISTS orbital_parameters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    body_id UUID NOT NULL REFERENCES celestial_bodies(id) ON DELETE CASCADE,
    semi_major_axis_km FLOAT NOT NULL,
    eccentricity FLOAT NOT NULL,
    inclination_degrees FLOAT NOT NULL,
    longitude_of_ascending_node FLOAT,
    argument_of_periapsis FLOAT,
    mean_anomaly_at_epoch FLOAT,
    epoch_julian_date FLOAT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(body_id)
);

-- Indexes for performance
CREATE INDEX idx_celestial_bodies_type ON celestial_bodies(body_type);
CREATE INDEX idx_celestial_bodies_parent ON celestial_bodies(parent_id);
CREATE INDEX idx_orbital_parameters_body ON orbital_parameters(body_id);

-- Updated timestamp trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to celestial_bodies
CREATE TRIGGER update_celestial_bodies_updated_at
    BEFORE UPDATE ON celestial_bodies
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Comments for documentation
COMMENT ON TABLE celestial_bodies IS 'Stores information about stars, planets, moons, and other celestial objects';
COMMENT ON TABLE orbital_parameters IS 'Stores Keplerian orbital elements for celestial bodies';
