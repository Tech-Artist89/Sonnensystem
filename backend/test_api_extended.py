"""
Quick API test for extended data
"""
import requests
import json
from datetime import datetime

# Test current time
print("=" * 80)
print("API Test: Extended Data (Current Time)")
print("=" * 80)

response = requests.get("http://127.0.0.1:8000/api/v1/positions")
data = response.json()

print(f"\nResponse metadata:")
print(f"  Count: {data['count']}")
print(f"  Timestamp: {data['timestamp']}")
print(f"  Computation time: {data['computation_time_ms']:.2f} ms")
print(f"  Data source: {data['data_source']}")

print(f"\n{'Body':<12} {'Speed (km/s)':<15} {'d_sun (AU)':<12} {'d_earth (AU)':<12}")
print("-" * 80)

for body in data['data']:
    print(f"{body['name']:<12} "
          f"{body['velocity_magnitude_kms']:<15.2f} "
          f"{body['distance_from_sun_au']:<12.4f} "
          f"{body['distance_from_earth_au']:<12.4f}")

# Test specific timestamp (2024-01-01)
print("\n" + "=" * 80)
print("API Test: Extended Data (2024-01-01)")
print("=" * 80)

response = requests.get("http://127.0.0.1:8000/api/v1/positions?timestamp=1704067200")
data = response.json()

earth = next(b for b in data['data'] if b['name'] == 'Earth')
print(f"\nEarth at 2024-01-01:")
print(f"  Position: ({earth['x']:.2f}, {earth['y']:.2f}, {earth['z']:.2f}) Mkm")
print(f"  Velocity: ({earth['vx']:.2f}, {earth['vy']:.2f}, {earth['vz']:.2f}) km/s")
print(f"  Speed: {earth['velocity_magnitude_kms']:.2f} km/s")
print(f"  Distance from Sun: {earth['distance_from_sun_au']:.4f} AU")
print(f"  Distance from Earth: {earth['distance_from_earth_au']:.4f} AU (should be 0)")

print("\n" + "=" * 80)
print("Test completed successfully!")
print("=" * 80)
