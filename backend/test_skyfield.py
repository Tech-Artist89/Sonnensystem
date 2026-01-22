"""
Test script for Skyfield integration
Tests the AstronomicalService directly
"""

import sys
import logging
from pathlib import Path

# Add backend/app to path
sys.path.insert(0, str(Path(__file__).parent))

from app.services import AstronomicalService

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

def main():
    print("\n" + "="*80)
    print("COSMOS-OS Skyfield Integration Test")
    print("="*80 + "\n")

    # Initialize service
    print("Initializing AstronomicalService...")
    service = AstronomicalService()

    # Test current time positions
    print("\nComputing positions for current time...")
    positions = service.get_positions_at_time()

    print(f"\nComputed {len(positions)} celestial body positions:\n")

    for pos in positions:
        print(f"  {pos.name:10s} | X: {pos.x:10.2f} Mkm | Y: {pos.y:10.2f} Mkm | Z: {pos.z:10.2f} Mkm")

    print("\n" + "="*80)
    print("Test completed successfully!")
    print("="*80 + "\n")

if __name__ == "__main__":
    main()
