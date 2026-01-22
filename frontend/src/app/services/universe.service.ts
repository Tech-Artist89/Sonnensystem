import { Injectable, signal, computed, inject } from '@angular/core';
import * as THREE from 'three';
import { CelestialBody } from '../models/celestial-body.interface';
import { ApiService } from './api.service';

/**
 * UniverseService
 * Manages Three.js scene state and celestial body data using Angular Signals
 * This service acts as the central state management for the 3D universe
 */
@Injectable({
  providedIn: 'root'
})
export class UniverseService {
  private readonly apiService = inject(ApiService);

  // ===========================
  // Signals for Reactive State
  // ===========================

  /**
   * Currently selected celestial body (for future HUD display)
   */
  readonly selectedBody = signal<CelestialBody | null>(null);

  /**
   * Current simulation time (for time-travel feature)
   * Represented as Unix timestamp in milliseconds
   */
  readonly simulationTime = signal<number>(Date.now());

  /**
   * Time speed multiplier (0 = paused, 1 = realtime, 10 = 10x speed, etc.)
   */
  readonly timeSpeed = signal<number>(1);

  /**
   * Is the time simulation paused?
   */
  readonly isPaused = signal<boolean>(false);

  /**
   * All celestial bodies loaded from the backend
   */
  readonly celestialBodies = signal<CelestialBody[]>([]);

  /**
   * Loading state for async operations
   */
  readonly isLoading = signal<boolean>(false);

  /**
   * Error state for API failures
   */
  readonly error = signal<string | null>(null);

  // ===========================
  // Computed Signals
  // ===========================

  /**
   * Computed: Total number of celestial bodies
   */
  readonly bodyCount = computed(() => this.celestialBodies().length);

  /**
   * Computed: Is a body currently selected?
   */
  readonly hasSelection = computed(() => this.selectedBody() !== null);

  /**
   * Computed: Formatted simulation date for display
   */
  readonly formattedSimulationDate = computed(() => {
    return this.formatSimulationDate(this.simulationTime());
  });

  // ===========================
  // Three.js Scene Management
  // ===========================

  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private renderer: THREE.WebGLRenderer | null = null;

  // ===========================
  // Time Simulation State
  // ===========================

  private lastUpdateTime: number = 0;
  private timeAnimationFrameId: number | null = null;

  /**
   * Initializes the Three.js scene (called by UniverseComponent)
   */
  initializeScene(canvas: HTMLCanvasElement): {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
  } {
    // Create scene with black background
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);

    // Create perspective camera
    // FOV: 75, Aspect: will be updated on resize, Near: 0.1, Far: 100000
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      100000
    );
    // Position camera to view entire solar system
    // Above (y: 400) and back (z: 800) for good overview with larger planets
    this.camera.position.set(0, 400, 800);
    this.camera.lookAt(0, 0, 0); // Look at center (Sun)

    // Create WebGL renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);

    // Add axes helper for debugging (temporary)
    const axesHelper = new THREE.AxesHelper(1000);
    this.scene.add(axesHelper);

    return {
      scene: this.scene,
      camera: this.camera,
      renderer: this.renderer
    };
  }

  /**
   * Loads celestial body positions from the backend API
   */
  async loadCelestialBodies(): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);

    try {
      const bodies = await new Promise<CelestialBody[]>((resolve, reject) => {
        this.apiService.getCelestialPositions().subscribe({
          next: (data) => resolve(data),
          error: (err) => reject(err)
        });
      });

      // Enrich data: define parent-child relationships and physical properties
      const rotationData: { [key: string]: number } = {
        'Mercury': 58.65,
        'Venus': -243, // Retrograde rotation
        'Earth': 0.997,
        'Moon': 27.322, // Synchronous rotation
        'Mars': 1.03,
        'Jupiter': 0.41,
        'Saturn': 0.44,
        'Uranus': -0.72, // Retrograde rotation
        'Neptune': 0.67
      };

      bodies.forEach(body => {
        if (body.name === 'Moon') {
          body.parent = 'Earth';
        }
        if (rotationData[body.name]) {
          body.rotationPeriodDays = rotationData[body.name];
        }
      });

      this.celestialBodies.set(bodies);
      console.log(`✅ Loaded ${bodies.length} celestial bodies`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error loading celestial bodies';
      this.error.set(errorMessage);
      console.error('❌ Error loading celestial bodies:', errorMessage);
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Selects a celestial body (for future HUD interaction)
   */
  selectBody(body: CelestialBody | null): void {
    this.selectedBody.set(body);
    console.log('Selected body:', body?.name ?? 'None');
  }

  /**
   * Updates the simulation time (for manual time-travel)
   */
  setSimulationTime(timestamp: number): void {
    this.simulationTime.set(timestamp);
  }

  /**
   * Starts the time simulation animation loop
   */
  startTimeSimulation(): void {
    if (this.timeAnimationFrameId !== null) {
      return; // Already running
    }

    this.isPaused.set(false);
    this.lastUpdateTime = performance.now();

    const updateTime = () => {
      this.timeAnimationFrameId = requestAnimationFrame(updateTime);

      if (!this.isPaused()) {
        const now = performance.now();
        const deltaMs = now - this.lastUpdateTime;
        this.lastUpdateTime = now;

        this.updateSimulationTime(deltaMs);
      }
    };

    updateTime();
    console.log('⏱️ Time simulation started');
  }

  /**
   * Pauses the time simulation
   */
  pauseTimeSimulation(): void {
    this.isPaused.set(true);
    console.log('⏸️ Time simulation paused');
  }

  /**
   * Resumes the time simulation
   */
  resumeTimeSimulation(): void {
    this.isPaused.set(false);
    this.lastUpdateTime = performance.now(); // Reset to prevent large delta
    console.log('▶️ Time simulation resumed');
  }

  /**
   * Sets the time speed multiplier
   * @param speed - Speed multiplier (0 = pause, 1 = realtime, 10 = 10x, etc.)
   */
  setTimeSpeed(speed: number): void {
    this.timeSpeed.set(speed);

    if (speed === 0) {
      this.pauseTimeSimulation();
    } else if (this.isPaused()) {
      this.resumeTimeSimulation();
    }

    console.log(`⏩ Time speed set to ${speed}x`);
  }

  /**
   * Resets the simulation time to current real time
   */
  resetTimeToNow(): void {
    this.simulationTime.set(Date.now());
    console.log('🔄 Time reset to now');
  }

  /**
   * Updates the simulation time based on elapsed time and speed
   * @param deltaMs - Elapsed time in milliseconds since last update
   */
  updateSimulationTime(deltaMs: number): void {
    const speed = this.timeSpeed();
    const currentTime = this.simulationTime();
    const newTime = currentTime + (deltaMs * speed);

    this.simulationTime.set(newTime);
  }

  /**
   * Formats a timestamp for display in the UI
   * @param timestamp - Unix timestamp in milliseconds
   * @returns Formatted date string in German locale
   */
  formatSimulationDate(timestamp: number): string {
    return new Date(timestamp).toLocaleDateString('de-DE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Updates camera aspect ratio on window resize
   */
  onWindowResize(): void {
    if (this.camera && this.renderer) {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
  }

  /**
   * Cleanup method to dispose of Three.js resources
   */
  dispose(): void {
    // Stop time simulation
    if (this.timeAnimationFrameId !== null) {
      cancelAnimationFrame(this.timeAnimationFrameId);
      this.timeAnimationFrameId = null;
    }

    // Dispose Three.js resources
    if (this.renderer) {
      this.renderer.dispose();
    }
    this.scene = null;
    this.camera = null;
    this.renderer = null;
  }
}
