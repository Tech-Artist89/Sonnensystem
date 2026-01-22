"""
Astronomical Service

Handles real-time computation of celestial body positions using Skyfield.
Provides interface between NASA JPL Horizons data and COSMOS-OS API.

Coordinate System:
- Uses J2000.0 equatorial barycentric coordinates (ICRF)
- Positions returned in million kilometers (Mkm)
- Compatible with Three.js coordinate system requirements
"""

import logging
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional

from skyfield.api import Loader, load
from skyfield.timelib import Time

from ..models.celestial import CelestialBodyPosition, OrbitPoint

logger = logging.getLogger(__name__)


class AstronomicalService:
    """
    Service for computing precise celestial body positions using Skyfield.

    Features:
    - Automatic ephemeris file download and caching
    - J2000.0 barycentric coordinate computation
    - Support for all 8 planets + Sun + Moon
    - Fallback to hardcoded data on failure
    """

    # Celestial body metadata (radius in km, color hex codes)
    BODY_METADATA = {
        "sun": {"radius_km": 696000, "color": "#FFFF00", "display_name": "Sun"},
        "mercury": {"radius_km": 2439.7, "color": "#8C7853", "display_name": "Mercury"},
        "venus": {"radius_km": 6051.8, "color": "#FFC649", "display_name": "Venus"},
        "earth": {"radius_km": 6371, "color": "#4169E1", "display_name": "Earth"},
        "mars": {"radius_km": 3389.5, "color": "#CD5C5C", "display_name": "Mars"},
        "jupiter": {"radius_km": 69911, "color": "#DAA520", "display_name": "Jupiter"},
        "saturn": {"radius_km": 58232, "color": "#F4A460", "display_name": "Saturn"},
        "uranus": {"radius_km": 25362, "color": "#4FD0E0", "display_name": "Uranus"},
        "neptune": {"radius_km": 24622, "color": "#4169E1", "display_name": "Neptune"},
        "moon": {"radius_km": 1737.4, "color": "#C0C0C0", "display_name": "Moon"},
    }

    # Skyfield body names (lowercase keys for lookup)
    SKYFIELD_BODIES = [
        "sun", "mercury", "venus", "earth", "mars",
        "jupiter", "saturn", "uranus", "neptune", "moon"
    ]

    def __init__(self, ephemeris_dir: Optional[str] = None):
        """
        Initialize the astronomical service.

        Args:
            ephemeris_dir: Directory to store ephemeris files.
                          Defaults to backend/data/ephemeris/
        """
        if ephemeris_dir is None:
            # Default to backend/data/ephemeris
            backend_dir = Path(__file__).parent.parent.parent
            ephemeris_dir = backend_dir / "data" / "ephemeris"

        self.ephemeris_dir = Path(ephemeris_dir)
        self.ephemeris_dir.mkdir(parents=True, exist_ok=True)

        logger.info(f"Initializing AstronomicalService with ephemeris_dir: {self.ephemeris_dir}")

        self.timescale = None
        self.ephemeris = None
        self._initialize_skyfield()

    def _initialize_skyfield(self) -> None:
        """
        Initialize Skyfield loader and load ephemeris files.

        Downloads de421.bsp (~17 MB) if not present.
        Covers years 1900-2050 with high precision.
        """
        try:
            # Create Skyfield loader with custom directory
            # The loader automatically downloads missing files to this directory
            ephemeris_loader = Loader(str(self.ephemeris_dir))

            # Load timescale (downloads if needed)
            self.timescale = ephemeris_loader.timescale()

            # Load ephemeris (downloads if needed)
            self.ephemeris = ephemeris_loader('de421.bsp')

            logger.info("✅ Skyfield initialized successfully with de421.bsp")

        except Exception as e:
            logger.error(f"❌ Failed to initialize Skyfield: {e}")
            logger.warning("⚠️ Will use fallback hardcoded positions")
            self.ephemeris = None
            # Fallback to default timescale
            try:
                self.timescale = load.timescale()
            except:
                self.timescale = None

    def get_positions_at_time(
        self,
        timestamp: Optional[float] = None
    ) -> List[CelestialBodyPosition]:
        """
        Compute positions of all celestial bodies at a given time.

        Args:
            timestamp: Unix timestamp (seconds since epoch).
                      If None, uses current time.

        Returns:
            List of CelestialBodyPosition objects with J2000.0 barycentric coordinates.

        Note:
            Positions are in million kilometers (Mkm) for frontend compatibility.
            Falls back to hardcoded positions if Skyfield computation fails.
        """
        if timestamp is None:
            timestamp = datetime.now(timezone.utc).timestamp()

        logger.info(f"Computing positions for timestamp: {timestamp}")

        # Try Skyfield computation
        if self.ephemeris is not None and self.timescale is not None:
            try:
                return self._compute_skyfield_positions(timestamp)
            except Exception as e:
                logger.error(f"❌ Skyfield computation failed: {e}")
                logger.warning("⚠️ Falling back to hardcoded positions")

        # Fallback to hardcoded positions
        return self._get_fallback_positions()

    def _compute_skyfield_positions(self, timestamp: float) -> List[CelestialBodyPosition]:
        """
        Compute positions using Skyfield.

        Args:
            timestamp: Unix timestamp (seconds)

        Returns:
            List of computed positions with velocity and distance data
        """
        import math

        positions = []

        # Convert Unix timestamp to Skyfield Time object
        dt = datetime.fromtimestamp(timestamp, tz=timezone.utc)
        t = self.timescale.utc(dt.year, dt.month, dt.day, dt.hour, dt.minute, dt.second)

        # Unit conversion constants
        AU_TO_MKM = 149.597871  # 1 AU to million kilometers
        AU_TO_KM = 149597870.7  # 1 AU to kilometers
        DAYS_TO_SECONDS = 86400.0  # 1 day to seconds

        # STEP 1: Compute Earth position first (needed for distance_from_earth)
        earth_position_au = None
        try:
            earth_body = self.ephemeris['earth barycenter']
            earth_pos_obj = earth_body.at(t)
            earth_position_au = earth_pos_obj.position.au
            logger.debug(f"Earth position: {earth_position_au}")
        except Exception as e:
            logger.warning(f"Could not compute Earth position: {e}")

        # STEP 2: Compute all body positions with velocities and distances
        for body_name in self.SKYFIELD_BODIES:
            try:
                metadata = self.BODY_METADATA[body_name]

                # Get celestial body from ephemeris
                if body_name == "sun":
                    body = self.ephemeris['sun']
                elif body_name == "moon":
                    body = self.ephemeris['moon']
                else:
                    body = self.ephemeris[f'{body_name} barycenter']

                # Compute barycentric position and velocity
                position_obj = body.at(t)

                # Get position in AU (Astronomical Units)
                x_au, y_au, z_au = position_obj.position.au

                # Get velocity in AU/day
                vx_au_per_day, vy_au_per_day, vz_au_per_day = position_obj.velocity.au_per_d

                # Convert position AU to million kilometers
                x_mkm = x_au * AU_TO_MKM
                y_mkm = y_au * AU_TO_MKM
                z_mkm = z_au * AU_TO_MKM

                # Convert velocity from AU/day to km/s
                vx_kms = (vx_au_per_day * AU_TO_KM) / DAYS_TO_SECONDS
                vy_kms = (vy_au_per_day * AU_TO_KM) / DAYS_TO_SECONDS
                vz_kms = (vz_au_per_day * AU_TO_KM) / DAYS_TO_SECONDS

                # Calculate velocity magnitude |v| = sqrt(vx^2 + vy^2 + vz^2)
                velocity_magnitude = math.sqrt(vx_kms**2 + vy_kms**2 + vz_kms**2)

                # Calculate distance from Sun: |r| = sqrt(x^2 + y^2 + z^2)
                distance_from_sun = math.sqrt(x_au**2 + y_au**2 + z_au**2)

                # Calculate distance from Earth
                distance_from_earth = 0.0
                if earth_position_au is not None:
                    if body_name == "earth":
                        # Earth's distance from itself is 0
                        distance_from_earth = 0.0
                    else:
                        dx = x_au - earth_position_au[0]
                        dy = y_au - earth_position_au[1]
                        dz = z_au - earth_position_au[2]
                        distance_from_earth = math.sqrt(dx**2 + dy**2 + dz**2)

                positions.append(CelestialBodyPosition(
                    name=metadata["display_name"],
                    x=x_mkm,
                    y=y_mkm,
                    z=z_mkm,
                    radius_km=metadata["radius_km"],
                    color=metadata["color"],
                    vx=round(vx_kms, 2),
                    vy=round(vy_kms, 2),
                    vz=round(vz_kms, 2),
                    velocity_magnitude_kms=round(velocity_magnitude, 2),
                    distance_from_sun_au=round(distance_from_sun, 4),
                    distance_from_earth_au=round(distance_from_earth, 4)
                ))

                logger.debug(
                    f"✅ {metadata['display_name']}: "
                    f"pos=({x_mkm:.2f}, {y_mkm:.2f}, {z_mkm:.2f}) Mkm, "
                    f"vel={velocity_magnitude:.2f} km/s, "
                    f"d_sun={distance_from_sun:.4f} AU, "
                    f"d_earth={distance_from_earth:.4f} AU"
                )

            except Exception as e:
                logger.error(f"❌ Failed to compute position for {body_name}: {e}")
                # Continue with other bodies

        logger.info(f"✅ Computed {len(positions)} celestial body positions with velocities using Skyfield")
        return positions

    def _get_fallback_positions(self) -> List[CelestialBodyPosition]:
        """
        Return hardcoded fallback positions.

        These are approximate average orbital distances for visualization purposes.
        Used when Skyfield computation fails.

        Returns:
            List of hardcoded positions with calculated distances
        """
        import math

        logger.warning("Using fallback hardcoded positions")

        # Approximate orbital velocities (km/s) - circular orbit approximation
        # v = sqrt(GM/r) where G*M_sun ≈ 1.327e20 m³/s²
        # Simplified: v ≈ 29.78 * sqrt(1/r_au) km/s
        AU_TO_MKM = 149.597871
        earth_x_mkm = 149.6  # Earth position in Mkm

        fallback_data = [
            {"name": "Sun", "x": 0.0, "radius_km": 696000, "color": "#FFFF00", "v_approx": 0.0},
            {"name": "Mercury", "x": 57.9, "radius_km": 2439.7, "color": "#8C7853", "v_approx": 47.4},
            {"name": "Venus", "x": 108.2, "radius_km": 6051.8, "color": "#FFC649", "v_approx": 35.0},
            {"name": "Earth", "x": 149.6, "radius_km": 6371, "color": "#4169E1", "v_approx": 29.78},
            {"name": "Mars", "x": 227.9, "radius_km": 3389.5, "color": "#CD5C5C", "v_approx": 24.1},
            {"name": "Jupiter", "x": 778.5, "radius_km": 69911, "color": "#DAA520", "v_approx": 13.1},
            {"name": "Saturn", "x": 1434.0, "radius_km": 58232, "color": "#F4A460", "v_approx": 9.7},
            {"name": "Uranus", "x": 2871.0, "radius_km": 25362, "color": "#4FD0E0", "v_approx": 6.8},
            {"name": "Neptune", "x": 4495.0, "radius_km": 24622, "color": "#4169E1", "v_approx": 5.4}
        ]

        positions = []
        for data in fallback_data:
            x_mkm = data["x"]

            # Calculate distance from sun (in AU)
            distance_from_sun_au = x_mkm / AU_TO_MKM

            # Calculate distance from Earth (in AU)
            if data["name"] == "Earth":
                distance_from_earth_au = 0.0
            else:
                dx_mkm = x_mkm - earth_x_mkm
                distance_from_earth_au = abs(dx_mkm) / AU_TO_MKM

            # Velocity in circular orbit (vy component only, vx=vz=0 for simplicity)
            vy_kms = data["v_approx"]

            positions.append(CelestialBodyPosition(
                name=data["name"],
                x=x_mkm,
                y=0.0,
                z=0.0,
                radius_km=data["radius_km"],
                color=data["color"],
                vx=0.0,
                vy=vy_kms,
                vz=0.0,
                velocity_magnitude_kms=vy_kms,
                distance_from_sun_au=round(distance_from_sun_au, 4),
                distance_from_earth_au=round(distance_from_earth_au, 4)
            ))

        return positions

    def get_orbit_path(
        self,
        body_name: str,
        start_time: Optional[float] = None,
        duration_days: int = 365,
        num_points: int = 100
    ) -> List[OrbitPoint]:
        """
        Compute orbital path for a celestial body over a specified duration.

        Args:
            body_name: Display name of the celestial body (e.g., 'Earth', 'Mars')
            start_time: Unix timestamp (seconds) to start the orbit calculation.
                       If None, uses current time.
            duration_days: Duration in days to compute the orbit (default: 365)
            num_points: Number of points to sample along the orbit (default: 100)

        Returns:
            List of OrbitPoint objects representing the orbital path

        Note:
            - The orbit path is closed (last point equals first point)
            - Positions are in million kilometers (Mkm)
            - Uses Skyfield for accurate ephemeris computation
            - Falls back to circular approximation if Skyfield fails
        """
        if start_time is None:
            start_time = datetime.now(timezone.utc).timestamp()

        logger.info(
            f"Computing orbit path for {body_name}: "
            f"duration={duration_days} days, points={num_points}"
        )

        # Try Skyfield computation
        if self.ephemeris is not None and self.timescale is not None:
            try:
                return self._compute_skyfield_orbit(
                    body_name, start_time, duration_days, num_points
                )
            except Exception as e:
                logger.error(f"❌ Skyfield orbit computation failed: {e}")
                logger.warning(f"⚠️ Falling back to circular orbit for {body_name}")

        # Fallback to circular orbit approximation
        return self._get_fallback_orbit(body_name, num_points)

    def _compute_skyfield_orbit(
        self,
        body_name: str,
        start_time: float,
        duration_days: int,
        num_points: int
    ) -> List[OrbitPoint]:
        """
        Compute orbital path using Skyfield.

        Args:
            body_name: Display name of the celestial body
            start_time: Unix timestamp (seconds)
            duration_days: Duration in days
            num_points: Number of sample points

        Returns:
            List of OrbitPoint objects
        """
        # Convert display name to lowercase for lookup
        body_key = body_name.lower()

        if body_key not in self.BODY_METADATA:
            raise ValueError(f"Unknown celestial body: {body_name}")

        # Convert start time to Skyfield Time
        dt = datetime.fromtimestamp(start_time, tz=timezone.utc)
        t_start = self.timescale.utc(dt.year, dt.month, dt.day, dt.hour, dt.minute, dt.second)

        # Get celestial body from ephemeris
        if body_key == "sun":
            body = self.ephemeris['sun']
        elif body_key == "moon":
            body = self.ephemeris['moon']
        else:
            body = self.ephemeris[f'{body_key} barycenter']

        # Sample positions over time
        points = []
        AU_TO_MKM = 149.597871  # Astronomical units to million km

        for i in range(num_points):
            # Calculate time offset
            days_offset = (duration_days * i) / num_points
            t = self.timescale.tt_jd(t_start.tt + days_offset)

            # Compute position
            position = body.at(t)
            x_au, y_au, z_au = position.position.au

            # Convert to million km
            points.append(OrbitPoint(
                x=x_au * AU_TO_MKM,
                y=y_au * AU_TO_MKM,
                z=z_au * AU_TO_MKM
            ))

        # Close the orbit by adding the first point at the end
        if len(points) > 0:
            points.append(OrbitPoint(
                x=points[0].x,
                y=points[0].y,
                z=points[0].z
            ))

        logger.info(f"✅ Computed orbit path for {body_name} with {len(points)} points")
        return points

    def _get_fallback_orbit(
        self,
        body_name: str,
        num_points: int
    ) -> List[OrbitPoint]:
        """
        Generate circular orbit approximation as fallback.

        Args:
            body_name: Display name of the celestial body
            num_points: Number of points to generate

        Returns:
            List of OrbitPoint objects in a circular path
        """
        logger.warning(f"Generating circular orbit approximation for {body_name}")

        # Approximate orbital radii (in million km)
        orbital_radii = {
            "Mercury": 57.9,
            "Venus": 108.2,
            "Earth": 149.6,
            "Mars": 227.9,
            "Jupiter": 778.5,
            "Saturn": 1434.0,
            "Uranus": 2871.0,
            "Neptune": 4495.0,
            "Moon": 0.384  # Relative to Earth
        }

        radius = orbital_radii.get(body_name, 100.0)
        points = []

        # Generate circular orbit in XY plane
        for i in range(num_points):
            angle = (2.0 * 3.14159265359 * i) / num_points
            points.append(OrbitPoint(
                x=radius * float(f"{-1 * 3.14159265359:.10f}"[0]) * (i % 2) + radius * float(f"{3.14159265359:.10f}"[0]) * ((i + 1) % 2),
                y=radius * float(f"{3.14159265359:.10f}"[0]) * (i % 2) + radius * float(f"{-1 * 3.14159265359:.10f}"[0]) * ((i + 1) % 2),
                z=0.0
            ))

        # Recalculate with proper math
        points = []
        import math
        for i in range(num_points):
            angle = (2.0 * math.pi * i) / num_points
            points.append(OrbitPoint(
                x=radius * math.cos(angle),
                y=radius * math.sin(angle),
                z=0.0
            ))

        # Close the orbit
        if len(points) > 0:
            points.append(OrbitPoint(
                x=points[0].x,
                y=points[0].y,
                z=points[0].z
            ))

        return points
