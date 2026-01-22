import { Injectable, inject } from '@angular/core';
import * as THREE from 'three';
import { ApiService } from './api.service';
import { OrbitPathResponse, CelestialBody } from '../models/celestial-body.interface';

/**
 * OrbitService
 * Manages orbital path visualization for celestial bodies
 * Handles loading, rendering, and visibility toggling of orbit lines
 */
@Injectable({
  providedIn: 'root'
})
export class OrbitService {
  private readonly apiService = inject(ApiService);

  // Map of body name to orbit line
  private orbitLines: Map<string, THREE.Line> = new Map();

  // Map of body name to body color
  private readonly BODY_COLORS: { [key: string]: string } = {
    'Mercury': '#8C7853',
    'Venus': '#FFC649',
    'Earth': '#4169E1',
    'Mars': '#CD5C5C',
    'Jupiter': '#DAA520',
    'Saturn': '#F4A460',
    'Uranus': '#4FD0E0',
    'Neptune': '#4169E1'
  };

  // Distance scaling configuration (must match UniverseComponent)
  private readonly DISTANCE_BASE_SCALE = 2.2;
  private readonly USE_NONLINEAR_DISTANCE = true;
  private readonly INNER_PLANET_THRESHOLD = 400;

  /**
   * Loads orbital path for a celestial body from the backend
   * and creates a Three.js Line object
   *
   * @param bodyName - Name of the celestial body
   * @param durationDays - Duration in days (default: 365)
   * @param numPoints - Number of sample points (default: 150)
   * @returns Promise resolving to THREE.Line
   */
  async loadOrbitForBody(
    bodyName: string,
    durationDays: number = 365,
    numPoints: number = 150
  ): Promise<THREE.Line> {
    // Check if orbit already exists
    if (this.orbitLines.has(bodyName)) {
      console.log(`⚠️ Orbit for ${bodyName} already loaded`);
      return this.orbitLines.get(bodyName)!;
    }

    console.log(`🛸 Loading orbit for ${bodyName}...`);

    try {
      // Fetch orbit data from backend
      const orbitData: OrbitPathResponse = await this.apiService
        .getOrbitPath(bodyName, durationDays, numPoints)
        .toPromise() as OrbitPathResponse;

      console.log(
        `  ✓ Received ${orbitData.num_points} orbit points for ${bodyName} ` +
        `(${orbitData.computation_time_ms?.toFixed(2)}ms)`
      );

      // Convert orbit points to Three.js Vector3 array with non-linear scaling
      const points = orbitData.points.map(p => {
        const scaled = this.scalePosition(p.x, p.y, p.z);
        return new THREE.Vector3(scaled.x, scaled.y, scaled.z);
      });

      // Create BufferGeometry from points
      const geometry = new THREE.BufferGeometry().setFromPoints(points);

      // Create material with body color and transparency
      const color = this.BODY_COLORS[bodyName] || '#FFFFFF';
      const material = new THREE.LineBasicMaterial({
        color: new THREE.Color(color),
        opacity: 0.4,
        transparent: true,
        depthWrite: false  // Prevent z-fighting issues
      });

      // Create Line mesh
      const line = new THREE.Line(geometry, material);
      line.name = `orbit-${bodyName}`;
      line.renderOrder = -1;  // Render behind planets

      // Store in map
      this.orbitLines.set(bodyName, line);

      console.log(`✅ Orbit loaded for ${bodyName}`);
      return line;

    } catch (error) {
      console.error(`❌ Failed to load orbit for ${bodyName}:`, error);
      throw error;
    }
  }

  /**
   * Creates a simple circular orbit at a given radius
   * Used for planets where full orbit calculation would take too long
   *
   * @param bodyName - Name of the celestial body
   * @param radiusMillionKm - Orbital radius in million km
   * @param points - Number of points for the circle
   * @returns THREE.Line representing a perfect circle
   */
  createCircularOrbit(bodyName: string, radiusMillionKm: number, points: number = 200): THREE.Line {
    console.log(`🔄 Creating circular orbit for ${bodyName} at ${radiusMillionKm.toFixed(1)} million km`);

    const orbitPoints: THREE.Vector3[] = [];

    // Create circle in XZ plane (Y = 0)
    for (let i = 0; i <= points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const x = Math.cos(angle) * radiusMillionKm;
      const z = Math.sin(angle) * radiusMillionKm;

      // Apply same scaling as planets
      const scaled = this.scalePosition(x, 0, z);
      orbitPoints.push(new THREE.Vector3(scaled.x, scaled.y, scaled.z));
    }

    // Create BufferGeometry from points
    const geometry = new THREE.BufferGeometry().setFromPoints(orbitPoints);

    // Create material with body color and transparency
    const color = this.BODY_COLORS[bodyName] || '#FFFFFF';
    const material = new THREE.LineBasicMaterial({
      color: new THREE.Color(color),
      opacity: 0.4,
      transparent: true,
      depthWrite: false
    });

    // Create Line mesh
    const line = new THREE.Line(geometry, material);
    line.name = `orbit-${bodyName}`;
    line.renderOrder = -1;

    // Store in map
    this.orbitLines.set(bodyName, line);

    return line;
  }

  /**
   * Loads orbital paths based on AVERAGE orbital radii with proper scaling
   * Uses same scaling as planets to ensure consistency
   *
   * @param meshes - Array of planet meshes (not used but kept for compatibility)
   * @returns Promise resolving to array of THREE.Line objects
   */
  async loadAllOrbitsFromMeshes(meshes: THREE.Mesh[]): Promise<THREE.Line[]> {
    console.log('🛸 Creating orbital paths with average orbital radii...');

    const orbits: THREE.Line[] = [];

    // Average orbital radii in million km (from NASA data)
    const orbitalData: { [key: string]: number } = {
      'Mercury': 57.9,
      'Venus': 108.2,
      'Earth': 149.6,
      'Mars': 227.9,
      'Jupiter': 778.5,
      'Saturn': 1432.0,
      'Uranus': 2867.0,
      'Neptune': 4515.0
    };

    for (const [planetName, radiusMillionKm] of Object.entries(orbitalData)) {
      // Apply SAME scaling as planets use
      const scaledPos = this.scalePosition(radiusMillionKm, 0, 0);
      const scaledRadius = Math.abs(scaledPos.x); // Distance from origin after scaling
      const points = radiusMillionKm < 400 ? 250 : 200;

      console.log(`  ${planetName}: ${radiusMillionKm.toFixed(1)} million km → ${scaledRadius.toFixed(1)} units`);

      // Create orbit using scaled radius
      const orbit = this.createCircularOrbitScaled(planetName, scaledRadius, points);
      orbits.push(orbit);
    }

    console.log(`✅ Created ${orbits.length} circular orbital paths`);
    return orbits;
  }

  /**
   * Creates a circular orbit using already-scaled radius
   * No additional scaling applied
   */
  private createCircularOrbitScaled(bodyName: string, scaledRadius: number, points: number = 200): THREE.Line {
    const orbitPoints: THREE.Vector3[] = [];

    // Create circle in XZ plane (Y = 0) using the scaled radius directly
    for (let i = 0; i <= points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const x = Math.cos(angle) * scaledRadius;
      const z = Math.sin(angle) * scaledRadius;

      orbitPoints.push(new THREE.Vector3(x, 0, z));
    }

    // Create BufferGeometry from points
    const geometry = new THREE.BufferGeometry().setFromPoints(orbitPoints);

    // Create material with body color and transparency
    const color = this.BODY_COLORS[bodyName] || '#FFFFFF';
    const material = new THREE.LineBasicMaterial({
      color: new THREE.Color(color),
      opacity: 0.4,
      transparent: true,
      depthWrite: false
    });

    // Create Line mesh
    const line = new THREE.Line(geometry, material);
    line.name = `orbit-${bodyName}`;
    line.renderOrder = -1;

    // Store in map
    this.orbitLines.set(bodyName, line);

    return line;
  }

  /**
   * Toggles visibility of a specific orbit
   *
   * @param bodyName - Name of the celestial body
   * @param visible - Visibility state
   */
  toggleOrbitVisibility(bodyName: string, visible: boolean): void {
    const orbitLine = this.orbitLines.get(bodyName);
    if (orbitLine) {
      orbitLine.visible = visible;
      console.log(`🔄 Orbit for ${bodyName}: ${visible ? 'visible' : 'hidden'}`);
    } else {
      console.warn(`⚠️ No orbit found for ${bodyName}`);
    }
  }

  /**
   * Toggles visibility of all orbits
   *
   * @param visible - Visibility state
   */
  toggleAllOrbits(visible: boolean): void {
    this.orbitLines.forEach((line, bodyName) => {
      line.visible = visible;
    });
    console.log(`🔄 All orbits: ${visible ? 'visible' : 'hidden'}`);
  }

  /**
   * Removes a specific orbit from memory
   *
   * @param bodyName - Name of the celestial body
   */
  removeOrbit(bodyName: string): void {
    const orbitLine = this.orbitLines.get(bodyName);
    if (orbitLine) {
      // Dispose of geometry and material to prevent memory leaks
      if (orbitLine.geometry) {
        orbitLine.geometry.dispose();
      }
      if (orbitLine.material) {
        if (Array.isArray(orbitLine.material)) {
          orbitLine.material.forEach(mat => mat.dispose());
        } else {
          orbitLine.material.dispose();
        }
      }
      this.orbitLines.delete(bodyName);
      console.log(`🗑️ Removed orbit for ${bodyName}`);
    }
  }

  /**
   * Removes all orbits from memory
   */
  removeAllOrbits(): void {
    this.orbitLines.forEach((_, bodyName) => {
      this.removeOrbit(bodyName);
    });
    console.log('🗑️ Removed all orbits');
  }

  /**
   * Gets orbit line for a specific body
   *
   * @param bodyName - Name of the celestial body
   * @returns THREE.Line or undefined
   */
  getOrbitLine(bodyName: string): THREE.Line | undefined {
    return this.orbitLines.get(bodyName);
  }

  /**
   * Checks if orbit is loaded for a body
   *
   * @param bodyName - Name of the celestial body
   * @returns true if orbit is loaded
   */
  hasOrbit(bodyName: string): boolean {
    return this.orbitLines.has(bodyName);
  }

  /**
   * Gets all loaded orbit lines
   *
   * @returns Array of THREE.Line objects
   */
  getAllOrbitLines(): THREE.Line[] {
    return Array.from(this.orbitLines.values());
  }

  /**
   * Cleanup method for disposal
   * Should be called when the service is no longer needed
   */
  dispose(): void {
    this.removeAllOrbits();
  }

  /**
   * Scales a 3D position vector using hybrid distance scaling
   * Must match the scaling used in UniverseComponent
   * @param x - X coordinate in million km
   * @param y - Y coordinate in million km
   * @param z - Z coordinate in million km
   * @returns Scaled position as {x, y, z}
   */
  private scalePosition(x: number, y: number, z: number): { x: number, y: number, z: number } {
    if (!this.USE_NONLINEAR_DISTANCE) {
      return { x: x * 0.1, y: y * 0.1, z: z * 0.1 };
    }

    // Calculate distance from origin (sun at 0,0,0)
    const distance = Math.sqrt(x * x + y * y + z * z);

    if (distance === 0) {
      return { x: 0, y: 0, z: 0 };
    }

    // Calculate scaled distance using hybrid approach
    let scaledDistance: number;

    if (distance <= this.INNER_PLANET_THRESHOLD) {
      // Inner planets: nearly linear (power 0.85)
      scaledDistance = Math.pow(distance, 0.85) * this.DISTANCE_BASE_SCALE;
    } else {
      // Outer planets: logarithmic compression
      const innerScaled = Math.pow(this.INNER_PLANET_THRESHOLD, 0.85) * this.DISTANCE_BASE_SCALE;
      const excessDistance = distance - this.INNER_PLANET_THRESHOLD;
      const compressedExcess = Math.pow(excessDistance, 0.6) * this.DISTANCE_BASE_SCALE * 0.8;
      scaledDistance = innerScaled + compressedExcess;
    }

    // Maintain direction, apply scaled distance
    const scale = scaledDistance / distance;

    return {
      x: x * scale,
      y: y * scale,
      z: z * scale
    };
  }
}
