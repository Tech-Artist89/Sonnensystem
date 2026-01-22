import {
  Component,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CelestialBody } from '../../models/celestial-body.interface';

/**
 * TooltipComponent
 * Compact glassmorphism tooltip that follows mouse cursor
 * Displays name and distance to Earth for hovered celestial bodies
 */
@Component({
  selector: 'app-tooltip',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tooltip.component.html',
  styleUrl: './tooltip.component.css'
})
export class TooltipComponent {
  // Tooltip visibility
  readonly isVisible = signal<boolean>(false);

  // Current hovered body
  readonly hoveredBody = signal<CelestialBody | null>(null);

  // Mouse position
  readonly mouseX = signal<number>(0);
  readonly mouseY = signal<number>(0);

  // Calculated distance to Earth (in AU)
  readonly distanceToEarth = computed(() => {
    const body = this.hoveredBody();
    if (!body) return null;

    // Calculate 3D distance
    const distanceMillionKm = Math.sqrt(
      body.x * body.x +
      body.y * body.y +
      body.z * body.z
    );

    // Convert to AU (1 AU = 149.6 million km)
    const distanceAU = distanceMillionKm / 149.6;

    return distanceAU;
  });

  /**
   * Shows tooltip at given position with body data
   */
  show(body: CelestialBody, x: number, y: number): void {
    this.hoveredBody.set(body);
    this.mouseX.set(x);
    this.mouseY.set(y);
    this.isVisible.set(true);
  }

  /**
   * Hides tooltip
   */
  hide(): void {
    this.isVisible.set(false);
    this.hoveredBody.set(null);
  }

  /**
   * Updates tooltip position (for mouse move tracking)
   */
  updatePosition(x: number, y: number): void {
    this.mouseX.set(x);
    this.mouseY.set(y);
  }

  /**
   * Formats distance in AU with 2 decimal places
   */
  formatDistance(distance: number | null): string {
    if (distance === null) return 'N/A';
    if (distance < 0.01) return '< 0.01 AU';
    return distance.toFixed(2) + ' AU';
  }
}
