import { Component, inject, computed, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UniverseService } from '../../services/universe.service';

/**
 * TimeControlComponent
 * Provides a compact UI for controlling simulation time
 * Position: bottom-center of viewport
 * Features: Play/Pause, Speed control, Date display, Reset
 */
@Component({
  selector: 'app-time-control',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './time-control.component.html',
  styleUrl: './time-control.component.css'
})
export class TimeControlComponent {
  private readonly universeService = inject(UniverseService);

  // Output event for orbit toggle
  readonly onOrbitToggle = output<void>();

  // Orbit visibility state
  orbitsVisible = true;

  // ===========================
  // Speed Levels Configuration
  // ===========================

  readonly SPEED_LEVELS = [
    { value: 0, label: 'Pause' },
    { value: 1, label: '1x' },
    { value: 10, label: '10x' },
    { value: 100, label: '100x' },
    { value: 1000, label: '1000x' },
    { value: 10000, label: '10,000x' }
  ];

  // ===========================
  // Exposed Signals for Template
  // ===========================

  readonly isPaused = this.universeService.isPaused;
  readonly timeSpeed = this.universeService.timeSpeed;
  readonly formattedDate = this.universeService.formattedSimulationDate;

  /**
   * Computed: Current speed level label for display
   */
  readonly currentSpeedLabel = computed(() => {
    const speed = this.timeSpeed();
    const level = this.SPEED_LEVELS.find(l => l.value === speed);
    return level ? level.label : `${speed}x`;
  });

  /**
   * Computed: Can we go faster?
   */
  readonly canIncreaseSpeed = computed(() => {
    const currentSpeed = this.timeSpeed();
    const currentIndex = this.SPEED_LEVELS.findIndex(l => l.value === currentSpeed);
    return currentIndex < this.SPEED_LEVELS.length - 1;
  });

  /**
   * Computed: Can we go slower?
   */
  readonly canDecreaseSpeed = computed(() => {
    const currentSpeed = this.timeSpeed();
    const currentIndex = this.SPEED_LEVELS.findIndex(l => l.value === currentSpeed);
    return currentIndex > 1; // Index 0 is pause, so we can decrease from index 1
  });

  // ===========================
  // UI Actions
  // ===========================

  /**
   * Toggles play/pause
   */
  togglePlayPause(): void {
    if (this.isPaused()) {
      this.universeService.resumeTimeSimulation();
    } else {
      this.universeService.pauseTimeSimulation();
    }
  }

  /**
   * Increases simulation speed (forward/faster)
   */
  increaseSpeed(): void {
    const currentSpeed = this.timeSpeed();
    const currentIndex = this.SPEED_LEVELS.findIndex(l => l.value === currentSpeed);

    if (currentIndex < this.SPEED_LEVELS.length - 1) {
      const nextSpeed = this.SPEED_LEVELS[currentIndex + 1].value;
      this.universeService.setTimeSpeed(nextSpeed);
    }
  }

  /**
   * Decreases simulation speed (backward/slower)
   */
  decreaseSpeed(): void {
    const currentSpeed = this.timeSpeed();
    const currentIndex = this.SPEED_LEVELS.findIndex(l => l.value === currentSpeed);

    if (currentIndex > 1) {
      const prevSpeed = this.SPEED_LEVELS[currentIndex - 1].value;
      this.universeService.setTimeSpeed(prevSpeed);
    }
  }

  /**
   * Resets time to current real time
   */
  resetTime(): void {
    this.universeService.resetTimeToNow();
  }

  /**
   * Play backward (negative time speed)
   * Note: This requires backend support for negative time
   */
  playBackward(): void {
    const currentSpeed = Math.abs(this.timeSpeed());
    this.universeService.setTimeSpeed(-currentSpeed);
  }

  /**
   * Play forward (positive time speed)
   */
  playForward(): void {
    const currentSpeed = Math.abs(this.timeSpeed());
    this.universeService.setTimeSpeed(currentSpeed);
  }

  /**
   * Toggles orbit visibility
   */
  toggleOrbits(): void {
    this.orbitsVisible = !this.orbitsVisible;
    this.onOrbitToggle.emit();
  }
}
