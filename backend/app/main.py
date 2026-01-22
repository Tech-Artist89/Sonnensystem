"""
COSMOS-OS Backend - FastAPI Application
Main entry point for the FastAPI server
"""

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging
import time as time_module
from datetime import datetime, timezone
from typing import Optional

from .services import AstronomicalService, CacheService
from .models import PositionsResponse, OrbitPathResponse

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI application
app = FastAPI(
    title="COSMOS-OS API",
    description="Backend API for COSMOS-OS Solar System Simulation",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json"
)

# Global service instances (initialized on startup)
astronomical_service: Optional[AstronomicalService] = None
cache_service: Optional[CacheService] = None

# CORS configuration for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost",
        "http://localhost:80",
        "http://localhost:4200",  # Angular dev server
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    """
    Health check endpoint for container monitoring
    """
    return JSONResponse(
        content={
            "status": "healthy",
            "service": "cosmos-backend",
            "version": "1.0.0"
        }
    )


@app.get("/api/v1/positions", response_model=PositionsResponse)
async def get_celestial_positions(
    time: Optional[float] = Query(
        None,
        description="Unix timestamp (seconds since epoch). Defaults to current time.",
        example=1705536000.0
    )
):
    """
    Get real-time positions of celestial bodies using NASA JPL Horizons data.

    ## Features
    - Computes positions using Skyfield with JPL ephemeris data
    - Returns J2000.0 barycentric coordinates in million kilometers
    - Includes all 8 planets + Sun + Moon
    - Cached with 60-second TTL for performance
    - Automatic fallback to approximate positions on error

    ## Query Parameters
    - `time` (optional): Unix timestamp for position calculation. Defaults to current time.

    ## Response
    Returns positions with metadata including computation time and data source.

    ## Performance
    - First request: ~50-150ms (includes Skyfield computation)
    - Cached requests: <5ms
    - Cache TTL: 60 seconds
    """
    global astronomical_service, cache_service

    start_time = time_module.time()

    # Use current time if not specified
    if time is None:
        time = datetime.now(timezone.utc).timestamp()

    logger.info(f"📡 Positions requested for timestamp: {time} ({datetime.fromtimestamp(time, tz=timezone.utc)})")

    # Check cache first
    cached_positions = cache_service.get(time)
    if cached_positions is not None:
        computation_time = (time_module.time() - start_time) * 1000  # Convert to ms
        logger.info(f"✅ Returned {len(cached_positions)} cached positions ({computation_time:.2f}ms)")

        return PositionsResponse(
            data=cached_positions,
            count=len(cached_positions),
            timestamp=time,
            computation_time_ms=computation_time,
            data_source="skyfield (cached)"
        )

    # Compute positions using Skyfield
    try:
        positions = astronomical_service.get_positions_at_time(time)
        computation_time = (time_module.time() - start_time) * 1000  # Convert to ms

        # Cache the results
        cache_service.set(time, positions)

        logger.info(f"✅ Computed {len(positions)} positions using Skyfield ({computation_time:.2f}ms)")

        # Determine data source
        data_source = "skyfield" if astronomical_service.ephemeris is not None else "fallback"

        return PositionsResponse(
            data=positions,
            count=len(positions),
            timestamp=time,
            computation_time_ms=computation_time,
            data_source=data_source
        )

    except Exception as e:
        logger.error(f"❌ Failed to compute positions: {e}")
        computation_time = (time_module.time() - start_time) * 1000

        # Return error response with fallback data
        fallback_positions = astronomical_service._get_fallback_positions()

        return PositionsResponse(
            data=fallback_positions,
            count=len(fallback_positions),
            timestamp=time,
            computation_time_ms=computation_time,
            data_source="fallback (error)"
        )


@app.get("/api/v1/orbits/{body_name}", response_model=OrbitPathResponse)
async def get_orbit_path(
    body_name: str,
    duration_days: int = Query(
        365,
        description="Duration in days to compute the orbit path",
        ge=30,
        le=3650,
        example=365
    ),
    points: int = Query(
        100,
        description="Number of points to sample along the orbit",
        ge=50,
        le=500,
        example=150
    )
):
    """
    Get orbital path for a celestial body.

    ## Features
    - Computes orbital path using Skyfield with JPL ephemeris data
    - Returns J2000.0 barycentric coordinates in million kilometers
    - Orbit path is closed (last point equals first point)
    - Supports all 8 planets
    - Fallback to circular approximation on error

    ## Path Parameters
    - `body_name`: Name of the celestial body (Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune)

    ## Query Parameters
    - `duration_days` (optional): Duration in days to compute (default: 365, min: 30, max: 3650)
    - `points` (optional): Number of sample points (default: 100, min: 50, max: 500)

    ## Response
    Returns orbital path points with metadata including computation time.

    ## Performance
    - Computation time: ~50-300ms depending on number of points
    - Note: Orbit paths are static and should be cached on frontend
    """
    global astronomical_service

    start_time = time_module.time()

    # Validate body name
    valid_bodies = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"]
    body_name_capitalized = body_name.capitalize()

    if body_name_capitalized not in valid_bodies:
        logger.error(f"❌ Invalid body name: {body_name}")
        return JSONResponse(
            status_code=400,
            content={
                "error": f"Invalid body name: {body_name}",
                "valid_bodies": valid_bodies
            }
        )

    logger.info(f"📡 Orbit path requested for {body_name_capitalized}: {duration_days} days, {points} points")

    try:
        # Compute orbit path
        orbit_points = astronomical_service.get_orbit_path(
            body_name=body_name_capitalized,
            start_time=None,  # Use current time
            duration_days=duration_days,
            num_points=points
        )

        computation_time = (time_module.time() - start_time) * 1000  # Convert to ms

        logger.info(
            f"✅ Computed orbit path for {body_name_capitalized} "
            f"({len(orbit_points)} points, {computation_time:.2f}ms)"
        )

        return OrbitPathResponse(
            body_name=body_name_capitalized,
            duration_days=duration_days,
            num_points=len(orbit_points),
            points=orbit_points,
            computation_time_ms=computation_time
        )

    except Exception as e:
        logger.error(f"❌ Failed to compute orbit path for {body_name_capitalized}: {e}")
        computation_time = (time_module.time() - start_time) * 1000

        # Return error response
        return JSONResponse(
            status_code=500,
            content={
                "error": f"Failed to compute orbit path: {str(e)}",
                "body_name": body_name_capitalized,
                "computation_time_ms": computation_time
            }
        )


@app.on_event("startup")
async def startup_event():
    """
    Executed on application startup.

    Initializes:
    - AstronomicalService (loads Skyfield ephemeris)
    - CacheService (60-second TTL)
    """
    global astronomical_service, cache_service

    logger.info("🚀 COSMOS-OS Backend starting up...")

    # Initialize services
    try:
        astronomical_service = AstronomicalService()
        cache_service = CacheService(ttl_seconds=60, max_entries=100)
        logger.info("✅ Services initialized successfully")
    except Exception as e:
        logger.error(f"❌ Failed to initialize services: {e}")
        raise

    logger.info("📡 API Documentation available at: http://localhost:8000/api/docs")


@app.on_event("shutdown")
async def shutdown_event():
    """
    Executed on application shutdown
    """
    logger.info("👋 COSMOS-OS Backend shutting down...")
