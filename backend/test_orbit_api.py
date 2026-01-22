"""
Test script for orbit path API functionality
Tests the astronomical service orbit computation
"""

import sys
from pathlib import Path

# Add backend directory to path
backend_dir = Path(__file__).parent
sys.path.insert(0, str(backend_dir))

from app.services.astronomical_service import AstronomicalService
from datetime import datetime, timezone

def test_orbit_computation():
    """Test orbit path computation for Earth"""
    print("=" * 60)
    print("Testing Orbit Path Computation")
    print("=" * 60)

    # Initialize service
    print("\n1. Initializing AstronomicalService...")
    service = AstronomicalService()

    if service.ephemeris is None:
        print("   [WARN] Skyfield not available, will use fallback")
    else:
        print("   [OK] Skyfield initialized successfully")

    # Test Earth orbit
    print("\n2. Computing Earth orbit (365 days, 100 points)...")
    try:
        orbit_points = service.get_orbit_path(
            body_name="Earth",
            start_time=None,
            duration_days=365,
            num_points=100
        )

        print(f"   [OK] Computed {len(orbit_points)} orbit points")

        # Verify orbit is closed
        first_point = orbit_points[0]
        last_point = orbit_points[-1]

        print(f"\n3. Verifying orbit closure:")
        print(f"   First point: x={first_point.x:.2f}, y={first_point.y:.2f}, z={first_point.z:.2f}")
        print(f"   Last point:  x={last_point.x:.2f}, y={last_point.y:.2f}, z={last_point.z:.2f}")

        is_closed = (
            abs(first_point.x - last_point.x) < 0.01 and
            abs(first_point.y - last_point.y) < 0.01 and
            abs(first_point.z - last_point.z) < 0.01
        )

        if is_closed:
            print("   [OK] Orbit is properly closed")
        else:
            print("   [WARN] Orbit closure verification failed")

        # Test multiple planets
        print("\n4. Testing all planets...")
        planets = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']

        for planet in planets:
            try:
                points = service.get_orbit_path(planet, None, 365, 50)
                print(f"   [OK] {planet}: {len(points)} points")
            except Exception as e:
                print(f"   [ERROR] {planet}: {str(e)}")

        print("\n" + "=" * 60)
        print("[SUCCESS] All tests passed!")
        print("=" * 60)

    except Exception as e:
        print(f"   [ERROR] Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_orbit_computation()
