"""
Test Extended Data Implementation

Validates velocity vectors, distance calculations, and derived metrics
for the COSMOS-OS backend API.

Run with: python -m pytest test_extended_data.py -v
Or directly: python test_extended_data.py
"""

import sys
from pathlib import Path

# Add backend to path for imports
backend_dir = Path(__file__).parent
sys.path.insert(0, str(backend_dir))

from app.services.astronomical_service import AstronomicalService
from datetime import datetime, timezone


def test_earth_velocity():
    """
    Test that Earth's orbital velocity is approximately 29.78 km/s.

    Earth's mean orbital velocity: 29.78 km/s (reference value)
    Acceptable tolerance: ±2 km/s (orbital velocity varies throughout the year)
    """
    print("\n=== Test 1: Earth Orbital Velocity ===")

    service = AstronomicalService()
    positions = service.get_positions_at_time()

    earth = next((p for p in positions if p.name == "Earth"), None)
    assert earth is not None, "Earth position not found"

    print(f"Earth velocity: {earth.velocity_magnitude_kms:.2f} km/s")
    print(f"Components: vx={earth.vx:.2f}, vy={earth.vy:.2f}, vz={earth.vz:.2f} km/s")

    # Earth's orbital velocity should be around 29.78 km/s (±2 km/s tolerance)
    assert 27.0 <= earth.velocity_magnitude_kms <= 32.0, \
        f"Earth velocity {earth.velocity_magnitude_kms:.2f} km/s outside expected range [27, 32]"

    # Velocity components should not all be zero
    assert not (earth.vx == 0 and earth.vy == 0 and earth.vz == 0), \
        "Earth velocity components are all zero"

    print("[PASS] Earth velocity validation PASSED")


def test_distance_from_sun():
    """
    Test that Earth's distance from Sun is approximately 1 AU (0.98-1.02 AU).

    Earth's orbital distance varies from 0.983 AU (perihelion) to 1.017 AU (aphelion).
    """
    print("\n=== Test 2: Distance from Sun ===")

    service = AstronomicalService()
    positions = service.get_positions_at_time()

    earth = next((p for p in positions if p.name == "Earth"), None)
    assert earth is not None, "Earth position not found"

    print(f"Earth distance from Sun: {earth.distance_from_sun_au:.4f} AU")

    # Earth's distance should be close to 1 AU
    assert 0.95 <= earth.distance_from_sun_au <= 1.05, \
        f"Earth distance from Sun {earth.distance_from_sun_au:.4f} AU outside expected range [0.95, 1.05]"

    # Sun should be at origin (distance = 0)
    sun = next((p for p in positions if p.name == "Sun"), None)
    if sun:
        print(f"Sun distance from Sun: {sun.distance_from_sun_au:.4f} AU")
        assert sun.distance_from_sun_au < 0.01, "Sun should be at approximately 0 AU from itself"

    print("[PASS] Distance from Sun validation PASSED")


def test_distance_from_earth():
    """
    Test that Earth's distance from itself is 0, and other bodies have varying distances.

    Mars distance from Earth varies from ~0.5 AU (opposition) to ~2.5 AU (conjunction).
    """
    print("\n=== Test 3: Distance from Earth ===")

    service = AstronomicalService()
    positions = service.get_positions_at_time()

    earth = next((p for p in positions if p.name == "Earth"), None)
    assert earth is not None, "Earth position not found"

    print(f"Earth distance from Earth: {earth.distance_from_earth_au:.4f} AU")
    assert earth.distance_from_earth_au == 0.0, "Earth distance from itself should be 0"

    # Check Mars distance
    mars = next((p for p in positions if p.name == "Mars"), None)
    if mars:
        print(f"Mars distance from Earth: {mars.distance_from_earth_au:.4f} AU")
        # Mars distance should be reasonable (0.3 to 2.7 AU)
        assert 0.3 <= mars.distance_from_earth_au <= 2.7, \
            f"Mars distance from Earth {mars.distance_from_earth_au:.4f} AU seems unrealistic"

    # Check Sun distance
    sun = next((p for p in positions if p.name == "Sun"), None)
    if sun:
        print(f"Sun distance from Earth: {sun.distance_from_earth_au:.4f} AU")
        # Sun distance should be around 1 AU
        assert 0.95 <= sun.distance_from_earth_au <= 1.05, \
            "Sun distance from Earth should be approximately 1 AU"

    print("[PASS] Distance from Earth validation PASSED")


def test_all_bodies_have_velocity():
    """
    Test that all bodies (except Sun) have non-zero velocity.

    Sun has very small velocity relative to solar system barycenter (~0-1 km/s).
    """
    print("\n=== Test 4: Non-zero Velocities ===")

    service = AstronomicalService()
    positions = service.get_positions_at_time()

    print(f"\nVelocity summary for all bodies:")
    print(f"{'Body':<12} {'Velocity (km/s)':<18} {'Vx':<10} {'Vy':<10} {'Vz':<10}")
    print("-" * 70)

    for body in positions:
        print(f"{body.name:<12} {body.velocity_magnitude_kms:<18.2f} "
              f"{body.vx:<10.2f} {body.vy:<10.2f} {body.vz:<10.2f}")

        if body.name == "Sun":
            # Sun can have small velocity relative to barycenter
            assert body.velocity_magnitude_kms < 15.0, \
                f"Sun velocity {body.velocity_magnitude_kms:.2f} km/s is too high"
        else:
            # All planets should have significant orbital velocity
            assert body.velocity_magnitude_kms > 1.0, \
                f"{body.name} velocity {body.velocity_magnitude_kms:.2f} km/s is too low"

    print("[PASS] Non-zero velocity validation PASSED")


def test_velocity_magnitude_consistency():
    """
    Test that velocity magnitude matches the vector components.

    |v| should equal sqrt(vx^2 + vy^2 + vz^2) within numerical precision.
    """
    print("\n=== Test 5: Velocity Magnitude Consistency ===")

    import math
    service = AstronomicalService()
    positions = service.get_positions_at_time()

    for body in positions:
        calculated_magnitude = math.sqrt(body.vx**2 + body.vy**2 + body.vz**2)
        reported_magnitude = body.velocity_magnitude_kms

        difference = abs(calculated_magnitude - reported_magnitude)

        print(f"{body.name:<12} Calculated: {calculated_magnitude:.2f} km/s, "
              f"Reported: {reported_magnitude:.2f} km/s, Diff: {difference:.4f}")

        # Allow small numerical errors (0.1 km/s tolerance)
        assert difference < 0.1, \
            f"{body.name}: Velocity magnitude inconsistent (diff={difference:.4f} km/s)"

    print("[PASS] Velocity magnitude consistency PASSED")


def test_distance_magnitude_consistency():
    """
    Test that distance from sun matches position vector magnitude.

    distance_from_sun should equal sqrt(x^2 + y^2 + z^2) in AU.
    """
    print("\n=== Test 6: Distance Magnitude Consistency ===")

    import math
    service = AstronomicalService()
    positions = service.get_positions_at_time()

    AU_TO_MKM = 149.597871  # Conversion factor

    for body in positions:
        # Calculate distance from position coordinates (convert Mkm to AU)
        x_au = body.x / AU_TO_MKM
        y_au = body.y / AU_TO_MKM
        z_au = body.z / AU_TO_MKM
        calculated_distance = math.sqrt(x_au**2 + y_au**2 + z_au**2)

        reported_distance = body.distance_from_sun_au
        difference = abs(calculated_distance - reported_distance)

        print(f"{body.name:<12} Calculated: {calculated_distance:.4f} AU, "
              f"Reported: {reported_distance:.4f} AU, Diff: {difference:.6f}")

        # Allow small numerical errors (0.001 AU tolerance)
        assert difference < 0.001, \
            f"{body.name}: Distance from sun inconsistent (diff={difference:.6f} AU)"

    print("[PASS] Distance magnitude consistency PASSED")


def test_orbital_velocity_ranges():
    """
    Test that orbital velocities are within expected ranges for each planet.

    Reference values (approximate mean):
    - Mercury: 47.4 km/s
    - Venus: 35.0 km/s
    - Earth: 29.8 km/s
    - Mars: 24.1 km/s
    - Jupiter: 13.1 km/s
    - Saturn: 9.7 km/s
    - Uranus: 6.8 km/s
    - Neptune: 5.4 km/s
    """
    print("\n=== Test 7: Orbital Velocity Ranges ===")

    service = AstronomicalService()
    positions = service.get_positions_at_time()

    # Expected ranges (mean ± 20% tolerance for elliptical orbits)
    expected_ranges = {
        "Mercury": (38, 58),
        "Venus": (28, 42),
        "Earth": (24, 36),
        "Mars": (19, 29),
        "Jupiter": (10, 16),
        "Saturn": (8, 12),
        "Uranus": (5, 9),
        "Neptune": (4, 7)
    }

    print(f"\n{'Body':<12} {'Velocity (km/s)':<18} {'Expected Range':<20} {'Status'}")
    print("-" * 70)

    for body in positions:
        if body.name in expected_ranges:
            min_v, max_v = expected_ranges[body.name]
            velocity = body.velocity_magnitude_kms

            status = "[PASS]" if min_v <= velocity <= max_v else "[FAIL]"
            print(f"{body.name:<12} {velocity:<18.2f} [{min_v}, {max_v}]"
                  f"{'':<10} {status}")

            assert min_v <= velocity <= max_v, \
                f"{body.name} velocity {velocity:.2f} km/s outside expected range [{min_v}, {max_v}]"

    print("\n[PASS] Orbital velocity ranges validation PASSED")


def test_fallback_data_completeness():
    """
    Test that fallback data also includes velocity and distance fields.

    Even if Skyfield fails, fallback data should provide reasonable values.
    """
    print("\n=== Test 8: Fallback Data Completeness ===")

    service = AstronomicalService()
    # Force fallback by setting ephemeris to None
    service.ephemeris = None

    positions = service.get_positions_at_time()

    assert len(positions) > 0, "Fallback should return some positions"

    for body in positions:
        # Check that all fields are present
        assert hasattr(body, 'vx'), f"{body.name} missing vx field"
        assert hasattr(body, 'vy'), f"{body.name} missing vy field"
        assert hasattr(body, 'vz'), f"{body.name} missing vz field"
        assert hasattr(body, 'velocity_magnitude_kms'), f"{body.name} missing velocity_magnitude_kms"
        assert hasattr(body, 'distance_from_sun_au'), f"{body.name} missing distance_from_sun_au"
        assert hasattr(body, 'distance_from_earth_au'), f"{body.name} missing distance_from_earth_au"

        print(f"{body.name:<12} v={body.velocity_magnitude_kms:.2f} km/s, "
              f"d_sun={body.distance_from_sun_au:.4f} AU")

    print("[PASS] Fallback data completeness PASSED")


def run_all_tests():
    """Run all test functions."""
    print("=" * 80)
    print("COSMOS-OS Extended Data Validation Tests")
    print("=" * 80)

    tests = [
        test_earth_velocity,
        test_distance_from_sun,
        test_distance_from_earth,
        test_all_bodies_have_velocity,
        test_velocity_magnitude_consistency,
        test_distance_magnitude_consistency,
        test_orbital_velocity_ranges,
        test_fallback_data_completeness
    ]

    passed = 0
    failed = 0

    for test_func in tests:
        try:
            test_func()
            passed += 1
        except AssertionError as e:
            print(f"\n[FAIL] {test_func.__name__}")
            print(f"   Error: {e}")
            failed += 1
        except Exception as e:
            print(f"\n[ERROR] in {test_func.__name__}: {e}")
            failed += 1

    print("\n" + "=" * 80)
    print(f"Test Results: {passed} passed, {failed} failed out of {len(tests)} total")
    print("=" * 80)

    return failed == 0


if __name__ == "__main__":
    success = run_all_tests()
    sys.exit(0 if success else 1)
