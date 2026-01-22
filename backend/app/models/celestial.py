"""
Celestial Body Data Models

Pydantic models for celestial body position data.
All positions are in J2000.0 equatorial barycentric coordinates.
"""

from pydantic import BaseModel, Field
from typing import Optional


class CelestialBodyPosition(BaseModel):
    """
    Position of a celestial body at a specific time.

    Coordinates are in J2000.0 equatorial barycentric reference frame.
    Units: Million kilometers (Mkm) for position coordinates
    """
    name: str = Field(
        ...,
        description="Name of the celestial body (e.g., 'Earth', 'Mars')"
    )
    x: float = Field(
        ...,
        description="X coordinate in J2000.0 barycentric frame (million km)"
    )
    y: float = Field(
        ...,
        description="Y coordinate in J2000.0 barycentric frame (million km)"
    )
    z: float = Field(
        ...,
        description="Z coordinate in J2000.0 barycentric frame (million km)"
    )
    radius_km: float = Field(
        ...,
        description="Radius of the celestial body (kilometers)"
    )
    color: str = Field(
        ...,
        description="Hex color code for visualization (e.g., '#FFFF00')"
    )

    # Velocity vectors (km/s)
    vx: float = Field(
        default=0.0,
        description="X-component of velocity vector in J2000.0 frame (km/s)"
    )
    vy: float = Field(
        default=0.0,
        description="Y-component of velocity vector in J2000.0 frame (km/s)"
    )
    vz: float = Field(
        default=0.0,
        description="Z-component of velocity vector in J2000.0 frame (km/s)"
    )

    # Derived metrics
    velocity_magnitude_kms: float = Field(
        default=0.0,
        description="Magnitude of velocity vector |v| (km/s)"
    )
    distance_from_sun_au: float = Field(
        default=0.0,
        description="Distance from the Sun in Astronomical Units (AU)"
    )
    distance_from_earth_au: float = Field(
        default=0.0,
        description="Distance from Earth in Astronomical Units (AU)"
    )

    # Optional - Visual magnitude for brightness
    visual_magnitude: Optional[float] = Field(
        default=None,
        description="Apparent visual magnitude (lower = brighter)"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "name": "Earth",
                "x": -68.46,
                "y": 118.99,
                "z": 51.60,
                "radius_km": 6371,
                "color": "#4169E1",
                "vx": -25.12,
                "vy": -14.38,
                "vz": -6.23,
                "velocity_magnitude_kms": 29.78,
                "distance_from_sun_au": 0.98,
                "distance_from_earth_au": 0.0,
                "visual_magnitude": None
            }
        }


class PositionsResponse(BaseModel):
    """
    API response containing positions of multiple celestial bodies.

    Includes metadata about the computation.
    """
    data: list[CelestialBodyPosition] = Field(
        ...,
        description="List of celestial body positions"
    )
    count: int = Field(
        ...,
        description="Number of celestial bodies returned"
    )
    timestamp: float = Field(
        ...,
        description="Unix timestamp (seconds) for which positions were calculated"
    )
    computation_time_ms: Optional[float] = Field(
        None,
        description="Time taken to compute positions (milliseconds)"
    )
    data_source: str = Field(
        default="skyfield",
        description="Source of the astronomical data (e.g., 'skyfield', 'fallback')"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "data": [
                    {
                        "name": "Sun",
                        "x": 0.0,
                        "y": 0.0,
                        "z": 0.0,
                        "radius_km": 696000,
                        "color": "#FFFF00"
                    }
                ],
                "count": 1,
                "timestamp": 1705536000.0,
                "computation_time_ms": 45.2,
                "data_source": "skyfield"
            }
        }


class OrbitPoint(BaseModel):
    """
    Single point on an orbital path.

    Coordinates are in J2000.0 equatorial barycentric reference frame.
    Units: Million kilometers (Mkm)
    """
    x: float = Field(
        ...,
        description="X coordinate in J2000.0 barycentric frame (million km)"
    )
    y: float = Field(
        ...,
        description="Y coordinate in J2000.0 barycentric frame (million km)"
    )
    z: float = Field(
        ...,
        description="Z coordinate in J2000.0 barycentric frame (million km)"
    )


class OrbitPathResponse(BaseModel):
    """
    API response containing orbital path data for a celestial body.

    The orbit path is computed by sampling positions over time.
    """
    body_name: str = Field(
        ...,
        description="Name of the celestial body"
    )
    duration_days: int = Field(
        ...,
        description="Duration covered by the orbit path (days)"
    )
    num_points: int = Field(
        ...,
        description="Number of points in the orbit path"
    )
    points: list[OrbitPoint] = Field(
        ...,
        description="Orbital path points"
    )
    computation_time_ms: Optional[float] = Field(
        None,
        description="Time taken to compute orbit path (milliseconds)"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "body_name": "Earth",
                "duration_days": 365,
                "num_points": 100,
                "points": [
                    {"x": -26.4, "y": 132.9, "z": 57.6},
                    {"x": -27.1, "y": 133.2, "z": 57.8}
                ],
                "computation_time_ms": 125.4
            }
        }
