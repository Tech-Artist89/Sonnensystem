-- ==========================================
-- COSMOS-OS Database Seed Data
-- ==========================================

-- Insert the Sun (parent of all planets)
INSERT INTO celestial_bodies (name, body_type, radius_km, mass_kg, color, description) VALUES
('Sun', 'star', 696000, 1.989e30, '#FFFF00', 'The star at the center of our solar system');

-- Insert the 8 planets of our solar system
-- Colors are approximate visual representations
INSERT INTO celestial_bodies (name, body_type, radius_km, mass_kg, color, description, parent_id) VALUES
('Mercury', 'planet', 2439.7, 3.285e23, '#8C7853', 'The smallest and innermost planet',
    (SELECT id FROM celestial_bodies WHERE name = 'Sun')),
('Venus', 'planet', 6051.8, 4.867e24, '#FFC649', 'The hottest planet with a thick atmosphere',
    (SELECT id FROM celestial_bodies WHERE name = 'Sun')),
('Earth', 'planet', 6371, 5.972e24, '#4169E1', 'Our home planet, the only known planet with life',
    (SELECT id FROM celestial_bodies WHERE name = 'Sun')),
('Mars', 'planet', 3389.5, 6.39e23, '#CD5C5C', 'The red planet with the largest volcano in the solar system',
    (SELECT id FROM celestial_bodies WHERE name = 'Sun')),
('Jupiter', 'planet', 69911, 1.898e27, '#DAA520', 'The largest planet with a massive storm called the Great Red Spot',
    (SELECT id FROM celestial_bodies WHERE name = 'Sun')),
('Saturn', 'planet', 58232, 5.683e26, '#F4A460', 'Famous for its spectacular ring system',
    (SELECT id FROM celestial_bodies WHERE name = 'Sun')),
('Uranus', 'planet', 25362, 8.681e25, '#4FD0E0', 'An ice giant that rotates on its side',
    (SELECT id FROM celestial_bodies WHERE name = 'Sun')),
('Neptune', 'planet', 24622, 1.024e26, '#4169E1', 'The windiest planet in our solar system',
    (SELECT id FROM celestial_bodies WHERE name = 'Sun'));

-- Insert Earth's Moon
INSERT INTO celestial_bodies (name, body_type, radius_km, mass_kg, color, description, parent_id) VALUES
('Moon', 'moon', 1737.4, 7.342e22, '#C0C0C0', 'Earth''s only natural satellite',
    (SELECT id FROM celestial_bodies WHERE name = 'Earth'));

-- Verify inserted data
DO $$
DECLARE
    body_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO body_count FROM celestial_bodies;
    RAISE NOTICE 'Inserted % celestial bodies', body_count;
END $$;
