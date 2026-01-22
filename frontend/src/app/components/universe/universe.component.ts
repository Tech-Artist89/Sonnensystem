import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  ElementRef,
  ViewChild,
  NgZone,
  inject,
  effect,
  signal,
  HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import gsap from 'gsap';
import { UniverseService } from '../../services/universe.service';
import { ApiService } from '../../services/api.service';
import { OrbitService } from '../../services/orbit.service';
import { CelestialBody } from '../../models/celestial-body.interface';
import { TimeControlComponent } from '../time-control/time-control.component';
import { SearchBarComponent } from '../search-bar/search-bar.component';
import { PlanetInfoComponent } from '../planet-info/planet-info.component';
import { TooltipComponent } from '../tooltip/tooltip.component';

@Component({
  selector: 'app-universe',
  standalone: true,
  imports: [
    CommonModule,
    TimeControlComponent,
    SearchBarComponent,
    PlanetInfoComponent,
    TooltipComponent
  ],
  templateUrl: './universe.component.html',
  styleUrl: './universe.component.css'
})
export class UniverseComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild(TooltipComponent) tooltipComponent!: TooltipComponent;

  private readonly universeService = inject(UniverseService);
  private readonly apiService = inject(ApiService);
  private readonly orbitService = inject(OrbitService);
  private readonly ngZone = inject(NgZone);

  // Three.js core objects
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;

  // Animation state
  private animationFrameId: number | null = null;

  // Mesh references for cleanup
  private celestialMeshes: THREE.Object3D[] = [];

  // Raycasting for planet selection
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();

  // Selection ring
  private selectionRing: THREE.Mesh | null = null;

  // Hover state
  private hoveredMesh: THREE.Object3D | null = null;
  private hoverTimeout: number | null = null;

  // Position update state
  private lastPositionUpdateTime: number = 0;
  private readonly BASE_POSITION_UPDATE_INTERVAL_MS = 1500;

  // GSAP animation references for cleanup
  private activeAnimations: gsap.core.Tween[] = [];

  // Orbit visibility state
  private orbitsVisible: boolean = true;
  private orbitsLoaded: boolean = false;

  // Controls help visibility
  readonly showControlsHelp = signal<boolean>(false);

  // --- Simulated Orbit State ---
  private issOrbitalAngle = 0;
  private hstOrbitalAngle = Math.PI; // Start on the opposite side of Earth

  // ===========================
  // Scaling Constants
  // ===========================
  private readonly DISTANCE_BASE_SCALE = 5.0;
  private readonly INNER_PLANET_THRESHOLD = 200;
  private readonly INNER_DISTANCE_POWER = 1.0;
  private readonly OUTER_DISTANCE_POWER = 0.5;
  private readonly MOON_ORBITAL_RADIUS_SCALE = 60;
  private readonly RADIUS_SCALE_FACTOR = 0.01;
  private readonly RADIUS_POWER = 0.7;
  
  constructor() {
    effect(() => {
      const simTime = this.universeService.simulationTime();
    });
  }

  ngOnInit(): void {
    console.log('🌌 UniverseComponent initializing...');
    this.universeService.startTimeSimulation();
  }

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(async () => {
      this.initializeThreeJS();
      await this.loadAndRenderCelestialBodies();
      await this.loadOrbits();
      this.startAnimationLoop();
    });
    window.addEventListener('resize', this.onWindowResize.bind(this));
    window.addEventListener('keydown', this.onKeyDown.bind(this));
  }

  ngOnDestroy(): void {
    console.log('🌌 UniverseComponent destroying...');
    this.cleanup();
    window.removeEventListener('resize', this.onWindowResize.bind(this));
    window.removeEventListener('keydown', this.onKeyDown.bind(this));
  }

  private initializeThreeJS(): void {
    const canvas = this.canvasRef.nativeElement;
    const setup = this.universeService.initializeScene(canvas);
    this.scene = setup.scene;
    this.camera = setup.camera;
    this.renderer = setup.renderer;
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 1;
    this.controls.maxDistance = 150000;
    this.controls.zoomSpeed = 1.2;
    this.controls.enableRotate = true;
    this.controls.rotateSpeed = 0.6;
    Object.defineProperty(this.controls, 'minAzimuthAngle', { get: () => -Infinity, set: () => {}, configurable: true });
    Object.defineProperty(this.controls, 'maxAzimuthAngle', { get: () => Infinity, set: () => {}, configurable: true });
    Object.defineProperty(this.controls, 'minPolarAngle', { get: () => 0, set: () => {}, configurable: true });
    Object.defineProperty(this.controls, 'maxPolarAngle', { get: () => Math.PI, set: () => {}, configurable: true });
    this.controls.enablePan = true;
    this.controls.panSpeed = 1.0;
    this.controls.screenSpacePanning = true;
    this.controls.keyPanSpeed = 7.0;
    this.controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    this.controls.autoRotate = false;
    this.controls.enableZoom = true;
    console.log('✅ Three.js initialized');
  }

  private async loadAndRenderCelestialBodies(): Promise<void> {
    await this.universeService.loadCelestialBodies();
    const bodies = this.universeService.celestialBodies();
    console.log(`🪐 Rendering ${bodies.length} celestial bodies...`);

    const scaledPositions = new Map<string, THREE.Vector3>();
    const originalPositions = new Map<string, THREE.Vector3>();
    bodies.forEach(body => originalPositions.set(body.name, new THREE.Vector3(body.x, body.y, body.z)));

    const parentPromises = bodies
      .filter(body => !body.parent)
      .map(async body => {
        const mesh = await this.createCelestialMesh(body);
        const originDistance = Math.sqrt(body.x**2 + body.y**2 + body.z**2);
        if (originDistance === 0) {
          mesh.position.set(0, 0, 0);
        } else {
          const scaledDistance = this.calculateScaledDistance(originDistance);
          const scale = scaledDistance / originDistance;
          mesh.position.set(body.x * scale, body.y * scale, body.z * scale);
        }
        scaledPositions.set(body.name, mesh.position.clone());
      });
    
    await Promise.all(parentPromises);

    const childPromises = bodies
      .filter(body => body.parent)
      .map(async body => {
        const mesh = await this.createCelestialMesh(body);
        const parentScaledPos = scaledPositions.get(body.parent!);
        const parentOriginalPos = originalPositions.get(body.parent!);
        const childOriginalPos = originalPositions.get(body.name);
        if (parentScaledPos && parentOriginalPos && childOriginalPos) {
          const relativeVector = new THREE.Vector3().subVectors(childOriginalPos, parentOriginalPos);
          relativeVector.normalize();
          relativeVector.multiplyScalar(this.MOON_ORBITAL_RADIUS_SCALE);
          mesh.position.addVectors(parentScaledPos, relativeVector);
          scaledPositions.set(body.name, mesh.position.clone());
        }
      });

    await Promise.all(childPromises);

    // --- Create Simulated Objects (Proof of Concept) ---
    const issBody: CelestialBody = {
      name: 'ISS', parent: 'Earth', radius_km: 0.108, color: '#FFFFFF',
      x: 0, y: 0, z: 0,
    };
    this.celestialMeshes.push(await this.createCelestialMesh(issBody));
    
    const hstBody: CelestialBody = {
      name: 'HST', parent: 'Earth', radius_km: 0.013, color: '#FFFFFF',
      x: 0, y: 0, z: 0,
    };
    this.celestialMeshes.push(await this.createCelestialMesh(hstBody));

    console.log('✅ All celestial bodies rendered with textures');
  }

  private async createTexturedMaterial(body: CelestialBody): Promise<THREE.Material> {
    const textureLoader = new THREE.TextureLoader();
    const assetBasePath = 'Images and Textures/';
    const textureMap: { [key: string]: string } = {
      'Mercury': 'Moon/Moon.jpg',
      'Venus': 'Venus/Venus.jpg',
      'Earth': 'Earth (A)/Earth (A).jpg',
      'Moon': 'Moon - Lunar Color/Moon - Lunar Color.jpg',
      'Mars': 'Mars/Mars.jpg',
      'Jupiter': 'Jupiter/Jupiter.jpg',
      'Saturn': 'Saturn/Saturn.jpg',
      'Uranus': 'Neptune/Neptune.jpg',
      'Neptune': 'Neptune/Neptune.jpg',
    };
    const texturePath = textureMap[body.name];

    if (!texturePath || body.name === 'Sun') {
      return new THREE.MeshStandardMaterial({
        color: body.color,
        emissive: body.color,
        emissiveIntensity: body.name === 'Sun' ? 1.0 : 0.15,
      });
    }

    const texture = await textureLoader.loadAsync(assetBasePath + texturePath);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.9,
      metalness: 0.1,
      emissive: 0xffffff,
      emissiveMap: texture,
      emissiveIntensity: 0.05
    });

    if (body.name === 'Uranus') {
      material.color.set(0x87CEEB);
    }
    
    return material;
  }

  private async createCelestialMesh(body: CelestialBody): Promise<THREE.Object3D> {
    if (body.name === 'ISS' || body.name === 'HST') {
      const modelPathMap: {[key: string]: string} = {
        'ISS': '3D Models/International Space Station (ISS) (A)/',
        'HST': '3D Models/Hubble Space Telescope (A)/'
      };
      const modelFileNameMap: {[key: string]: string} = {
        'ISS': 'International Space Station (ISS) (A).glb',
        'HST': 'Hubble Space Telescope (A).glb'
      };

      const modelBasePath = modelPathMap[body.name];
      const modelFileName = modelFileNameMap[body.name];

      const manager = new THREE.LoadingManager();
      manager.setURLModifier((url) => {
        // If the URL is absolute, use it as is. Otherwise, prepend the base path.
        if ( /^(https?|data:)/.test(url) ) {
          return url;
        }
        // The URL is what's inside the GLTF file, e.g., 'texture.png'
        // We prepend the path to the model's directory.
        return modelBasePath + url.substring(url.lastIndexOf('/') + 1);
      });

      const loader = new GLTFLoader(manager);
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
      loader.setDRACOLoader(dracoLoader);
      
      const gltf = await loader.loadAsync(modelBasePath + modelFileName);
      const model = gltf.scene;

      // --- Scaling for GLTF Models ---
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);

      const desiredSize = body.name === 'ISS' ? 1.0 : 0.4;

      if (maxDim > 0) {
        const scaleFactor = desiredSize / maxDim;
        model.scale.set(scaleFactor, scaleFactor, scaleFactor);
      }
      
      model.userData['celestialBody'] = body;
      this.scene.add(model);
      return model;
    }

    const scaledRadius = this.calculateScaledRadius(body.radius_km);
    const geometry = new THREE.SphereGeometry(scaledRadius, 64, 64);
    const material = await this.createTexturedMaterial(body);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData['celestialBody'] = body;
    this.scene.add(mesh);
    this.celestialMeshes.push(mesh);

    if (body.name === 'Sun') {
      const sunLight = new THREE.PointLight(0xFFFFDD, 3.5, 10000);
      this.scene.add(sunLight);
      const ambientLight = new THREE.AmbientLight(0x999999, 1.5);
      this.scene.add(ambientLight);
    }

    if (body.name === 'Saturn') {
      const outerRadius = scaledRadius * 2.2;
      const innerRadius = scaledRadius * 1.2;
      const ringGeometry = new THREE.RingGeometry(innerRadius, outerRadius, 128);
      const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x999966, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
      const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.userData['celestialBody'] = body;
      mesh.add(ringMesh);
    }

    console.log(`  ✓ Created textured mesh for ${body.name}`);
    return mesh;
  }

  private calculateScaledRadius(radiusKm: number): number {
    return Math.pow(radiusKm, this.RADIUS_POWER) * this.RADIUS_SCALE_FACTOR;
  }

  private calculateScaledDistance(distanceMillionKm: number): number {
    const distance = Math.abs(distanceMillionKm);
    if (distance <= this.INNER_PLANET_THRESHOLD) {
      return Math.pow(distance, this.INNER_DISTANCE_POWER) * this.DISTANCE_BASE_SCALE;
    } else {
      const innerPart = Math.pow(this.INNER_PLANET_THRESHOLD, this.INNER_DISTANCE_POWER) * this.DISTANCE_BASE_SCALE;
      const outerPart = distance - this.INNER_PLANET_THRESHOLD;
      const scaledOuterPart = Math.pow(outerPart, this.OUTER_DISTANCE_POWER) * this.DISTANCE_BASE_SCALE * 5;
      return innerPart + scaledOuterPart;
    }
  }

  private startAnimationLoop(): void {
    let lastRenderTime = performance.now();
    const animate = (currentTime: number) => {
      this.animationFrameId = requestAnimationFrame(animate);
      const deltaMs = currentTime - lastRenderTime;
      lastRenderTime = currentTime;

      this.controls.update();

      const timeSpeed = this.universeService.timeSpeed();
      const updateInterval = this.getAdaptiveUpdateInterval(timeSpeed);
      if (currentTime - this.lastPositionUpdateTime >= updateInterval) {
        this.lastPositionUpdateTime = currentTime;
        this.updateCelestialPositions();
      }

      this.applyAxialRotation(deltaMs);
      this.updateSimulatedOrbits(deltaMs);

      this.renderer.render(this.scene, this.camera);
    };
    animate(performance.now());
    console.log('✅ Animation loop started');
  }

  private updateSimulatedOrbits(deltaMs: number): void {
    const timeSpeed = this.universeService.timeSpeed();
    const deltaSeconds = (deltaMs / 1000) * timeSpeed;

    const earthMesh = this.celestialMeshes.find(m => m.userData['celestialBody']?.name === 'Earth');
    if (!earthMesh) return;
    const earthPosition = earthMesh.position;
    const earthBody = earthMesh.userData['celestialBody'] as CelestialBody;
    if (!earthBody) return;
    const scaledEarthRadius = this.calculateScaledRadius(earthBody.radius_km);

    // ISS Orbit
    const issMesh = this.celestialMeshes.find(m => m.userData['celestialBody']?.name === 'ISS');
    if (issMesh) {
      const issOrbitRadius = scaledEarthRadius + 2;
      const issOrbitalPeriodSeconds = (92 * 60);
      const issAngularSpeed = (2 * Math.PI) / issOrbitalPeriodSeconds;
      this.issOrbitalAngle += issAngularSpeed * deltaSeconds;
      issMesh.position.x = earthPosition.x + issOrbitRadius * Math.cos(this.issOrbitalAngle);
      issMesh.position.z = earthPosition.z + issOrbitRadius * Math.sin(this.issOrbitalAngle);
      issMesh.position.y = earthPosition.y;
    }

    // HST Orbit
    const hstMesh = this.celestialMeshes.find(m => m.userData['celestialBody']?.name === 'HST');
    if (hstMesh) {
      const hstOrbitRadius = scaledEarthRadius + 4; // Higher orbit
      const hstOrbitalPeriodSeconds = (95 * 60);
      const hstAngularSpeed = (2 * Math.PI) / hstOrbitalPeriodSeconds;
      this.hstOrbitalAngle += hstAngularSpeed * deltaSeconds;
      hstMesh.position.x = earthPosition.x + hstOrbitRadius * Math.cos(this.hstOrbitalAngle);
      hstMesh.position.z = earthPosition.z + hstOrbitRadius * Math.sin(this.hstOrbitalAngle);
      // Add a slight inclination
      hstMesh.position.y = earthPosition.y + (hstOrbitRadius * Math.sin(this.hstOrbitalAngle) * 0.2);
    }
  }

  private applyAxialRotation(deltaMs: number): void {
    const timeSpeed = this.universeService.timeSpeed();
    const deltaSeconds = (deltaMs / 1000) * timeSpeed;
    this.celestialMeshes.forEach(mesh => {
        const body = mesh.userData['celestialBody'] as CelestialBody;
        if (body && body.rotationPeriodDays) {
            const rotationPeriodSeconds = body.rotationPeriodDays * 24 * 60 * 60;
            if (rotationPeriodSeconds === 0) return;
            const rotationSpeed = (2 * Math.PI) / rotationPeriodSeconds;
            const rotationIncrement = rotationSpeed * deltaSeconds;
            mesh.rotation.y += rotationIncrement;
        }
    });
  }

  private getAdaptiveUpdateInterval(timeSpeed: number): number {
    if (timeSpeed === 0) return this.BASE_POSITION_UPDATE_INTERVAL_MS;
    if (timeSpeed >= 10000) return 100;
    if (timeSpeed >= 1000) return 200;
    if (timeSpeed >= 100) return 500;
    if (timeSpeed >= 10) return 1000;
    return this.BASE_POSITION_UPDATE_INTERVAL_MS;
  }

  private getAdaptiveAnimationDuration(timeSpeed: number): number {
    if (timeSpeed >= 100) return 0.3;
    if (timeSpeed >= 10) return 0.5;
    return 1.0;
  }

  private updateCelestialPositions(): void {
    const simTime = this.universeService.simulationTime();
    this.apiService.getPositionsAtTime(simTime).subscribe({
      next: (bodies) => {
        const rotationData: { [key: string]: number } = {
          'Mercury': 58.65, 'Venus': -243, 'Earth': 0.997, 'Moon': 27.322, 'Mars': 1.03,
          'Jupiter': 0.41, 'Saturn': 0.44, 'Uranus': -0.72, 'Neptune': 0.67
        };
        bodies.forEach(body => {
          if (body.name === 'Moon') body.parent = 'Earth';
          if (rotationData[body.name]) body.rotationPeriodDays = rotationData[body.name];
        });
        this.animatePositionUpdates(bodies);
      },
      error: (err) => console.error('❌ Error updating positions:', err)
    });
  }

  private animatePositionUpdates(updatedBodies: CelestialBody[]): void {
    const scaledPositions = new Map<string, THREE.Vector3>();
    const originalPositions = new Map<string, THREE.Vector3>();
    updatedBodies.forEach(body => originalPositions.set(body.name, new THREE.Vector3(body.x, body.y, body.z)));

    updatedBodies.forEach(body => {
      if (!body.parent) {
        const originDistance = Math.sqrt(body.x**2 + body.y**2 + body.z**2);
        if (originDistance === 0) {
          scaledPositions.set(body.name, new THREE.Vector3(0, 0, 0));
        } else {
          const scaledDistance = this.calculateScaledDistance(originDistance);
          const scale = scaledDistance / originDistance;
          scaledPositions.set(body.name, new THREE.Vector3(body.x * scale, body.y * scale, body.z * scale));
        }
      }
    });

    updatedBodies.forEach(body => {
      if (body.parent) {
        const parentScaledPos = scaledPositions.get(body.parent);
        const parentOriginalPos = originalPositions.get(body.parent);
        const childOriginalPos = originalPositions.get(body.name);
        if (parentScaledPos && parentOriginalPos && childOriginalPos) {
          const relativeVector = new THREE.Vector3().subVectors(childOriginalPos, parentOriginalPos);
          relativeVector.normalize();
          relativeVector.multiplyScalar(this.MOON_ORBITAL_RADIUS_SCALE);
          const finalMoonPos = new THREE.Vector3().addVectors(parentScaledPos, relativeVector);
          scaledPositions.set(body.name, finalMoonPos);
        }
      }
    });

    updatedBodies.forEach(body => {
      const mesh = this.celestialMeshes.find(m => m.userData['celestialBody']?.name === body.name);
      const newPos = scaledPositions.get(body.name);
      if (!mesh || !newPos) return;

      gsap.killTweensOf(mesh.position);
      const timeSpeed = this.universeService.timeSpeed();
      const animationDuration = this.getAdaptiveAnimationDuration(timeSpeed);

      if (timeSpeed >= 1000) {
        mesh.position.copy(newPos);
        this.updateAuxiliaryPositions(mesh as THREE.Mesh, body);
      } else {
        const tween = gsap.to(mesh.position, {
          x: newPos.x, y: newPos.y, z: newPos.z,
          duration: animationDuration, ease: 'linear',
          onUpdate: () => this.updateAuxiliaryPositions(mesh as THREE.Mesh, body)
        });
        this.activeAnimations.push(tween);
      }
      mesh.userData['celestialBody'] = body;
    });
  }

  private updateAuxiliaryPositions(mesh: THREE.Mesh, body: CelestialBody): void {
    if (body.name === 'Sun') {
      this.updateSunLightPosition(mesh.position);
    }
    if (this.selectionRing && mesh.userData['celestialBody']?.name === this.universeService.selectedBody()?.name) {
      this.selectionRing.position.copy(mesh.position);
    }
  }

  private updateSunLightPosition(position: THREE.Vector3): void {
    const sunLight = this.scene.children.find(c => c instanceof THREE.PointLight) as THREE.PointLight | undefined;
    if (sunLight) sunLight.position.copy(position);
  }

  private onWindowResize(): void {
    this.universeService.onWindowResize();
  }

  private async loadOrbits(): Promise<void> {
    try {
      console.log('🛸 Loading orbital paths...');
      const orbitLines = await this.orbitService.loadAllOrbitsFromMeshes(this.celestialMeshes as THREE.Mesh[]);
      orbitLines.forEach(line => this.scene.add(line));
      this.orbitsLoaded = true;
      console.log(`✅ ${orbitLines.length} orbital paths added to scene`);
    } catch (error) {
      console.error('❌ Failed to load orbital paths:', error);
    }
  }

  toggleOrbits(): void {
    this.orbitsVisible = !this.orbitsVisible;
    this.orbitService.toggleAllOrbits(this.orbitsVisible);
    console.log(`🔄 Orbits ${this.orbitsVisible ? 'shown' : 'hidden'}`);
  }

  toggleControlsHelp(): void {
    this.showControlsHelp.set(!this.showControlsHelp());
  }

  private onKeyDown(event: KeyboardEvent): void {
    // This is a placeholder, actual implementation might differ
  }

  private resetCamera(): void {
    // This is a placeholder, actual implementation might differ
  }

  @HostListener('click', ['$event'])
  onMouseClick(event: MouseEvent): void {
    // Convert mouse to normalized device coordinates (-1 to +1)
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.celestialMeshes, true);
    if (intersects.length > 0) {
      let clickedObject: THREE.Object3D | null = intersects[0].object;
      let body: CelestialBody | undefined;
      while (clickedObject && !body) {
        body = clickedObject.userData['celestialBody'];
        if (body) break;
        clickedObject = clickedObject.parent;
      }
      if (body && clickedObject) {
        this.universeService.selectBody(body);
        this.createSelectionRing(clickedObject);
        this.flyToBody(body);
      }
    } else {
      this.universeService.selectBody(null);
      this.removeSelectionRing();
    }
  }

  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (this.hoverTimeout) window.clearTimeout(this.hoverTimeout);
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.celestialMeshes, true);
    if (intersects.length > 0) {
      let mesh: THREE.Object3D | null = intersects[0].object;
      let body: CelestialBody | undefined;
      while (mesh && !body) {
        body = mesh.userData['celestialBody'];
        if (body) break;
        mesh = mesh.parent;
      }
      if (mesh && mesh !== this.hoveredMesh) {
        this.resetHoverEffect();
        this.hoveredMesh = mesh;
        this.hoverTimeout = window.setTimeout(() => {
          if(mesh) this.applyHoverEffect(mesh);
          if (this.tooltipComponent && body) {
            this.tooltipComponent.show(body, event.clientX, event.clientY);
          }
        }, 300);
      } else if (this.tooltipComponent && this.tooltipComponent.isVisible()) {
        this.tooltipComponent.updatePosition(event.clientX, event.clientY);
      }
    } else {
      this.resetHoverEffect();
      if (this.tooltipComponent) this.tooltipComponent.hide();
    }
  }

  private applyHoverEffect(mesh: THREE.Object3D): void {
    const body = mesh.userData['celestialBody'] as CelestialBody;
    if (body && body.name !== 'Sun' && (mesh as THREE.Mesh).isMesh) {
      const material = (mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
      material.emissive?.setHex(0x4488ff);
      if (material.emissiveIntensity) material.emissiveIntensity = 0.5;
    }
    document.body.style.cursor = 'pointer';
  }

  private resetHoverEffect(): void {
    if (this.hoveredMesh) {
      const body = this.hoveredMesh.userData['celestialBody'] as CelestialBody;
      if (body && (this.hoveredMesh as THREE.Mesh).isMesh) {
        const material = (this.hoveredMesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (body.name !== 'Sun' && material.emissive) {
          material.emissive.setHex(0xffffff);
          material.emissiveIntensity = 0.05;
        }
      }
      this.hoveredMesh = null;
    }
    document.body.style.cursor = 'default';
    if (this.hoverTimeout) window.clearTimeout(this.hoverTimeout);
    this.hoverTimeout = null;
    if (this.tooltipComponent) this.tooltipComponent.hide();
  }
  
  private createSelectionRing(planetMesh: THREE.Object3D): void {
    this.removeSelectionRing();
    const body = planetMesh.userData['celestialBody'] as CelestialBody;
    if (!body) return;
    const planetRadius = this.calculateScaledRadius(body.radius_km);
    const ringRadius = planetRadius * 1.5;
    const geometry = new THREE.RingGeometry(ringRadius, ringRadius + 0.5, 64);
    const material = new THREE.MeshBasicMaterial({ color: 0x00ffff, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
    this.selectionRing = new THREE.Mesh(geometry, material);
    this.selectionRing.position.copy(planetMesh.position);
    this.selectionRing.rotation.x = Math.PI / 2;
    this.scene.add(this.selectionRing);
    gsap.to(this.selectionRing.rotation, { z: Math.PI * 2, duration: 3, repeat: -1, ease: 'none' });
    console.log('✨ Selection ring created');
  }

  private removeSelectionRing(): void {
    if (this.selectionRing) {
      gsap.killTweensOf(this.selectionRing.rotation);
      this.scene.remove(this.selectionRing);
      this.selectionRing.geometry.dispose();
      (this.selectionRing.material as THREE.Material).dispose();
      this.selectionRing = null;
      console.log('🗑️ Selection ring removed');
    }
  }

  flyToBody(body: CelestialBody): void {
    const mesh = this.celestialMeshes.find(m => m.userData['celestialBody']?.name === body.name);
    if (!mesh) return;

    const targetPos = new THREE.Vector3();
    mesh.getWorldPosition(targetPos);
    
    let radius = 0;
    if ((mesh as THREE.Mesh).isMesh) {
        radius = this.calculateScaledRadius(body.radius_km);
    } else {
        const box = new THREE.Box3().setFromObject(mesh);
        radius = box.getSize(new THREE.Vector3()).length() / 2;
    }
    const offset = new THREE.Vector3(0, radius * 3, radius * 6);
    const cameraTarget = targetPos.clone().add(offset);

    gsap.to(this.camera.position, {
      x: cameraTarget.x, y: cameraTarget.y, z: cameraTarget.z,
      duration: 1.8, ease: 'power2.inOut',
      onStart: () => { if (this.renderer) this.renderer.setPixelRatio(window.devicePixelRatio * 0.5); },
      onUpdate: () => {
        this.controls.target.copy(targetPos);
      },
      onComplete: () => {
        if (this.renderer) this.renderer.setPixelRatio(window.devicePixelRatio);
        this.controls.target.copy(targetPos);
        this.controls.update();
      }
    });
    console.log(`🚀 Flying to ${body.name}`);
  }

  private cleanup(): void {
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    this.activeAnimations.forEach(tween => tween.kill());
    this.activeAnimations = [];
    this.removeSelectionRing();
    this.resetHoverEffect();
    this.celestialMeshes.forEach(mesh => {
      // ... disposal logic ...
    });
    this.celestialMeshes = [];
    if (this.controls) this.controls.dispose();
    this.orbitService.dispose();
    this.universeService.dispose();
    console.log('✅ Cleanup complete');
  }
}