import {
  Component,
  inject,
  effect,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { UniverseService } from '../../services/universe.service';
import { CelestialBody } from '../../models/celestial-body.interface';
import gsap from 'gsap';

/**
 * PlanetInfoComponent
 * Glassmorphism sidebar displaying detailed information about selected celestial bodies
 * Slides in from right with smooth animations
 */
@Component({
  selector: 'app-planet-info',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './planet-info.component.html',
  styleUrl: './planet-info.component.css'
})
export class PlanetInfoComponent {
  private readonly universeService = inject(UniverseService);

  // Component visibility state
  readonly isVisible = signal<boolean>(false);

  // Current selected body
  readonly selectedBody = computed(() => this.universeService.selectedBody());

  // Calculated distance to Earth (in AU)
  readonly distanceToEarth = computed(() => {
    const body = this.selectedBody();
    if (!body) return null;

    const bodies = this.universeService.celestialBodies();
    const earth = bodies.find(b => b.name === 'Earth');

    if (!earth || body.name === 'Earth') return null;

    // Calculate 3D distance in million km
    const dx = body.x - earth.x;
    const dy = body.y - earth.y;
    const dz = body.z - earth.z;
    const distanceMillionKm = Math.sqrt(dx * dx + dy * dy + dz * dz);

    // Convert to AU (1 AU = 149.6 million km)
    const distanceAU = distanceMillionKm / 149.6;

    return distanceAU;
  });

  // Calculate velocity magnitude from vx, vy, vz
  readonly velocity = computed(() => {
    const body = this.selectedBody();
    if (!body || !body.vx || !body.vy || !body.vz) return null;

    const velocityKmPerS = Math.sqrt(
      body.vx * body.vx +
      body.vy * body.vy +
      body.vz * body.vz
    );

    return velocityKmPerS;
  });

  // Distance from Sun (in AU)
  readonly distanceFromSun = computed(() => {
    const body = this.selectedBody();
    if (!body) return null;

    // Calculate 3D distance from origin (Sun is at 0,0,0)
    const distanceMillionKm = Math.sqrt(
      body.x * body.x +
      body.y * body.y +
      body.z * body.z
    );

    // Convert to AU
    const distanceAU = distanceMillionKm / 149.6;

    return distanceAU;
  });

  // Hardcoded mass data (until backend provides it from database)
  private readonly massData: Record<string, number> = {
    'Sun': 1.989e30,
    'Mercury': 3.285e23,
    'Venus': 4.867e24,
    'Earth': 5.972e24,
    'Mars': 6.39e23,
    'Jupiter': 1.898e27,
    'Saturn': 5.683e26,
    'Uranus': 8.681e25,
    'Neptune': 1.024e26,
    'Moon': 7.342e22
  };

  // Hardcoded orbital period data (until backend provides it from database)
  private readonly orbitalPeriodData: Record<string, number> = {
    'Mercury': 88,
    'Venus': 225,
    'Earth': 365,
    'Mars': 687,
    'Jupiter': 4333,
    'Saturn': 10759,
    'Uranus': 30687,
    'Neptune': 60190,
    'Moon': 27.3
  };

  // Get mass for current body (with fallback)
  readonly mass = computed(() => {
    const body = this.selectedBody();
    if (!body) return 0;
    return body.mass_kg ?? this.massData[body.name] ?? 0;
  });

  // Get orbital period for current body (with fallback)
  readonly orbitalPeriod = computed(() => {
    const body = this.selectedBody();
    if (!body) return undefined;
    return body.orbital_period_days ?? this.orbitalPeriodData[body.name];
  });

  // Animation reference for cleanup
  private slideAnimation: gsap.core.Tween | null = null;

  constructor() {
    // Effect to watch for selection changes
    effect(() => {
      const body = this.selectedBody();

      if (body) {
        this.showPlanetInfo();
      } else {
        this.hidePlanetInfo();
      }
    });
  }

  /**
   * Animates the sidebar into view from the right
   */
  private showPlanetInfo(): void {
    this.isVisible.set(true);

    // Wait for DOM to update
    setTimeout(() => {
      const element = document.querySelector('.planet-info-sidebar');
      if (!element) return;

      // Kill any existing animation
      if (this.slideAnimation) {
        this.slideAnimation.kill();
      }

      // Slide in animation
      this.slideAnimation = gsap.fromTo(
        element,
        {
          x: 350,
          opacity: 0
        },
        {
          x: 0,
          opacity: 1,
          duration: 0.5,
          ease: 'power2.out'
        }
      );
    }, 0);
  }

  /**
   * Animates the sidebar out of view to the right
   */
  private hidePlanetInfo(): void {
    const element = document.querySelector('.planet-info-sidebar');
    if (!element) {
      this.isVisible.set(false);
      return;
    }

    // Kill any existing animation
    if (this.slideAnimation) {
      this.slideAnimation.kill();
    }

    // Slide out animation
    this.slideAnimation = gsap.to(element, {
      x: 350,
      opacity: 0,
      duration: 0.4,
      ease: 'power2.in',
      onComplete: () => {
        this.isVisible.set(false);
      }
    });
  }

  /**
   * Closes the sidebar (deselects the planet)
   */
  close(): void {
    this.universeService.selectBody(null);
  }

  /**
   * Formats large numbers with exponential notation
   */
  formatMass(mass: number): string {
    if (mass >= 1e24) {
      const exponent = Math.floor(Math.log10(mass));
      const mantissa = (mass / Math.pow(10, exponent)).toFixed(2);
      return `${mantissa}×10²⁴ kg`;
    }
    return mass.toExponential(2) + ' kg';
  }

  /**
   * Formats radius with thousand separators
   */
  formatRadius(radius: number): string {
    return radius.toLocaleString('de-DE') + ' km';
  }

  /**
   * Formats orbital period in days
   */
  formatOrbitalPeriod(period: number | undefined): string {
    if (!period) return 'N/A';
    return period.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Tage';
  }

  /**
   * Formats distance in AU with 2 decimal places
   */
  formatDistance(distance: number | null): string {
    if (distance === null) return 'N/A';
    return distance.toFixed(2) + ' AU';
  }

  /**
   * Formats velocity in km/s with 2 decimal places
   */
  formatVelocity(velocity: number | null): string {
    if (velocity === null) return 'N/A';
    return velocity.toFixed(2) + ' km/s';
  }

  /**
   * Opens 3D model view (placeholder for future feature)
   */
  open3DModel(): void {
    console.log('3D Model view - coming soon!');
    // TODO: Implement 3D model viewer modal
  }
}
