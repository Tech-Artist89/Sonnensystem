/**
 * CelestialBody Interface
 * Represents a celestial body (sun, planet, moon, etc.) in the solar system
 */
export interface CelestialBody {
  /** Name of the celestial body (e.g., "Earth", "Mars") */
  name: string;

  /** Parent body name for hierarchical scaling (e.g., "Earth" for the Moon) */
  parent?: string;

  /** X position in million kilometers */
  x: number;

  /** Y position in million kilometers */
  y: number;

  /** Z position in million kilometers */
  z: number;

  /** Radius in kilometers */
  radius_km: number;

  /** Hex color code (e.g., "#4169E1" for Earth blue) */
  color: string;

  /** Mass in kilograms (optional) */
  mass_kg?: number;

  /** Orbital period in days (optional) */
  orbital_period_days?: number;

  /** Axial rotation period in Earth days (optional) */
  rotationPeriodDays?: number;

  /** X velocity in km/s (optional) */
  vx?: number;

  /** Y velocity in km/s (optional) */
  vy?: number;

  /** Z velocity in km/s (optional) */
  vz?: number;
}

/**
 * API Response for positions endpoint
 */
export interface CelestialPositionsResponse {
  /** Array of celestial bodies with their current positions */
  data: CelestialBody[];

  /** Total count of celestial bodies */
  count: number;
}

/**
 * Orbit Point Interface
 * Represents a single point on an orbital path
 */
export interface OrbitPoint {
  /** X position in million kilometers */
  x: number;

  /** Y position in million kilometers */
  y: number;

  /** Z position in million kilometers */
  z: number;
}

/**
 * API Response for orbit path endpoint
 */
export interface OrbitPathResponse {
  /** Name of the celestial body */
  body_name: string;

  /** Duration covered by the orbit path (days) */
  duration_days: number;

  /** Number of points in the orbit path */
  num_points: number;

  /** Array of orbital path points */
  points: OrbitPoint[];

  /** Computation time in milliseconds (optional) */
  computation_time_ms?: number;
}
